/**
 * EagleForge — local document ingestion (PDF / DOCX / XLSX).
 *
 * Deterministic extraction, fully in-browser: heavy parsers are dynamic
 * imports so the main bundle stays lean and bytes never leave the device.
 * Pure helpers here are unit-testable in Node (no DOM at import time).
 */

export interface DocPage { page: number; text: string }

export interface DocExtract {
  pages: DocPage[];
  meta: { pages: number; words: number; chars: number; kind: 'pdf' | 'docx' };
}

function stats(pages: DocPage[]): { pages: number; words: number; chars: number } {
  const chars = pages.reduce((a, p) => a + p.text.length, 0);
  const words = pages.reduce((a, p) => a + p.text.split(/\s+/).filter(Boolean).length, 0);
  return { pages: pages.length, words, chars };
}

/** Extract per-page text from a PDF with pdf.js (worker served as a Vite asset). */
export async function extractPdfText(file: Blob): Promise<DocExtract> {
  const node = typeof document === 'undefined';
  const workerUrl = node ? '' : (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const pdfjs = (await import(node
    ? 'pdfjs-dist/legacy/build/pdf.mjs'
    : 'pdfjs-dist')) as typeof import('pdfjs-dist');
  if (node) {
    // Node/vitest: fake worker resolves the sibling worker module by absolute path
    try {
      const { createRequire } = await import('node:module');
      const req = createRequire(import.meta.url);
      pdfjs.GlobalWorkerOptions.workerSrc = req.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
    } catch { /* fall through — extraction may still work inline */ }
  } else {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  }
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: DocPage[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    let text = '';
    let lastLine: number | null = null;
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Math.round((item.transform[5] ?? 0) / 4); // quantized line position
      if (lastLine !== null && y !== lastLine) text += '\n';
      else if (text && !text.endsWith('\n') && !text.endsWith(' ')) text += ' ';
      text += item.str;
      lastLine = y;
    }
    pages.push({ page: p, text: text.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim() });
  }
  await doc.destroy();
  return { pages, meta: { ...stats(pages), kind: 'pdf' } };
}

/** Extract text from a DOCX with mammoth — one "page" per non-empty paragraph block. */
export async function extractDocxText(file: Blob): Promise<DocExtract> {
  const mammoth = await import('mammoth/mammoth.browser.min.js');
  const { value } = await (mammoth as { extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<{ value: string }> })
    .extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const blocks = value.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const pages: DocPage[] = (blocks.length ? blocks : [value.trim()]).map((text, i) => ({ page: i + 1, text }));
  return { pages, meta: { ...stats(pages), kind: 'docx' } };
}

/** Parse an XLSX into typed rows (first sheet). Empty rows are dropped. */
export async function xlsxToRows(file: Blob): Promise<Array<Record<string, unknown>>> {
  type ReadXlsx = (input: unknown) => Promise<unknown>;
  // universal single-thread build: same entry works in the browser app and Node tests
  const mod = (await import('read-excel-file/universal-single-thread')) as unknown as { default: ReadXlsx };
  const raw = await mod.default(file) as unknown;
  // v9 returns Sheet[] ({sheet, data}); older builds returned rows[][] or {data}
  let rows: unknown[][];
  if (Array.isArray(raw)) {
    rows = Array.isArray(raw[0])
      ? (raw as unknown[][])
      : ((raw as Array<{ data?: unknown[][] }>).find((s) => s.data?.length)?.data ?? []);
  } else {
    rows = (raw as { data?: unknown[][] }).data ?? [];
  }
  if (!rows.length) return [];
  const header = (rows[0] as unknown[]).map((h, i) => {
    const name = String(h ?? '').trim();
    return name || `column_${i + 1}`;
  });
  return (rows.slice(1) as unknown[][])
    .filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim() !== ''))
    .map((r) => {
      const row: Record<string, unknown> = {};
      header.forEach((h, i) => {
        const raw = r[i] === null || r[i] === undefined ? '' : String(r[i]).trim();
        row[h] = raw !== '' && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
      });
      return row;
    });
}

/** Serialize rows to strict CSV (RFC-4180 quoting) — the inverse of the ingest parser. */
export function rowsToCsv(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return '';
  const header = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header.map(esc).join(','), ...rows.map((r) => header.map((h) => esc(r[h])).join(','))].join('\n');
}

/** Pages → CSV (page,text) so DuckDB registers the document as a queryable dataset. */
export function pagesToCsv(pages: DocPage[]): string {
  return rowsToCsv(pages.map((p) => ({ page: p.page, text: p.text })));
}

/** Drop repeat drops: identical name+size+mtime arriving via dt.files AND entry traversal. */
export function dedupeFiles(files: File[]): File[] {
  const seen = new Set<string>();
  return files.filter((f) => {
    const key = `${f.name}|${f.size}|${f.lastModified}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
/**
 * Render PDF pages to canvases (for OCR of scanned documents).
 * Same worker setup as text extraction; capped page count + side length.
 */
export async function renderPdfPagesToCanvas(
  file: Blob,
  maxPages = 10,
  maxSide = 1600,
): Promise<Array<{ page: number; canvas: HTMLCanvasElement }>> {
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const out: Array<{ page: number; canvas: HTMLCanvasElement }> = [];
  const count = Math.min(doc.numPages, maxPages);
  for (let p = 1; p <= count; p++) {
    const page = await doc.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, Math.max(1, maxSide / Math.max(base.width, base.height)));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Object.assign(new Error('canvas 2d unavailable'), { code: 'E_OCR' });
    await page.render({ canvas, viewport }).promise;
    out.push({ page: p, canvas });
  }
  await doc.destroy();
  return out;
}

/**
 * Page-by-page painter for the source viewer: ONE parsed PDF, pages
 * rasterized lazily on request (the viewer never paints a page nobody
 * scrolls to). Same worker setup as extraction; side length is capped.
 */
export async function openPdfPainter(file: Blob, maxSide = 1400): Promise<{
  pageCount: number;
  paint: (page: number) => Promise<HTMLCanvasElement>;
  close: () => void;
}> {
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  return {
    pageCount: doc.numPages,
    paint: async (page: number) => {
      const p = await doc.getPage(page);
      const base = p.getViewport({ scale: 1 });
      const scale = Math.min(2.5, Math.max(0.5, maxSide / Math.max(base.width, base.height)));
      const viewport = p.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw Object.assign(new Error('canvas 2d unavailable'), { code: 'E_OCR' });
      await p.render({ canvas, viewport }).promise;
      return canvas;
    },
    close: () => { void doc.destroy(); },
  };
}

/**
 * Merge PDFs at the byte level with pdf-lib (lazy import — the library is
 * only fetched when the user asks for a merge). Page order follows the
 * drop order; pages are COPIED, never re-rendered, so layout is preserved
 * exactly. Everything stays in the browser.
 */
export async function mergePdfs(files: File[]): Promise<{ file: File; numPages: number }> {
  if (files.length < 2) throw new Error('merge needs at least two PDFs');
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const f of files) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    for (const page of await out.copyPages(src, src.getPageIndices())) out.addPage(page);
  }
  const bytes = await out.save();
  const base = (files[0].name || 'document').replace(/\.pdf$/i, '');
  const name = `${base} +${files.length - 1} merged.pdf`;
  return { file: new File([new Uint8Array(bytes)], name, { type: 'application/pdf' }), numPages: out.getPageCount() };
}
