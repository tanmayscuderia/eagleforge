/**
 * EagleForge — workspace renderer.
 *
 * Renders eagle.workspace.v1 specs. Components bind to DAG outputs and user
 * inputs; interactions recompute locally (no model call). Provisional vs
 * verified states are explicit — never confuse mock with success.
 */
import React from 'react';
import type { ExecutionResult, WorkspaceComponent, WorkspaceSpec } from '@eagle/contracts';
import { IconCheck, IconWarn, IconExport } from '../ui/icons';

export interface RenderContext {
  inputs: Record<string, unknown>;
  nodeOutputs: Map<string, unknown>;
  nodeStatuses: Record<string, string>;
  badge: { label: string; tone: string; exportAllowed: boolean };
  receipt: { verified: boolean; nodes: ExecutionResult[] } | null;
  onInput: (key: string, value: unknown) => void;
  onSearch: (query: string) => void;
  onExport: () => void;
}

function resolveBinding(ctx: RenderContext, b?: { source: 'node' | 'input' | 'literal'; ref?: string; value?: unknown }): unknown {
  if (!b) return undefined;
  if (b.source === 'literal') return b.value;
  if (b.source === 'input') return ctx.inputs[b.ref ?? ''];
  const parts = (b.ref ?? '').replace(/^node\./, '').split('.');
  let cursor: unknown = ctx.nodeOutputs.get(parts[0]);
  for (const seg of parts.slice(1)) {
    if (seg === 'output') continue;
    if (cursor && typeof cursor === 'object') cursor = (cursor as Record<string, unknown>)[seg];
    else return undefined;
  }
  return cursor;
}

function formatValue(v: unknown, format?: string): string {
  if (typeof v !== 'number') return v === undefined ? '—' : String(v);
  switch (format) {
    case 'currency-inr': return '₹' + v.toLocaleString('en-IN');
    case 'percent': return v.toFixed(2) + '%';
    default: return v.toLocaleString();
  }
}

function useTickUp(target: number, duration = 600): number {
  const [display, setDisplay] = React.useState(target);
  const prev = React.useRef(target);
  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(target); prev.current = target; return; }
    const from = prev.current, to = target;
    if (from === to) { setDisplay(to); return; }
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(step);
      else { prev.current = to; setDisplay(to); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return display;
}

const MetricCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.value);
  const value = typeof raw === 'number' ? useTickUp(raw) : raw;
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Metric')}</div>
      <div className="eagle-mono mt-1 text-2xl font-semibold text-slate-900">{formatValue(value, comp.props.format as string)}</div>
    </div>
  );
};

const SliderInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = Number(resolveBinding(ctx, comp.bindings?.value) ?? comp.props.min ?? 0);
  return (
    <div className="eagle-panel p-4">
      <div className="flex justify-between">
        <span className="eagle-label">{String(comp.props.label ?? 'Input')}</span>
        <span className="eagle-mono text-sm font-semibold text-slate-900">{value}{String(comp.props.suffix ?? '')}</span>
      </div>
      <input
        type="range"
        className="eagle-range mt-2 w-full"
        min={Number(comp.props.min ?? 0)}
        max={Number(comp.props.max ?? 100)}
        value={value}
        onChange={(e) => ctx.onInput(comp.bindings?.value.ref ?? comp.id, Number(e.target.value))}
      />
    </div>
  );
};

const BarChart: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const labelKey = String(comp.props.labelKey ?? 'label');
  const valueKey = String(comp.props.valueKey ?? 'value');
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Chart')}</div>
      <div className="mt-3 space-y-2">
        {data.slice(0, 10).map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-28 truncate text-xs text-slate-600">{String(d[labelKey])}</div>
            <div className="h-3 flex-1 rounded bg-white/5">
              <div className="h-3 rounded bg-gradient-to-r from-sky-500 to-sky-300" style={{ width: `${((Number(d[valueKey]) || 0) / max) * 100}%` }} />
            </div>
            <div className="eagle-mono w-16 text-right text-xs text-slate-700">{(Number(d[valueKey]) || 0).toLocaleString()}</div>
          </div>
        ))}
        {!data.length && <div className="text-xs text-slate-500">no data</div>}
      </div>
    </div>
  );
};

const DataTable: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const maxRows = Number(comp.props.maxRows ?? 10);
  const cols = data[0] ? Object.keys(data[0]) : [];
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Table')}</div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="eagle-label">{cols.map((c) => <th key={c} className="border-b border-white/10 px-2 py-1">{c}</th>)}</tr></thead>
          <tbody>
            {data.slice(0, maxRows).map((row, i) => (
              <tr key={i} className="text-slate-700">
                {cols.map((c) => <td key={c} className="eagle-mono border-b border-white/5 px-2 py-1">{row[c] === null || row[c] === undefined ? '—' : String(row[c])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const RuleCheck: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const a = Number(resolveBinding(ctx, comp.bindings?.a) ?? 0);
  const b = Number(resolveBinding(ctx, comp.bindings?.b) ?? 0);
  const pass = a >= b;
  return (
    <div className={`eagle-panel p-4 ${pass ? 'border-emerald-500/30' : 'border-amber-500/30'}`}>
      <div className="text-xs uppercase tracking-wider text-slate-400">{String(comp.props.label ?? 'Rule')}</div>
      <div className={`mt-1 font-semibold ${pass ? 'text-emerald-400' : 'text-amber-400'}`}>
        {pass ? '✓ SATISFIED' : '⚠ BELOW TARGET'} <span className="text-xs text-slate-400">({a.toFixed(2)}% vs {b.toFixed(2)}%)</span>
      </div>
    </div>
  );
};

const ExportButton: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const scenario = {
    generatedBy: 'EagleForge',
    verified: ctx.receipt?.verified ?? false,
    businessVerification: ctx.badge.label,
    inputs: ctx.inputs,
    at: new Date().toISOString(),
  };
  return (
    <div className="eagle-panel flex items-center justify-between p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Export')}</div>
      <button
        disabled={!ctx.badge.exportAllowed}
        title={ctx.badge.exportAllowed ? '' : 'Business constraint failed — fix the scenario or export will be labeled NOT VERIFIED'}
        className="eagle-btn eagle-btn-primary disabled:opacity-40"
        onClick={() => {
          const blob = new Blob([JSON.stringify(scenario, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `eagle-scenario-${Date.now()}.json`;
          a.click();
        }}
      >
        <IconExport size={14} /> Export
      </button>
    </div>
  );
};

const TextBlock: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp }) => (
  <div className="eagle-panel p-4 text-sm leading-relaxed text-slate-600">{String(comp.props.text ?? '')}</div>
);

const StatusBadge: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = resolveBinding(ctx, comp.bindings?.value) ?? comp.props.value;
  return (
    <div className="eagle-panel flex items-center justify-between p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Status')}</div>
      <span className="eagle-mono rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-300">{String(value ?? '—')}</span>
    </div>
  );
};

const DagView: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const entries = Object.entries(ctx.nodeStatuses);
  const color = (s: string) => (s === 'succeeded' ? 'text-emerald-400' : s === 'failed' ? 'text-red-400' : s === 'running' ? 'text-sky-300' : 'text-slate-500');
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Execution graph')}</div>
      <div className="mt-2 space-y-1 eagle-mono text-[11px]">
        {entries.length === 0 ? <div className="text-slate-500">no nodes executed</div> : entries.map(([id, st]) => (
          <div key={id} className="flex gap-2"><span className={color(st)}>■</span><span className="text-slate-600">{id}</span><span className="text-slate-500">{st}</span></div>
        ))}
      </div>
    </div>
  );
};

const LineChart: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const labelKey = String(comp.props.labelKey ?? 'label');
  const valueKey = String(comp.props.valueKey ?? 'value');
  const vals = data.map((d) => Number(d[valueKey]) || 0);
  const max = Math.max(1, ...vals), min = Math.min(0, ...vals);
  const pts = vals.map((v, i) => `${(i / Math.max(1, vals.length - 1)) * 100},${40 - ((v - min) / (max - min || 1)) * 36}`).join(' ');
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Trend')}</div>
      <svg viewBox="0 0 100 44" className="mt-2 h-24 w-full" preserveAspectRatio="none">
        <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
};

const PieChart: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const labelKey = String(comp.props.labelKey ?? 'label');
  const valueKey = String(comp.props.valueKey ?? 'value');
  const total = data.reduce((a, d) => a + (Number(d[valueKey]) || 0), 0) || 1;
  const colors = ['#38bdf8', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#fb923c'];
  let acc = 0;
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Share')}</div>
      <div className="mt-2 flex items-center gap-4">
        <svg viewBox="0 0 42 42" className="h-28 w-28 -rotate-90">
          {data.slice(0, 6).map((d, i) => {
            const frac = (Number(d[valueKey]) || 0) / total;
            const dash = frac * 100;
            const el = <circle key={i} cx="21" cy="21" r="15.9" fill="none" stroke={colors[i % colors.length]} strokeWidth="6" strokeDasharray={`${dash} ${100 - dash}`} strokeDashoffset={-acc} />;
            acc += dash;
            return el;
          })}
        </svg>
        <div className="space-y-1">
          {data.slice(0, 6).map((d, i) => (
            <div key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ background: colors[i % colors.length] }} />
              {String(d[labelKey])} <span className="eagle-mono text-slate-500">{Math.round(((Number(d[valueKey]) || 0) / total) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const SelectInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const options = (comp.props.options as string[]) ?? [];
  const value = String(resolveBinding(ctx, comp.bindings?.value) ?? options[0] ?? '');
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Select')}</div>
      <select className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm text-slate-700 outline-none"
        value={value} onChange={(e) => ctx.onInput(comp.bindings?.value.ref ?? comp.id, e.target.value)}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
};

const CardBox: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const body = resolveBinding(ctx, comp.bindings?.body) ?? comp.props.body ?? '';
  return (
    <div className="eagle-panel p-4">
      {comp.props.title ? <div className="text-sm font-semibold text-slate-100">{String(comp.props.title)}</div> : null}
      <div className="mt-1 text-sm text-slate-600">{String(body)}</div>
      {comp.props.tag ? <div className="mt-2"><span className="eagle-chip bg-sky-500/10 text-sky-300">{String(comp.props.tag)}</span></div> : null}
    </div>
  );
};

const ListView: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const titleKey = String(comp.props.titleKey ?? 'title');
  const bodyKey = String(comp.props.bodyKey ?? 'body');
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'List')}</div>
      <div className="mt-2 space-y-2">
        {data.slice(0, 12).map((row, i) => (
          <div key={i} className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
            <div className="text-sm font-medium text-slate-700">{String(row[titleKey] ?? '—')}</div>
            <div className="mt-0.5 text-xs text-slate-400">{String(row[bodyKey] ?? '')}</div>
          </div>
        ))}
        {!data.length && <div className="text-xs text-slate-500">no items</div>}
      </div>
    </div>
  );
};

const SearchInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const [q, setQ] = React.useState('');
  return (
    <div className="eagle-panel flex items-center gap-2 p-3">
      <input className="flex-1 bg-transparent text-sm text-slate-700 outline-none" placeholder={String(comp.props.placeholder ?? 'Search documents…')}
        value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) ctx.onSearch(q.trim()); }} />
      <button className="eagle-btn eagle-btn-primary" onClick={() => q.trim() && ctx.onSearch(q.trim())}>Search</button>
    </div>
  );
};

const Evidence: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Evidence')}</div>
      <div className="mt-2 space-y-2">
        {data.slice(0, 8).map((r, i) => (
          <div key={i} className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-300">{String(r['source'] ?? r['title'] ?? `result ${i + 1}`)}</span>
              {r['score'] !== undefined && <span className="eagle-mono text-[11px] text-slate-500">score {Number(r['score']).toFixed(3)}</span>}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{String(r['snippet'] ?? r['text'] ?? '')}</p>
          </div>
        ))}
        {!data.length && <div className="text-xs text-slate-500">no results — index documents via the Eagle gateway first</div>}
      </div>
    </div>
  );
};

const Waveform: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const pks = (resolveBinding(ctx, comp.bindings?.value) as number[]) ?? [];
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Waveform')}</div>
      <div className="mt-2 flex h-16 items-center gap-[1px]">
        {pks.map((p, i) => (
          <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-sky-500/40 to-sky-300" style={{ height: `${Math.max(2, p * 100)}%` }} />
        ))}
        {!pks.length && <div className="text-xs text-slate-500">ingest an audio file to render the waveform</div>}
      </div>
    </div>
  );
};

const AudioPlayer: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const url = resolveBinding(ctx, comp.bindings?.value);
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Processed audio')}</div>
      {typeof url === 'string' && url
        ? <audio controls src={url} className="mt-2 w-full" />
        : <div className="mt-1 text-xs text-slate-500">run a transform to produce audio</div>}
    </div>
  );
};

const VideoInspector: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as { thumbnails?: string[]; durationSec?: number; width?: number; height?: number }) ?? {};
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Video inspection')}</div>
      {data.thumbnails?.length ? (
        <>
          <div className="mt-2 flex gap-1 overflow-x-auto">
            {data.thumbnails.map((t, i) => <img key={i} src={t} className="h-16 rounded border border-white/10" alt={`frame ${i + 1}`} />)}
          </div>
          <div className="eagle-mono mt-2 text-xs text-slate-400">{data.width}×{data.height} · {data.durationSec}s</div>
        </>
      ) : <div className="mt-1 text-xs text-slate-500">ingest a video file to inspect</div>}
    </div>
  );
};

const ImagePreview: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const src = resolveBinding(ctx, comp.bindings?.value);
  const caption = resolveBinding(ctx, comp.bindings?.caption);
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Preview')}</div>
      {typeof src === 'string' && src
        ? <img src={src} alt={String(caption ?? 'preview')} className="mt-2 max-h-64 rounded-lg border border-white/10" />
        : <div className="mt-2 text-xs text-slate-500">no image — run a transform or ingest a file</div>}
    </div>
  );
};

const REGISTRY: Record<string, React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }>> = {
  metric: MetricCard,
  slider: SliderInput,
  barchart: BarChart,
  table: DataTable,
  rulecheck: RuleCheck,
  export: ExportButton,
  text: TextBlock,
  badge: StatusBadge,
  dagview: DagView,
};

export const WorkspaceRenderer: React.FC<{ spec: WorkspaceSpec; ctx: RenderContext }> = ({ spec, ctx }) => (
  <div>
    <div className="mb-4 flex items-center gap-3">
      <h2 className="text-lg font-semibold">{spec.title}</h2>
      <span className={`eagle-chip ${ctx.badge.tone === 'ok' ? 'bg-emerald-500/10 text-emerald-600' : ctx.badge.tone === 'warn' ? 'bg-amber-500/10 text-amber-600' : ctx.badge.tone === 'danger' ? 'bg-red-500/10 text-red-600' : 'bg-white/50 text-slate-500'}`}>
        {ctx.badge.label}
      </span>
      <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">rev {spec.revision}</span>
    </div>
    <div className="grid grid-cols-12 gap-3">
      {spec.components.map((comp) => {
        const Cmp = REGISTRY[comp.type];
        const SPAN_CLASS: Record<number, string> = {
          1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3', 4: 'md:col-span-4',
          5: 'md:col-span-5', 6: 'md:col-span-6', 7: 'md:col-span-7', 8: 'md:col-span-8',
          9: 'md:col-span-9', 10: 'md:col-span-10', 11: 'md:col-span-11', 12: 'md:col-span-12',
        };
        return (
          <div key={comp.id} className={`col-span-12 ${SPAN_CLASS[Math.min(Math.max(comp.span, 1), 12)] ?? 'md:col-span-12'}`}>
            {Cmp ? <Cmp comp={comp} ctx={ctx} /> : <div className="eagle-panel p-4 text-xs text-slate-500">unknown component: {comp.type}</div>}
          </div>
        );
      })}
    </div>
  </div>
);
