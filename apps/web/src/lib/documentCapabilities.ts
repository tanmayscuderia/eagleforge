/**
 * Local document capabilities — registered alongside the SQL caps.
 * eagle.document.extract.v1  — PDF/DOCX → per-page text (pdf.js / mammoth, local).
 * eagle.data.import_xlsx.v1  — XLSX → typed rows + CSV (read-excel-file, local).
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { profileTable } from '@eagle/capability-registry';
import { extractPdfText, extractDocxText, xlsxToRows, rowsToCsv } from './documents';

const PDF_EXT = /\.(pdf)$/i;
const DOCX_EXT = /\.(docx)$/i;
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const documentExtractCap: CapabilityManifest = {
  id: 'eagle.document.extract.v1',
  version: '0.1.0',
  description: 'Extract text from PDF/DOCX documents locally in the browser (pdf.js/mammoth). Returns per-page text plus word/char counts. Deterministic — bytes never leave the device.',
  category: 'documents',
  tags: ['pdf', 'docx', 'document', 'extract', 'text', 'pages', 'words', 'local', 'transcript'],
  inputSchema: { type: 'object', required: ['file'], properties: { file: { type: 'object' } } },
  outputSchema: { type: 'object', required: ['pages', 'meta'], properties: { pages: { type: 'array' }, meta: { type: 'object' } } },
  accepts: ['pdf', 'application/pdf', 'docx'],
  produces: ['document'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 60000,
  async execute(input) {
    const { file } = input as { file: File };
    const isPdf = PDF_EXT.test(file.name) || file.type === 'application/pdf';
    const isDocx = DOCX_EXT.test(file.name) || file.type === DOCX_MIME;
    if (!isPdf && !isDocx) {
      throw Object.assign(new Error(`unsupported document type: ${file.name}`), { code: 'E_BAD_INPUT', recoverable: true });
    }
    const out = isPdf ? await extractPdfText(file) : await extractDocxText(file);
    return { pages: out.pages, meta: out.meta };
  },
  async validate(output) {
    const p = (output as { pages: unknown[] }).pages;
    const base = validateAgainstSchema(output, { type: 'object', required: ['pages', 'meta'] }, 'document.extract.check');
    return { valid: base.valid && Array.isArray(p) && p.length > 0, validator: 'document.extract.check' };
  },
};

export const xlsxImportCap: CapabilityManifest = {
  id: 'eagle.data.import_xlsx.v1',
  version: '0.1.0',
  description: 'Import an XLSX workbook into a typed table with column profiling. Local, deterministic — no model call, nothing uploaded.',
  category: 'data',
  tags: ['xlsx', 'excel', 'workbook', 'spreadsheet', 'import', 'parse', 'table', 'data'],
  inputSchema: { type: 'object', required: ['file'], properties: { file: { type: 'object' } } },
  outputSchema: { type: 'object', required: ['rows', 'profile', 'csv'], properties: { rows: { type: 'array' }, profile: { type: 'object' }, csv: { type: 'string' } } },
  accepts: ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  produces: ['table'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 60000,
  async execute(input) {
    const { file } = input as { file: File };
    const rows = await xlsxToRows(file);
    return { rows, profile: profileTable(rows), csv: rowsToCsv(rows) };
  },
  async validate(output) {
    const base = validateAgainstSchema(output, { type: 'object', required: ['rows', 'profile', 'csv'] }, 'xlsx.import.check');
    const rows = (output as { rows: unknown[] }).rows;
    return { valid: base.valid && Array.isArray(rows), validator: 'xlsx.import.check' };
  },
};