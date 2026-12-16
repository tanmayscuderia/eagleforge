/**
 * EagleForge — document ingestion for zip-based & text formats.
 * PPTX/ODT/EPUB via fflate (MIT) + OOXML/OPF text stripping; RTF/HTML/EML/
 * ICS/VCF/IPYNB via small deterministic parsers. Output shape matches the
 * PDF/DOCX pipeline: DocPage[] → Document Studio → DuckDB-searchable.
 */
import type { DocPage } from './documents';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (_m, code: string) => {
    const c = code.toLowerCase();
    if (c.startsWith('#x')) return String.fromCodePoint(parseInt(c.slice(2), 16));
    if (c.startsWith('#')) return String.fromCodePoint(parseInt(c.slice(1), 10));
    return ENTITIES[code] ?? `&${code};`;
  });
}

/** Strip XML/HTML tags; block-closing tags become line breaks. */
function stripTags(xml: string): string {
  return decodeEntities(
    xml
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|tr|section|article|a:p|w:p|text:p|text:h)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[\t ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function chunkBlocks(blocks: string[], perPage = 30): DocPage[] {
  const pages: DocPage[] = [];
  for (let i = 0; i < blocks.length; i += perPage) {
    const text = blocks.slice(i, i + perPage).join('\n').trim();
    if (text) pages.push({ page: pages.length + 1, text });
  }
  return pages.length ? pages : [{ page: 1, text: '(empty document)' }];
}

async function unzip(file: Blob): Promise<Record<string, Uint8Array>> {
  const fflate = (await import('fflate')) as unknown as { unzipSync(b: Uint8Array): Record<string, Uint8Array> };
  return fflate.unzipSync(new Uint8Array(await file.arrayBuffer()));
}

function u8Text(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/** PPTX — one page per slide, in slide order (ppt/slides/slideN.xml). */
export async function docPagesFromPptx(file: Blob): Promise<DocPage[]> {
  const entries = await unzip(file);
  const slides = Object.keys(entries)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => parseInt(a.match(/\d+/)![0], 10) - parseInt(b.match(/\d+/)![0], 10));
  if (!slides.length) throw Object.assign(new Error('no slides found in PPTX'), { code: 'E_EMPTY_DOC' });
  return slides.map((name, i) => ({ page: i + 1, text: stripTags(u8Text(entries[name])) || `(slide ${i + 1}: no text)` }));
}

/** ODT — content.xml paragraphs, chunked 30 per page. */
export async function docPagesFromOdt(file: Blob): Promise<DocPage[]> {
  const entries = await unzip(file);
  const content = entries['content.xml'];
  if (!content) throw Object.assign(new Error('no content.xml in ODT'), { code: 'E_EMPTY_DOC' });
  return chunkBlocks(stripTags(u8Text(content)).split('\n').map((s) => s.trim()).filter(Boolean));
}

/** EPUB — spine-ordered XHTML chapters. */
export async function docPagesFromEpub(file: Blob): Promise<DocPage[]> {
  const entries = await unzip(file);
  const container = entries['META-INF/container.xml'];
  if (!container) throw Object.assign(new Error('no container.xml in EPUB'), { code: 'E_EMPTY_DOC' });
  const opfPath = (u8Text(container).match(/full-path="([^"]+)"/) ?? [])[1];
  const opf = opfPath ? entries[opfPath] : undefined;
  if (!opf) throw Object.assign(new Error('no OPF in EPUB'), { code: 'E_EMPTY_DOC' });
  const opfText = u8Text(opf);
  const manifest = new Map<string, string>();
  for (const m of opfText.matchAll(/<item\b[^>]*\bid="([^"]+)"[^>]*\bhref="([^"]+)"/g)) manifest.set(m[1], m[2]);
  const order = [...opfText.matchAll(/<itemref\b[^>]*\bidref="([^"]+)"/g)].map((m) => manifest.get(m[1])).filter((h): h is string => !!h);
  const pages: DocPage[] = [];
  for (const href of order.slice(0, 200)) {
    const key = Object.keys(entries).find((k) => k === href || k.endsWith('/' + href));
    if (!key) continue;
    const text = stripTags(u8Text(entries[key]));
    if (text) pages.push(...chunkBlocks(text.split('\n').map((s) => s.trim()).filter(Boolean), 40));
  }
  return pages.length ? pages : [{ page: 1, text: '(empty EPUB)' }];
}

/** RTF — control words stripped; \par becomes a line break. */
export async function docPagesFromRtf(file: Blob): Promise<DocPage[]> {
  const raw = await file.text();
  const text = decodeEntities(
    raw
      .replace(/\\par[d]?/g, '\n')
      .replace(/\\line/g, '\n')
      .replace(/\\'([0-9a-fA-F]{2})/g, (_m, h: string) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
      .replace(/[{}]/g, ''),
  )
    .replace(/[\t ]+/g, ' ')
    .trim();
  return chunkBlocks(text.split('\n').map((s) => s.trim()).filter(Boolean));
}

export function docPagesFromHtml(text: string): DocPage[] {
  return chunkBlocks(stripTags(text).split('\n').map((s) => s.trim()).filter(Boolean));
}

export function docPagesFromPlainText(text: string): DocPage[] {
  return chunkBlocks(text.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean), 40);
}

/** EML — headers block + first text/plain part (QP-decoded); base64 bodies noted. */
export async function docPagesFromEml(file: Blob): Promise<DocPage[]> {
  const raw = await file.text();
  const split = raw.indexOf('\r\n\r\n') >= 0 ? raw.indexOf('\r\n\r\n') : raw.indexOf('\n\n');
  const headerText = (split >= 0 ? raw.slice(0, split) : raw).replace(/\r\n[ \t]/g, ' ');
  const headers = headerText.split(/\r?\n/).filter((l) => /^(from|to|cc|subject|date|message-id):/i.test(l)).map((l) => l.trim());
  let body = split >= 0 ? raw.slice(split).replace(/^\r?\n\r?\n/, '') : '';
  const boundary = /boundary="?([^"\r\n;]+)/i.exec(raw)?.[1];
  if (boundary) {
    const parts = body.split('--' + boundary);
    const plain = parts.find((p) => /content-type:\s*text\/plain/i.test(p));
    if (plain) body = plain.split(/\r?\n\r?\n/).slice(1).join('\n');
  }
  if (/content-transfer-encoding:\s*base64/i.test(body.slice(0, 500))) {
    body = '[base64-encoded body skipped]';
  } else {
    body = body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_m, h: string) => String.fromCharCode(parseInt(h, 16)));
  }
  const blocks = [...headers, '', ...body.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean)];
  return chunkBlocks(blocks, 40);
}

/** ICS — one page per event (cap 50). */
export async function docPagesFromIcs(file: Blob): Promise<DocPage[]> {
  const raw = (await file.text()).replace(/\r\n[ \t]/g, '');
  const events = raw.split(/(?=BEGIN:VEVENT)/).filter((b) => b.includes('BEGIN:VEVENT')).slice(0, 50);
  const blocks = events.map((ev) => {
    const pick = (key: string) => new RegExp('^' + key + '[^:\r\n]*:(.*)$', 'm').exec(ev)?.[1]?.trim() ?? '';
    return ['Event: ' + (pick('SUMMARY') || '(untitled)'), 'When: ' + pick('DTSTART'), 'Ends: ' + pick('DTEND'), 'Where: ' + pick('LOCATION'), pick('DESCRIPTION')].filter((l) => l.split(': ').length > 1 || l.startsWith('Event')).join('\n');
  });
  return chunkBlocks(blocks.length ? blocks : [raw.slice(0, 2000)], 20);
}

/** VCF — one page per contact card. */
export async function docPagesFromVcf(file: Blob): Promise<DocPage[]> {
  const raw = (await file.text()).replace(/\r\n[ \t]/g, '');
  const cards = raw.split(/(?=BEGIN:VCARD)/).filter((b) => b.includes('BEGIN:VCARD')).slice(0, 100);
  const blocks = cards.map((card) => {
    const lines = card.split(/\r?\n/).filter((l) => /^(FN|N|ORG|TITLE|EMAIL|TEL|ADR|NOTE)[^:]*:/i.test(l)).map((l) => l.trim());
    return lines.length ? lines.join('\n') : '(contact)';
  });
  return chunkBlocks(blocks.length ? blocks : [raw.slice(0, 2000)], 25);
}

/** Jupyter notebook — markdown/code cells as blocks (outputs summarized). */
export async function docPagesFromIpynb(file: Blob): Promise<DocPage[]> {
  const nb = JSON.parse(await file.text()) as { cells?: Array<{ cell_type: string; source: string | string[] }> };
  const blocks: string[] = [];
  for (const cell of nb.cells ?? []) {
    const src = Array.isArray(cell.source) ? cell.source.join('') : cell.source;
    if (!src?.trim()) continue;
    blocks.push(cell.cell_type === 'markdown' ? src.trim() : '```\n' + src.trim() + '\n```');
  }
  return chunkBlocks(blocks.length ? blocks : ['(empty notebook)'], 15);
}

/** Outlook MSG (CFB) via @kenjiuno/msgreader (MIT) — headers + body. */
export async function docPagesFromMsg(file: Blob): Promise<DocPage[]> {
  const mod = (await import('@kenjiuno/msgreader')) as unknown as {
    default: new (buf: ArrayBuffer) => {
      extractMsg(): {
        subject?: string; senderName?: string; body?: string;
        recipients?: Array<{ name?: string; email?: string }>;
      };
    };
  };
  const msg = new mod.default(await file.arrayBuffer()).extractMsg();
  const blocks: string[] = [];
  if (msg.subject) blocks.push('Subject: ' + msg.subject);
  if (msg.senderName) blocks.push('From: ' + msg.senderName);
  const to = (msg.recipients ?? []).map((r) => r.name || r.email).filter(Boolean).join(', ');
  if (to) blocks.push('To: ' + to);
  if (msg.body?.trim()) blocks.push(msg.body.trim());
  return chunkBlocks(blocks.length ? blocks : ['(empty message)'], 40);
}
