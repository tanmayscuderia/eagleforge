/**
 * Local ingestion capabilities — registered alongside the SQL caps.
 * eagle.document.extract.v1 — PDF/DOCX/PPTX/ODT/EPUB/RTF/HTML/MD/TXT/EML/ICS/
 *   VCF/IPYNB → per-page text (pdf.js / mammoth / fflate / small parsers). Local.
 * eagle.data.import_table.v1 — XLSX/XLS/ODS/JSON/NDJSON/YAML/TOML/XML → typed
 *   rows + CSV. Local, deterministic.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { profileTable } from '@eagle/capability-registry';
import { extractPdfText, extractDocxText, xlsxToRows, rowsToCsv, renderPdfPagesToCanvas, type DocExtract } from './documents';
import { ocrCanvases } from './ocr';
import { detectKind } from './detect';
import {
  docPagesFromMsg, docPagesFromPptx, docPagesFromOdt, docPagesFromEpub, docPagesFromRtf,
  docPagesFromHtml, docPagesFromPlainText, docPagesFromEml, docPagesFromIcs,
  docPagesFromVcf, docPagesFromIpynb,
} from './docformats';
import { jsonToRows, ndjsonToRows, rowsFromYaml, rowsFromToml, rowsFromXml, rowsFromSheet, rowsFromParquet } from './tabular';
import { resolveMediaFile, fileOrRefSchema, type FileResolver } from './fileResolver';

async function extractAny(file: File): Promise<{ pages: Array<{ page: number; text: string }>; kind: DocExtract['meta']['kind'] }> {
  const kind = await detectKind(file);
  switch (kind) {
    case 'pdf': {
      const d = await extractPdfText(file);
      const total = d.pages.reduce((a, p) => a + p.text.length, 0);
      if (total < 30 && d.pages.length <= 20) {
        // scanned document — no text layer → local OCR (tesseract, capped 10 pages)
        try {
          const canvases = await renderPdfPagesToCanvas(file, 10);
          const pages = await ocrCanvases(canvases);
          if (pages.some((p) => p.text.length > 6)) return { pages, kind: 'pdf' };
        } catch {
          // OCR engine unavailable — keep the honest (empty) text layer
        }
      }
      return { pages: d.pages, kind: 'pdf' };
    }
    case 'docx': { const d = await extractDocxText(file); return { pages: d.pages, kind: 'docx' }; }
    case 'pptx': return { pages: await docPagesFromPptx(file), kind: 'pdf' };
    case 'odt': return { pages: await docPagesFromOdt(file), kind: 'pdf' };
    case 'epub': return { pages: await docPagesFromEpub(file), kind: 'pdf' };
    case 'rtf': return { pages: await docPagesFromRtf(file), kind: 'docx' };
    case 'html': return { pages: docPagesFromHtml(await file.text()), kind: 'docx' };
    case 'markdown':
    case 'text': return { pages: docPagesFromPlainText(await file.text()), kind: 'docx' };
    case 'eml': return { pages: await docPagesFromEml(file), kind: 'docx' };
    case 'ics': return { pages: await docPagesFromIcs(file), kind: 'docx' };
    case 'vcf': return { pages: await docPagesFromVcf(file), kind: 'docx' };
    case 'ipynb': return { pages: await docPagesFromIpynb(file), kind: 'docx' };
    case 'msg': return { pages: await docPagesFromMsg(file), kind: 'docx' };
    default:
      throw Object.assign(new Error(`unsupported document type: ${file.name} (${kind})`), { code: 'E_BAD_INPUT', recoverable: true });
  }
}

function withStats(pages: Array<{ page: number; text: string }>, kind: 'pdf' | 'docx'): DocExtract {
  const chars = pages.reduce((a, p) => a + p.text.length, 0);
  const words = pages.reduce((a, p) => a + p.text.split(/\s+/).filter(Boolean).length, 0);
  return { pages, meta: { pages: pages.length, words, chars, kind } };
}

async function importAnyTable(file: File): Promise<{ rows: Array<Record<string, unknown>> }> {
  const kind = await detectKind(file);
  switch (kind) {
    case 'xlsx': return { rows: await xlsxToRows(file) };
    case 'xls':
    case 'ods': return { rows: await rowsFromSheet(file, kind) };
    case 'json': return { rows: jsonToRows(JSON.parse(await file.text())) };
    case 'ndjson': return { rows: ndjsonToRows(await file.text()) };
    case 'yaml': return { rows: await rowsFromYaml(await file.text()) };
    case 'toml': return { rows: await rowsFromToml(await file.text()) };
    case 'parquet': return { rows: await rowsFromParquet(file) };
    case 'xml': return { rows: await rowsFromXml(await file.text()) };
    default:
      throw Object.assign(new Error(`unsupported table type: ${file.name} (${kind})`), { code: 'E_BAD_INPUT', recoverable: true });
  }
}

function makeDocumentExtractCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.document.extract.v1',
    version: '0.2.0',
    description: 'Extract text from documents locally in the browser (pdf.js, mammoth, fflate + small parsers): PDF, DOCX, PPTX, ODT, EPUB, RTF, HTML, Markdown, TXT, EML, ICS, VCF, IPYNB. Per-page text plus word/char counts. Deterministic — bytes never leave the device.',
    category: 'documents',
    tags: ['pdf', 'docx', 'pptx', 'odt', 'epub', 'rtf', 'html', 'markdown', 'txt', 'eml', 'ics', 'vcf', 'ipynb', 'msg', 'ocr', 'scanned', 'document', 'extract', 'text', 'pages', 'local'],
    inputSchema: fileOrRefSchema(),
    outputSchema: { type: 'object', required: ['pages', 'meta'], properties: { pages: { type: 'array' }, meta: { type: 'object' } } },
    accepts: ['pdf', 'docx', 'pptx', 'odt', 'epub', 'rtf', 'html', 'markdown', 'text', 'eml', 'ics', 'vcf', 'ipynb', 'msg', 'application/pdf'],
    produces: ['document'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: true,
    effects: 'none',
    timeoutMs: 60000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      const out = await extractAny(file);
      const stats = withStats(out.pages, out.kind);
      return { pages: out.pages, meta: stats.meta };
    },
    async validate(output) {
      const p = (output as { pages: unknown[] }).pages;
      const base = validateAgainstSchema(output, { type: 'object', required: ['pages', 'meta'] }, 'document.extract.check');
      return { valid: base.valid && Array.isArray(p) && p.length > 0, validator: 'document.extract.check' };
    },
  };
}

function makeTableImportCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.data.import_table.v1',
    version: '0.1.0',
    description: 'Import tabular data into a typed table with column profiling: XLSX, legacy XLS, ODS, JSON, NDJSON, YAML, TOML, XML. Local, deterministic — no model call, nothing uploaded.',
    category: 'data',
    tags: ['xlsx', 'xls', 'ods', 'excel', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'parquet', 'workbook', 'spreadsheet', 'import', 'parse', 'table', 'data'],
    inputSchema: fileOrRefSchema(),
    outputSchema: { type: 'object', required: ['rows', 'profile', 'csv'], properties: { rows: { type: 'array' }, profile: { type: 'object' }, csv: { type: 'string' } } },
    accepts: ['xlsx', 'xls', 'ods', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'parquet', 'table'],
    produces: ['table'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: true,
    effects: 'none',
    timeoutMs: 60000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      const { rows } = await importAnyTable(file);
      return { rows, profile: profileTable(rows), csv: rowsToCsv(rows) };
    },
    async validate(output) {
      const base = validateAgainstSchema(output, { type: 'object', required: ['rows', 'profile', 'csv'] }, 'table.import.check');
      const rows = (output as { rows: unknown[] }).rows;
      return { valid: base.valid && Array.isArray(rows), validator: 'table.import.check' };
    },
  };
}

/** Studio/DAG instances — direct `file` literal use (buildDocumentStudio, importTable…). */
export const documentExtractCap = makeDocumentExtractCap(() => null);
export const tableImportCap = makeTableImportCap(() => null);

/** Agent instances — resolve `fileRef` against the app's ingested files. */
export const agentDocumentCaps = (resolveFile: FileResolver): CapabilityManifest[] => [
  makeDocumentExtractCap(resolveFile),
  makeTableImportCap(resolveFile),
];
