/**
 * EagleForge — format detection before trust.
 * Magic bytes first, extensions as fallback (folder drops often carry empty MIME).
 * Pattern credited to EagleKit's file-type-detector (MIT).
 */
export type FileKind =
  | 'csv' | 'tsv' | 'xlsx' | 'xls' | 'ods' | 'parquet'
  | 'json' | 'ndjson' | 'yaml' | 'toml' | 'xml'
  | 'pdf' | 'docx' | 'pptx' | 'odt' | 'epub' | 'rtf' | 'html' | 'markdown' | 'text'
  | 'eml' | 'ics' | 'vcf' | 'ipynb' | 'msg'
  | 'zip' | 'gz'
  | 'audio' | 'video' | 'image'
  | 'unsupported';

export const SUPPORTED_SUMMARY =
  'CSV/TSV, XLSX/XLS/ODS, JSON/NDJSON/YAML/TOML/XML, PDF, DOCX/PPTX/ODT/RTF/EPUB/MD/HTML/TXT, EML/ICS/VCF/IPYNB, ZIP/GZ, audio, video, images';

export const SIZE_CAPS = {
  tableBytes: 25 << 20,
  docBytes: 60 << 20,
  archiveBytes: 50 << 20,
  zipEntries: 200,
  zipDepth: 2,
} as const;

const EXT_AUDIO = ['mp3', 'wav', 'm4a', 'ogg', 'oga', 'opus', 'flac', 'aac', 'weba'];
const EXT_VIDEO = ['mp4', 'webm', 'mov', 'mkv', 'avi'];
const EXT_IMAGE = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif'];
const DOC_KINDS: FileKind[] = ['pdf', 'docx', 'pptx', 'odt', 'epub', 'rtf', 'html', 'markdown', 'text', 'eml', 'ics', 'vcf', 'ipynb', 'msg'];
const TABLE_KINDS: FileKind[] = ['csv', 'tsv', 'xlsx', 'xls', 'ods', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'parquet'];

export function isDocumentKind(kind: FileKind): boolean { return DOC_KINDS.includes(kind); }
export function isTableKind(kind: FileKind): boolean { return TABLE_KINDS.includes(kind); }

function ext(name: string): string {
  return (name.split('.').pop() ?? '').toLowerCase();
}

function latin1(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return s;
}

function isTextish(bytes: Uint8Array): boolean {
  const n = Math.min(bytes.length, 512);
  if (n === 0) return false;
  let weird = 0;
  for (let i = 0; i < n; i++) {
    const b = bytes[i];
    if (b === 0) return false;
    if (b < 9 || (b > 13 && b < 32)) weird++;
  }
  return weird / n < 0.05;
}

function fromTextContent(name: string, text: string): FileKind {
  const e = ext(name);
  const trimmed = text.slice(0, 8192).trim();
  if (!trimmed) return 'unsupported';
  if (trimmed.startsWith('BEGIN:VCALENDAR') || e === 'ics') return 'ics';
  if (trimmed.startsWith('BEGIN:VCARD') || e === 'vcf') return 'vcf';
  if (/^\{[\s\S]*"nbformat"\s*:/.test(trimmed) || e === 'ipynb') return 'ipynb';
  if (e === 'json' || e === 'geojson') return 'json';
  if (e === 'ndjson' || e === 'jsonl') return 'ndjson';
  if (e === 'yaml' || e === 'yml') return 'yaml';
  if (e === 'toml') return 'toml';
  if (e === 'xml' || e === 'svg' || e === 'rss') return 'xml';
  if (e === 'md' || e === 'markdown') return 'markdown';
  if (e === 'html' || e === 'htm') return 'html';
  if (e === 'eml') return 'eml';
  if (e === 'msg') return 'msg';
  if (e === 'csv') return 'csv';
  if (e === 'tsv') return 'tsv';
  if (e === 'rtf') return 'rtf';
  // content sniffing for extension-less text
  if (/^<\?xml|^\s*<[a-z!]/i.test(trimmed)) {
    return /<!doctype html|<html[\s>]/i.test(trimmed.slice(0, 2000)) ? 'html' : 'xml';
  }
  try { JSON.parse(text); return 'json'; } catch { /* not a single JSON doc */ }
  const lines = trimmed.split(/\r?\n/);
  if (lines.length > 1 && lines.every((l) => { try { JSON.parse(l); return true; } catch { return false; } })) return 'ndjson';
  if (/^(---|%|[A-Za-z][\w.-]*:\s)/m.test(trimmed)) return 'yaml';
  if (/^\[[A-Za-z][\w.-]*\]/m.test(trimmed) && /=/.test(trimmed)) return 'toml';
  return 'text';
}

export async function detectKind(file: File): Promise<FileKind> {
  const e = ext(file.name);
  const mime = file.type;
  const bytes = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  if (bytes.length === 0) return 'unsupported';
  const magic = latin1(bytes.subarray(0, 512));
  if (magic.startsWith('%PDF')) return 'pdf';
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) return 'gz';
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 3 || bytes[2] === 5 || bytes[2] === 7)) {
    const names = latin1(bytes); // zip entry names are never compressed
    if (names.includes('epub+zip')) return 'epub';
    const hasCT = names.includes('[Content_Types].xml');
    if (hasCT && names.includes('word/')) return 'docx';
    if (hasCT && names.includes('ppt/')) return 'pptx';
    if ((hasCT && names.includes('xl/')) || names.includes('xl/workbook.xml')) return 'xlsx';
    if (e === 'docx' || e === 'pptx' || e === 'xlsx') return e as FileKind;
    if (names.includes('opendocument.text') || e === 'odt') return 'odt';
    if (names.includes('opendocument.spreadsheet') || e === 'ods') return 'ods';
    return 'zip';
  }
  if (magic.startsWith(String.raw`{\rtf`)) return 'rtf';
  // CFB (Compound File Binary): .msg is parseable; legacy .doc/.ppt stay honest
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    if (e === 'msg') return 'msg';
    if (e === 'xls') return 'xls'; // legacy .xls is also a CFB container
    return 'unsupported';
  }
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return 'unsupported'; // PE executable — never route
  if (magic.startsWith('PAR1')) return 'parquet';
  // Ogg container: Opus/Vorbis audio (folder drops of .opus often carry empty MIME — magic decides)
  if (magic.startsWith('OggS')) return e === 'ogv' ? 'video' : 'audio';
  if (EXT_AUDIO.includes(e) || mime.startsWith('audio/')) return 'audio';
  if (EXT_VIDEO.includes(e) || mime.startsWith('video/')) return 'video';
  if (EXT_IMAGE.includes(e) || mime.startsWith('image/')) return 'image';
  if (isTextish(bytes)) return fromTextContent(file.name, new TextDecoder().decode(bytes));
  return 'unsupported';
}
