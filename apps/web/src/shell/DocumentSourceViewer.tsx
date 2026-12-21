/**
 * DocumentSourceViewer — the document itself, on stage (PR-DOCVIEW).
 * The studio below analyses extracted text; this pane shows what the user
 * actually dropped. PDF pages are rasterized locally by pdf.js (nothing
 * leaves the browser); Word documents render as page-styled blocks — a
 * .docx has no fixed pages in the browser, so blocks follow the extracted
 * structure and the header says so. Rendering is lazy and bounded: the
 * first pages paint on mount, the rest on request; a page that fails to
 * rasterize names the problem instead of showing nothing.
 */
import { useEffect, useRef, useState } from 'react';
import { extractDocxText, openPdfPainter } from '../lib/documents';
import { SplitHandle } from '../ui/primitives';

const PAGE_STEP = 6;
const SHEET = 'mx-auto w-full max-w-[820px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.28)]';

type Painter = Awaited<ReturnType<typeof openPdfPainter>>;

function PdfPage({ painter, page }: { painter: Painter; page: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'pending' | 'ready' | 'failed'>('pending');
  useEffect(() => {
    let alive = true;
    setState('pending');
    painter.paint(page).then((canvas) => {
      if (!alive || !host.current) return;
      host.current.replaceChildren(canvas);
      setState('ready');
    }).catch(() => { if (alive) setState('failed'); });
    return () => { alive = false; };
  }, [painter, page]);
  return (
    <div data-testid="doc-page" className={`${SHEET} relative`}>
      {state !== 'ready' && (
        <div className={`flex aspect-[8.5/11] items-center justify-center px-6 text-center text-xs ${state === 'failed' ? 'text-danger' : 'text-neutral-500'}`}>
          {state === 'failed' ? `page ${page} could not be rendered — the extracted text below is complete` : `page ${page}…`}
        </div>
      )}
      <div ref={host} className="[&>canvas]:block [&>canvas]:h-auto [&>canvas]:w-full" />
    </div>
  );
}
export function DocumentSourceViewer({
  file, kind, height, onHeightChange, onHeightReset,
}: {
  file: File;
  kind: string;
  /** Pane height in px (persisted by the owner). */
  height: number;
  onHeightChange: (h: number) => void;
  onHeightReset: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [painter, setPainter] = useState<Painter | null>(null);
  const [blocks, setBlocks] = useState<string[]>([]);
  const [count, setCount] = useState(0);
  const [shown, setShown] = useState(PAGE_STEP);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    let opened: Painter | null = null;
    setPainter(null); setBlocks([]); setCount(0); setShown(PAGE_STEP); setError(null);
    (async () => {
      try {
        if (kind === 'pdf') {
          opened = await openPdfPainter(file);
          if (!alive) { opened.close(); return; }
          setPainter(opened);
          setCount(opened.pageCount);
        } else {
          const doc = await extractDocxText(file);
          if (!alive) return;
          setBlocks(doc.pages.map((p) => p.text));
          setCount(doc.pages.length);
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    })();
    return () => { alive = false; opened?.close(); };
  }, [file, kind]);
  const unit = kind === 'pdf' ? 'pages' : 'blocks';
  const remaining = Math.max(0, count - shown);
  const note = kind === 'pdf'
    ? 'rendered locally — page images never leave the browser'
    : 'Word repaginates per renderer — blocks follow the extracted structure';
  return (
    <section data-testid="doc-viewer" className="eagle-panel mb-4" aria-label={`Source document ${file.name}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline)] px-3 py-2">
        <span className="eagle-label">Source</span>
        <span className="max-w-[40ch] truncate text-xs text-ink" title={file.name}>{file.name}</span>
        <span className="eagle-chip eagle-mono">{count ? `${count} ${count === 1 ? unit.replace(/s$/, '') : unit}` : 'reading…'}</span>
        {count > 0 && <span className="text-[11px] text-muted">{note}</span>}
        {error && <span className="text-[11px] text-danger">page images unavailable — {error}. The extracted text below is complete.</span>}
        <span className="ml-auto" />
        <button className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[11px]" aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>{collapsed ? 'show pages' : 'hide pages'}</button>
      </div>
      {!collapsed && (
        <div className="relative">
          <div data-testid="doc-viewer-pages" className="space-y-4 overflow-auto p-4" style={{ height, overscrollBehavior: 'contain' }}>
            {!error && count === 0 && <div className="py-10 text-center text-xs text-muted">opening the document…</div>}
            {kind === 'pdf' && painter && Array.from({ length: Math.min(shown, count) }, (_, i) => i + 1).map((p) => <PdfPage key={p} painter={painter} page={p} />)}
            {kind !== 'pdf' && blocks.slice(0, shown).map((text, i) => (
              <div key={i} data-testid="doc-page" className={`${SHEET} whitespace-pre-wrap px-10 py-8 text-[13px] leading-relaxed text-neutral-900`}>
                <span className="eagle-mono mb-2 block text-[10px] text-neutral-500">block {i + 1}</span>
                {text}
              </div>
            ))}
            {remaining > 0 && (
              <div className="pt-1 text-center">
                <button className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs" onClick={() => setShown((s) => s + PAGE_STEP)}>Show {Math.min(PAGE_STEP, remaining)} more{remaining > PAGE_STEP ? ` (${remaining} left)` : ''}</button>
              </div>
            )}
          </div>
          <SplitHandle
            orientation="horizontal" value={height} min={220} max={1400} step={24}
            onChange={onHeightChange} onCommit={onHeightChange} label="Resize the source pane"
            className="inset-x-0 -bottom-1"
          />
          <button className="eagle-chip absolute bottom-2 right-3 bg-[var(--chip)] text-[10px] text-muted hover:text-ink" onClick={onHeightReset} title="Back to the default pane height">auto height</button>
        </div>
      )}
    </section>
  );
}
