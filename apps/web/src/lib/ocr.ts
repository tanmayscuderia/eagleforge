/**
 * EagleForge — OCR for scanned documents (tesseract.js, Apache-2.0),
 * self-hosted engine assets from /eagleforge/vendor/tesseract (copied at
 * build time by scripts/copy-vendor.mjs — same layout EagleKit proven).
 * The worker is created lazily on first scanned page and cached.
 */
import type { DocPage } from './documents';

const VENDOR = '/eagleforge/vendor/tesseract';
type OcrWorker = { recognize(image: unknown): Promise<{ data: { text: string } }> };

let workerPromise: Promise<OcrWorker> | null = null;

function getOcrWorker(): Promise<OcrWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = (await import('tesseract.js')) as unknown as {
        createWorker(lang: string, oem: number, o: Record<string, unknown>): Promise<OcrWorker>;
      };
      return createWorker('eng', 1, {
        workerPath: `${VENDOR}/worker.min.js`,
        corePath: `${VENDOR}/core`,
        langPath: `${VENDOR}/lang`,
        workerBlobURL: false, // load our same-origin worker script directly
        gzip: true,
      });
    })();
    workerPromise.catch(() => {
      workerPromise = null; // allow retry after a failed engine load
    });
  }
  return workerPromise;
}

export async function ocrCanvases(items: Array<{ page: number; canvas: HTMLCanvasElement }>): Promise<DocPage[]> {
  const worker = await getOcrWorker();
  const pages: DocPage[] = [];
  for (const item of items) {
    const { data } = await worker.recognize(item.canvas);
    pages.push({ page: item.page, text: '[ocr] ' + (data.text ?? '').replace(/\s+/g, ' ').trim() });
  }
  return pages;
}

export function isOcrAvailable(): boolean {
  return typeof document !== 'undefined';
}
