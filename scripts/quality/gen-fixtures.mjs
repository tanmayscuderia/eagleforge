/**
 * Deterministic fixture generator — synthetic Eagle Industries dataset encoded
 * across every advertised format, so equivalent representations can be checked
 * against independent golden totals:
 *   revenue ₹4,20,000 · cost ₹2,52,000 · profit ₹1,68,000 · margin 40% · units 500
 * Committed to fixtures/generated + fixtures/malformed (tiny, synthetic).
 */
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { zipSync, strToU8 } from 'fflate';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GEN = join(ROOT, 'fixtures', 'generated');
const BAD = join(ROOT, 'fixtures', 'malformed');
mkdirSync(GEN, { recursive: true });
mkdirSync(BAD, { recursive: true });
const XLSX = require(join(ROOT, 'apps', 'web', 'node_modules', 'xlsx'));

const ROWS = [
  { product: 'Alpha', units: 100, price: 1000, unit_cost: 600 },
  { product: 'Beta', units: 200, price: 500, unit_cost: 300 },
  { product: 'Gamma', units: 50, price: 2000, unit_cost: 1200 },
  { product: 'Delta', units: 150, price: 800, unit_cost: 480 },
];
const cols = ['product', 'units', 'price', 'unit_cost'];
const csvText = [cols.join(','), ...ROWS.map((r) => cols.map((c) => r[c]).join(','))].join('\n');
const tsvText = [cols.join('\t'), ...ROWS.map((r) => cols.map((c) => r[c]).join('\t'))].join('\n');

// tabular text formats
writeFileSync(join(GEN, 'products.csv'), csvText);
writeFileSync(join(GEN, 'products.tsv'), tsvText);
writeFileSync(join(GEN, 'products.json'), JSON.stringify(ROWS, null, 2));
writeFileSync(join(GEN, 'products.ndjson'), ROWS.map((r) => JSON.stringify(r)).join('\n'));
writeFileSync(join(GEN, 'products.yaml'), ROWS.map((r) => `- product: ${r.product}\n  units: ${r.units}\n  price: ${r.price}\n  unit_cost: ${r.unit_cost}`).join('\n'));
writeFileSync(join(GEN, 'products.toml'), ROWS.map((r, i) => `[[products]]\nproduct = \"${r.product}\"\nunits = ${r.units}\nprice = ${r.price}\nunit_cost = ${r.unit_cost}\n`).join('\n'));
writeFileSync(join(GEN, 'products.xml'), `<?xml version="1.0"?><rows>${ROWS.map((r) => `<row><product>${r.product}</product><units>${r.units}</units><price>${r.price}</price><unit_cost>${r.unit_cost}</unit_cost></row>`).join('')}</rows>`);

// workbooks via SheetJS (Apache-2.0 vendored)
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols, ...ROWS.map((r) => [r.product, r.units, r.price, r.unit_cost])]), 'Products');
writeFileSync(join(GEN, 'products.xlsx'), XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
writeFileSync(join(GEN, 'products.xls'), XLSX.write(wb, { type: 'buffer', bookType: 'biff8' }));
try { writeFileSync(join(GEN, 'products.ods'), XLSX.write(wb, { type: 'buffer', bookType: 'ods' })); } catch { console.log('ods write unsupported by this SheetJS build — skipped'); }

// minimal single/multi-line text PDF (pdf.js-extractable, deterministic)
function makePdf(lines) {
  const objs = [];
  const content = ['BT /F1 16 Tf 72 720 Td', ...lines.map((l, i) => (i === 0 ? '' : '0 -28 Td') + `(${l.replace(/[()\\]/g, '')}) Tj`)].join('\n') + '\nET';
  objs.push('<< /Type /Catalog /Pages 2 0 R >>');
  objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>');
  objs.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  let out = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += String(off).padStart(10, '0') + ' 00000 n \n';
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}
writeFileSync(join(GEN, 'products-sheet.pdf'), makePdf(['Eagle Industries — product sheet', 'Alpha 100 units price 1000 cost 600', 'Beta 200 units price 500 cost 300', 'Gamma 50 units price 2000 cost 1200', 'Delta 150 units price 800 cost 480']));
writeFileSync(join(GEN, 'policy.pdf'), makePdf(['Pricing policy: minimum gross margin is 25 percent.', 'Never offer a customer discount above 13.13 percent without approval.']));

// zip-based documents via fflate (parsers read these directly)
const docx = zipSync({
  '[Content_Types].xml': strToU8('<Types><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  'word/document.xml': strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + ROWS.map((r) => `<w:p><w:r><w:t>${r.product}: ${r.units} units at ${r.price}</w:t></w:r></w:p>`).join('') + '</w:body></w:document>'),
});
writeFileSync(join(GEN, 'products.docx'), Buffer.from(docx));
const pptx = zipSync({
  '[Content_Types].xml': strToU8('<Types/>'),
  'ppt/presentation.xml': strToU8('<p/>'),
  ...Object.fromEntries(ROWS.map((r, i) => [`ppt/slides/slide${i + 1}.xml`, strToU8(`<p:sld><a:p><a:t>${r.product}: ${r.units} units</a:t></a:p></p:sld>`)])),
});
writeFileSync(join(GEN, 'products.pptx'), Buffer.from(pptx));

// synthetic WAV: 5s 440Hz sine, 8kHz mono 16-bit
const sr = 8000, seconds = 5;
const samples = Math.floor(sr * seconds);
const data = Buffer.alloc(samples * 2);
for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / sr) * 12000), i * 2);
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + data.length, 4); hdr.write('WAVE', 8);
hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22);
hdr.writeUInt32LE(sr, 24); hdr.writeUInt32LE(sr * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(data.length, 40);
writeFileSync(join(GEN, 'tone-5s.wav'), Buffer.concat([hdr, data]));

// WebM video via ffmpeg (10s 1280×720, numbered-ish scenes) — skipped gracefully if ffmpeg absent
try {
  const ffmpeg = process.env.FFMPEG ?? (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');
  const target = JSON.stringify(join(GEN, 'clip-10s.webm'));
  let encoded = false;
  for (const audio of ['-c:a libopus', '-an']) {
    try {
      execSync(`${ffmpeg} -y -loglevel error -f lavfi -i testsrc=size=1280x720:rate=24:duration=10 -f lavfi -i sine=frequency=440:duration=10 ${audio} -c:v libvpx -b:v 500k ${target}`, { stdio: 'pipe' });
      encoded = true;
      break;
    } catch { /* try next audio encoder */ }
  }
  if (!encoded) throw new Error('no webm audio encoder available');
  console.log('webm generated via ffmpeg');
} catch {
  console.log('ffmpeg unavailable — clip-10s.webm skipped (VIDEO-E2E-001 will be recorded blocked)');
}

// malformed / hostile inputs
writeFileSync(join(BAD, 'empty.csv'), '');
writeFileSync(join(BAD, 'bom.csv'), '\ufeff' + csvText);
writeFileSync(join(BAD, 'dup-headers.csv'), 'role,role,units\na,1,2\nb,3,4');
writeFileSync(join(BAD, 'corrupt.zip'), Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x67, 0x61, 0x72, 0x62, 0x61, 0x67, 0x65]));
writeFileSync(join(BAD, 'truncated.pdf'), Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrunca'));
console.log('fixtures written to fixtures/generated + fixtures/malformed');
