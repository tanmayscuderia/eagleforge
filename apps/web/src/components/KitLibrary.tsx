/**
 * Kit Library — the HUMAN counterpart of list_capabilities. The EagleKit
 * universe (845 browser tools) was previously invisible to the user: only the
 * model could browse it. This panel makes the library a first-class surface:
 * search + category chips + honest badges (headless runs now; embed needs the
 * deployed app export — the availability dot says which), and every row adds
 * a `kittool` card through the ONE kernel dispatcher (component.add — the
 * same road the agent uses; no side door).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { loadCatalog, type CatalogEntry } from '../lib/catalog';
import { kitAppAvailable } from '../lib/jellykit/kitEmbed';

const GLYPH: Record<string, string> = {
  data: '◆', business: '◆', calc: '◆',
  documents: '▤', text: '▤', pdf: '▤', files: '▤',
  images: '◻', image: '◻',
  media: '▶', social: '▶',
  code: '⌗', security: '⌗',
  viz: '◍', design: '◍',
};

type Row = CatalogEntry & { headless: boolean };

export const KitLibrary: React.FC<{
  onClose: () => void;
  onAddTool: (toolId: string, title: string) => void;
}> = ({ onClose, onAddTool }) => {
  const [entries, setEntries] = useState<Row[]>([]);
  const [headlessCount, setHeadlessCount] = useState(0);
  const [appReady, setAppReady] = useState<boolean | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    void (async () => {
      const catalog = await loadCatalog();
      // headless = the tool's host module speaks a headless contract — keyed
      // by DIRECTORY slug (the catalog category can differ; execution always
      // resolves through the directory host, same as the JIT loader).
      const headlessSlugs = new Set<string>();
      try {
        const idx = (await (await fetch(`${import.meta.env.BASE_URL}jellykit/hosts/index.json`)).json()) as Record<string, { tools?: Record<string, unknown> }>;
        for (const entry of Object.values(idx)) for (const slug of Object.keys(entry.tools ?? {})) headlessSlugs.add(slug);
      } catch { /* no index → everything is embed-only, honestly */ }
      setHeadlessCount(catalog.filter((e) => headlessSlugs.has(e.id.split('.').pop() ?? '')).length);
      setEntries(catalog.map((e) => ({ ...e, headless: headlessSlugs.has(e.id.split('.').pop() ?? '') })));
      setAppReady(await kitAppAvailable());
    })();
  }, []);

  const categories = useMemo(() => ['all', ...Array.from(new Set(entries.map((e) => e.category))).sort()], [entries]);

  const rows = useMemo(() => {
    const q = query.toLowerCase().trim();
    const words = q.match(/[a-z0-9]{2,}/g) ?? [];
    return entries
      .filter((e) => category === 'all' || e.category === category)
      .map((e) => {
        if (!words.length) return { e, score: 0 };
        const hay = `${e.title} ${e.description} ${e.keywords.join(' ')} ${e.category} ${e.id}`.toLowerCase();
        return { e, score: words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) };
      })
      .filter((x) => words.length === 0 || x.score > 0)
      .sort((a, b) => b.score - a.score || a.e.title.localeCompare(b.e.title))
      .slice(0, 60)
      .map((x) => x.e);
  }, [entries, query, category]);

  return (
    <div id="kit-library" data-testid="kit-library" className="absolute right-4 top-16 z-50 eagle-panel flex max-h-[80vh] w-[26rem] flex-col overflow-hidden p-4">
      <div className="flex items-center justify-between">
        <div className="eagle-label">Kit Library — 845 EagleKit tools</div>
        <button className="eagle-collapse" onClick={onClose} title="Close">✕</button>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[10px] text-muted">
        <span className="eagle-chip bg-emerald-500/10 !text-emerald-600">headless · {headlessCount} run now</span>
        <span className="eagle-chip bg-sky-500/10 !text-sky-600">embed · {Math.max(entries.length - headlessCount, 0)}</span>
        <span className={`inline-block h-2 w-2 rounded-full ${appReady ? 'bg-emerald-500' : 'bg-amber-500'}`} title={appReady ? 'EagleKit app export deployed — embed tools run' : 'EagleKit app export missing — embed tools fail honestly (E_KIT_ABSENT)'} />
        embed app {appReady ? 'ready' : 'absent'}
      </div>
      {/* KITLIB-JOIN */}
      <input
        data-testid="kit-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="search the library — e.g. watermark, qr, cagr…"
        className="eagle-input mt-2 w-full !py-1.5 text-xs"
      />

      <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`eagle-chip whitespace-nowrap !text-[10px] ${category === c ? 'bg-[var(--accent-soft)] !text-[var(--accent)]' : 'bg-[var(--chip)] text-muted hover:text-ink-2'}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-2 flex-1 space-y-1 overflow-y-auto pr-1">
        {rows.map((e) => (
          <div key={e.id} data-testid="kit-row" className="eagle-panel flex items-start gap-2 p-2">
            <span className="eagle-mono mt-0.5 text-sm text-muted" aria-hidden>{GLYPH[e.category] ?? '◇'}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-medium text-ink">{e.title}</span>
                {e.headless ? (
                  <span className="eagle-chip bg-emerald-500/10 !text-emerald-600 !px-1.5 !py-0 !text-[9px]">runs now</span>
                ) : (
                  <span className="eagle-chip bg-sky-500/10 !text-sky-600 !px-1.5 !py-0 !text-[9px]">{appReady ? 'embed' : 'embed · no app'}</span>
                )}
              </div>
              <div className="truncate text-[10px] text-muted" title={e.description}>{e.description}</div>
            </div>
            <button
              data-testid="kit-add"
              title={`Add “${e.title}” (${e.id}) as a kit card — runs through the kernel dispatcher`}
              className="eagle-btn eagle-btn-ghost !px-2 !py-0.5 !text-[10px]"
              onClick={() => onAddTool(e.id, e.title)}
            >
              + card
            </button>
          </div>
        ))}
        {rows.length === 0 ? <div className="py-6 text-center text-[11px] text-muted">no tools match — try a shorter query</div> : null}
        {entries.length > rows.length ? <div className="pt-1 text-center text-[10px] text-muted">showing {rows.length} of {entries.length} — refine the search</div> : null}
      </div>
    </div>
  );
};
