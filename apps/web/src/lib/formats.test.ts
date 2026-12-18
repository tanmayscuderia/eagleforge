/**
 * Universal ingestion tests: detection (magic bytes), tabular parsers
 * (JSON/NDJSON/YAML/TOML/XML/XLS/ODS), document parsers (PPTX/ODT/EPUB/RTF/
 * HTML/EML/ICS/VCF/IPYNB), archive re-routing. Fixtures are generated in-test
 * via fflate/SheetJS — no binaries committed.
 */
import { describe, it, expect } from 'vitest';
import { zipSync, strToU8, gzipSync } from 'fflate';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { detectKind, SIZE_CAPS } from './detect';
import { jsonToRows, ndjsonToRows, rowsFromYaml, rowsFromToml, rowsFromXml, rowsFromSheet, rowsFromParquet } from './tabular';
import {
  docPagesFromPptx, docPagesFromOdt, docPagesFromEpub, docPagesFromRtf,
  docPagesFromHtml, docPagesFromPlainText, docPagesFromEml, docPagesFromIcs,
  docPagesFromVcf, docPagesFromIpynb,
} from './docformats';
import { filesFromZip, fileFromGz } from './archives';

function f(name: string, data: BlobPart | Uint8Array, mime = ''): File {
  return new File([data as unknown as BlobPart], name, { type: mime });
}

const mkZip = (entries: Record<string, string>): Uint8Array => {
  const spec: Record<string, [Uint8Array, { level: 0 }]> = {};
  for (const [k, v] of Object.entries(entries)) spec[k] = [strToU8(v), { level: 0 }];
  return zipSync(spec);
};

describe('format detection (magic bytes first)', () => {
  it('detects PDF and refuses executables', async () => {
    expect(await detectKind(f('x.bin', '%PDF-1.7 fake'))).toBe('pdf');
    expect(await detectKind(f('tool.exe', 'MZ\x90\x00binary'))).toBe('unsupported');
  });

  it('separates zip-based OOXML/ODT/EPUB from plain zip by content', async () => {
    expect(await detectKind(f('a.docx', mkZip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': '<w:p/>' })))).toBe('docx');
    expect(await detectKind(f('a.pptx', mkZip({ '[Content_Types].xml': '<Types/>', 'ppt/presentation.xml': '<p/>' })))).toBe('pptx');
    expect(await detectKind(f('a.xlsx', mkZip({ '[Content_Types].xml': '<Types/>', 'xl/workbook.xml': '<w/>' })))).toBe('xlsx');
    expect(await detectKind(f('book.epub', mkZip({ mimetype: 'application/epub+zip', 'META-INF/container.xml': '<c/>' })))).toBe('epub');
    expect(await detectKind(f('doc.odt', mkZip({ mimetype: 'application/vnd.oasis.opendocument.text', 'content.xml': '<x/>' })))).toBe('odt');
    expect(await detectKind(f('sheet.ods', mkZip({ mimetype: 'application/vnd.oasis.opendocument.spreadsheet', 'content.xml': '<x/>' })))).toBe('ods');
    expect(await detectKind(f('bundle.zip', mkZip({ 'a.txt': 'hi', 'b/c.csv': 'x,y' })))).toBe('zip');
  });

  it('sniffs extension-less text by content', async () => {
    expect(await detectKind(f('blob', '[1,2,3]'))).toBe('json');
    expect(await detectKind(f('blob', '{"a":1}\n{"a":2}\n'))).toBe('ndjson');
    expect(await detectKind(f('blob', '<html><body>x</body></html>'))).toBe('html');
    expect(await detectKind(f('blob', '<rss><item/></rss>'))).toBe('xml');
    expect(await detectKind(f('blob', 'BEGIN:VCALENDAR\nEND:VCALENDAR'))).toBe('ics');
    expect(await detectKind(f('blob', 'plain words here\nsecond line'))).toBe('text');
  });

  it('detects gzip and rtf by magic', async () => {
    expect(await detectKind(f('log.gz', gzipSync(strToU8('hello'))))).toBe('gz');
    expect(await detectKind(f('doc.rtf', String.raw`{\rtf1\ansi hello}`))).toBe('rtf');
  });
});

describe('tabular parsers', () => {
  it('flattens nested JSON objects and handles object/array shapes', () => {
    expect(jsonToRows([{ a: 1, b: { c: 'x' } }, { a: 2 }])).toEqual([
      { a: 1, 'b.c': 'x' }, { a: 2 },
    ]);
    const fromObject = jsonToRows({ items: [{ n: 1 }, { n: 2 }], total: 2 });
    expect(fromObject).toHaveLength(2);
    expect(jsonToRows([1, 2, 3])).toEqual([{ index: 1, value: 1 }, { index: 2, value: 2 }, { index: 3, value: 3 }]);
  });

  it('parses NDJSON line by line', () => {
    expect(ndjsonToRows('{"a":1}\n\n{"a":2}')).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it('parses YAML and TOML through the same row pipeline', async () => {
    const y = await rowsFromYaml('- name: alpha\n  size: 3\n- name: beta\n  size: 5');
    expect(y).toEqual([{ name: 'alpha', size: 3 }, { name: 'beta', size: 5 }]);
    const t = await rowsFromToml('[roles]\ncount = 9\nfamily = "quant"');
    expect(t[0]).toEqual({ 'roles.count': 9, 'roles.family': 'quant' });
  });

  it('finds the widest repeating element in XML', async () => {
    const x = await rowsFromXml('<root><meta>t</meta><rows><row><n>1</n></row><row><n>2</n></row><row><n>3</n></row></rows></root>');
    expect(x).toHaveLength(3);
    expect(x[0]).toEqual({ n: 1 });
  });

  it('reads legacy XLS (BIFF8) written via SheetJS', async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['role', 'pay'], ['quant', 250000], ['sre', 125000]]));
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'biff8' }) as Buffer;
    const rows = await rowsFromSheet(f('old.xls', buf), 'xls');
    expect(rows).toHaveLength(2);
    expect(rows[0].role).toBe('quant');
    expect(rows[0].pay).toBe(250000);
  });
});

describe('document parsers', () => {
  it('extracts PPTX slides in order', async () => {
    const buf = mkZip({
      '[Content_Types].xml': '<Types/>',
      'ppt/presentation.xml': '<p/>',
      'ppt/slides/slide1.xml': '<p:sld><a:p><a:t>First slide text</a:t></a:p></p:sld>',
      'ppt/slides/slide2.xml': '<p:sld><a:p><a:t>Second slide</a:t></a:p><a:p><a:t>more</a:t></a:p></p:sld>',
    });
    const pages = await docPagesFromPptx(f('deck.pptx', buf));
    expect(pages).toHaveLength(2);
    expect(pages[0].text).toContain('First slide text');
    expect(pages[1].text).toContain('more');
  });

  it('extracts ODT paragraphs', async () => {
    const buf = mkZip({ mimetype: 'application/vnd.oasis.opendocument.text', 'content.xml': '<office:body><text:p>Para one</text:p><text:p>Para two</text:p></office:body>' });
    const pages = await docPagesFromOdt(f('d.odt', buf));
    expect(pages[0].text).toContain('Para one');
    expect(pages[0].text).toContain('Para two');
  });

  it('walks the EPUB spine in order', async () => {
    const buf = mkZip({
      mimetype: 'application/epub+zip',
      'META-INF/container.xml': '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>',
      'OEBPS/content.opf': '<manifest><item id="c1" href="ch1.xhtml"/><item id="c2" href="ch2.xhtml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine>',
      'OEBPS/ch1.xhtml': '<html><body><p>Chapter one</p></body></html>',
      'OEBPS/ch2.xhtml': '<html><body><p>Chapter two</p></body></html>',
    });
    const pages = await docPagesFromEpub(f('b.epub', buf));
    expect(pages.map((p) => p.text)).toEqual(['Chapter one', 'Chapter two']);
  });

  it('strips RTF control words and decodes escapes', async () => {
    const pages = await docPagesFromRtf(f('d.rtf', String.raw`{\rtf1\ansi Hello \'48world\par second line}`));
    expect(pages[0].text).toContain('Hello Hworld');
    expect(pages[0].text).toContain('second line');
  });

  it('reduces HTML to readable text', () => {
    const pages = docPagesFromHtml('<html><head><style>.x{}</style></head><body><h1>Title</h1><p>Body &amp; more</p></body></html>');
    expect(pages[0].text).toContain('Title');
    expect(pages[0].text).toContain('Body & more');
    expect(pages[0].text).not.toContain('.x{}');
  });

  it('parses EML headers + text body', async () => {
    const eml = 'From: a@x.com\r\nTo: b@y.com\r\nSubject: Sandbox Providers\r\nDate: Thu, 14 Aug 2026\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nHello from the body.\r\nSecond paragraph.\r\n';
    const pages = await docPagesFromEml(f('m.eml', eml));
    expect(pages[0].text).toContain('Subject: Sandbox Providers');
    expect(pages[0].text).toContain('Hello from the body.');
    expect(pages[0].text).toContain('Second paragraph.');
  });

  it('summarizes ICS events and VCF cards', async () => {
    const ics = await docPagesFromIcs(f('c.ics', 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Kickoff\r\nDTSTART:20270105T090000Z\r\nLOCATION:NYC\r\nEND:VEVENT\r\nEND:VCALENDAR'));
    expect(ics[0].text).toContain('Kickoff');
    expect(ics[0].text).toContain('NYC');
    const vcf = await docPagesFromVcf(f('c.vcf', 'BEGIN:VCARD\r\nFN:Tanmay Tiwari\r\nEMAIL:t@x.com\r\nEND:VCARD'));
    expect(vcf[0].text).toContain('Tanmay Tiwari');
  });

  it('extracts notebook cells', async () => {
    const nb = JSON.stringify({ nbformat: 4, cells: [
      { cell_type: 'markdown', source: '# Analysis' },
      { cell_type: 'code', source: 'df.head()' },
    ] });
    const pages = await docPagesFromIpynb(f('n.ipynb', nb));
    expect(pages[0].text).toContain('# Analysis');
    expect(pages[0].text).toContain('df.head()');
  });
});

describe('archive re-routing', () => {
  it('unpacks a zip into named Files', async () => {
    const buf = mkZip({ 'data/roles.csv': 'a,b\n1,2', 'notes.md': '# Notes' });
    const inner = await filesFromZip(f('bundle.zip', buf));
    expect(inner.length).toBe(2);
    expect(inner.map((x) => x.name).sort()).toEqual(['notes.md', 'roles.csv']);
    expect(await inner.find((x) => x.name === 'notes.md')!.text()).toBe('# Notes');
  });

  it('gunzips back to the original file', async () => {
    const gz = f('data.csv.gz', gzipSync(strToU8('a,b\n1,2')));
    expect(await detectKind(gz)).toBe('gz');
    const out = await fileFromGz(gz, 'data.csv.gz');
    expect(out.name).toBe('data.csv');
    expect(await out.text()).toBe('a,b\n1,2');
  });

  it('enforces the archive entry cap', async () => {
    const many: Record<string, string> = {};
    for (let i = 0; i < SIZE_CAPS.zipEntries + 10; i++) many['f' + i + '.txt'] = 'x';
    const inner = await filesFromZip(f('big.zip', mkZip(many)));
    expect(inner.length).toBeLessThanOrEqual(SIZE_CAPS.zipEntries);
  });
});

describe('stage B formats', () => {
  it('detects Opus/Ogg audio by extension AND magic — .opus with empty MIME routes to the audio studio', async () => {
    const oggOpus = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x02, 0x00, 0x00, 0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64]); // OggS + OpusHead
    expect(await detectKind(f('memo.opus', oggOpus))).toBe('audio');
    expect(await detectKind(f('memo.ogg', oggOpus))).toBe('audio');
    expect(await detectKind(f('noext', oggOpus))).toBe('audio'); // magic decides when the name lies
    expect(await detectKind(f('clip.opus', new Uint8Array([1, 2, 3, 4]), ''))).toBe('audio'); // extension fallback
  });

  it('detects CFB containers: .msg parseable, legacy .doc honestly refused', async () => {
    const cfb = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
    expect(await detectKind(f('mail.msg', cfb))).toBe('msg');
    expect(await detectKind(f('old.doc', cfb))).toBe('unsupported');
  });

  it('reads the Apache parquet test fixture via hyparquet', async () => {
    const { readFileSync } = await import('node:fs');
    const buf = readFileSync(fileURLToPath(new URL('../../../../fixtures/parquet_plain.parquet', import.meta.url)));
    const rows = await rowsFromParquet(f('data.parquet', buf));
    expect(rows.length).toBeGreaterThan(0);
    expect(Object.keys(rows[0]).length).toBeGreaterThan(3);
  });
});
