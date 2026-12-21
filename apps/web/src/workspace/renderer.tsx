/**
 * EagleForge — workspace renderer.
 *
 * Renders eagle.workspace.v1 specs. Components bind to DAG outputs and user
 * inputs; interactions recompute locally (no model call). Provisional vs
 * verified states are explicit — never confuse mock with success.
 */
import React from 'react';
import type { ActionType, ExecutionResult, WorkspaceComponent, WorkspaceSelection, WorkspaceSpec } from '@eagle/contracts';
import { IconCheck, IconWarn, IconExport } from '../ui/icons';
import { SplitHandle } from '../ui/primitives';
import { runKitTool, resolveKitEmbed, kitPageUrl } from '../lib/jellykit/kitEmbed';
import { PSP_URL } from '../lib/psp';

export interface RenderContext {
  inputs: Record<string, unknown>;
  nodeOutputs: Map<string, unknown>;
  /** Outputs of the previous committed snapshot — powers delta chips. */
  prevNodeOutputs: Map<string, unknown>;
  nodeStatuses: Record<string, string>;
  badge: { label: string; tone: string; exportAllowed: boolean };
  receipt: { verified: boolean; nodes: ExecutionResult[] } | null;
  /** Trust-ring ratios (0..1, null = not applicable). */
  verification: { execution: number | null; business: number | null; validators: number | null; cache: number | null };
  onInput: (key: string, value: unknown) => void;
  onSearch: (query: string) => void;
  onExport: () => void;
  /** Cross-component selection (Phase 2) — table rows / chart bars publish here. */
  selection: WorkspaceSelection | null;
  onSelect: (componentId: string, key?: string, value?: unknown) => void;
  /** Card button → the ONE dispatcher (kernel-gated). */
  onCardAction: (actionType: ActionType, args: Record<string, unknown>) => void;
  /** kittool output file → the app's local ingestion road (routeDropped) — optional, absent in tests. */
  onUseFile?: (file: File) => void;
}

/** Delta between the previous and current value of the same binding. */
export function deltaInfo(prev: unknown, cur: unknown): { dir: 'up' | 'down'; amount: number } | null {
  if (typeof prev !== 'number' || typeof cur !== 'number' || prev === cur) return null;
  return { dir: cur > prev ? 'up' : 'down', amount: Math.abs(cur - prev) };
}

/** Validated custom chart color — hex (#rgb/#rrggbb) or simple CSS name; anything else → undefined (design tokens stay). */
export function chartColor(v: unknown): string | undefined {
  const s = String(v ?? '').trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) return s;
  if (/^[a-z]{3,20}$/i.test(s)) return s.toLowerCase();
  return undefined;
}

/** Validated palette override for multi-series charts (pie/heatmap). */
export function chartColors(v: unknown, fallback: string[]): string[] {
  const arr = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [];
  const mapped = arr.map(chartColor).filter((c): c is string => !!c);
  return mapped.length ? mapped : fallback;
}

/** Linked view (FLOW): rows narrowed to another card's published selection. */
function linkedRows(comp: WorkspaceComponent, ctx: RenderContext, data: Array<Record<string, unknown>>): { rows: Array<Record<string, unknown>>; filtered: boolean } {
  const link = comp.props.linkedTo as { componentId?: string; keyField?: string } | undefined;
  if (!link?.componentId || !ctx.selection || ctx.selection.componentId !== link.componentId || !ctx.selection.key || !data.length) return { rows: data, filtered: false };
  const keyField = String(link.keyField ?? Object.keys(data[0])[0] ?? '');
  const rows = data.filter((r) => String(r[keyField]) === ctx.selection!.key);
  return { rows: rows.length ? rows : data, filtered: rows.length > 0 };
}

/** Resolve the same binding path against a plain outputs record. */
function resolvePrev(prev: Map<string, unknown>, ref: string | undefined): unknown {
  if (!ref) return undefined;
  const parts = ref.replace(/^node\./, '').split('.');
  let cursor: unknown = prev.get(parts[0]);
  for (const seg of parts.slice(1)) {
    if (seg === 'output') continue;
    if (cursor && typeof cursor === 'object') cursor = (cursor as Record<string, unknown>)[seg];
    else return undefined;
  }
  return cursor;
}

/** R1 charter: function-colored tints per component type. */
const TINT_BY_TYPE: Record<string, string> = {
  metric: 'var(--tint-data)',
  barchart: 'var(--tint-data)',
  table: 'var(--tint-data)',
  rulecheck: 'var(--tint-verify)',
  export: 'var(--tint-money)',
  image: 'var(--tint-media)',
  audio: 'var(--tint-media)',
  video: 'var(--tint-media)',
  dagview: 'var(--tint-slate)',
  kittool: 'var(--tint-data)',
  text: 'var(--tint-slate)',
  slider: 'var(--tint-slate)',
  select: 'var(--tint-slate)',
  badge: 'var(--tint-slate)',
};

/** Shared bento card shell: prominence (hero/default/compact) + collapse. */
const Card: React.FC<{
  comp?: WorkspaceComponent;
  label: string;
  prominence?: string;
  tone?: 'default' | 'ok' | 'warn' | 'danger';
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ comp, label, prominence = 'default', tone = 'default', actions, children }) => {
  const [collapsed, setCollapsed] = React.useState(false);
  const hero = prominence === 'hero';
  const compact = prominence === 'compact';
  const toneCls = tone === 'ok' ? 'border-ok/40 bg-ok/5' : tone === 'warn' ? 'border-warn/40 bg-warn/5' : tone === 'danger' ? 'border-danger/40 bg-danger/5' : '';
  const cls = hero ? 'eagle-hero' : `eagle-panel eagle-tint ${toneCls}${compact ? ' eagle-compact' : ''}`;
  return (
    <div className={`${cls} @container min-w-0 overflow-hidden p-4 sm:p-5`} style={{ '--card-tint': TINT_BY_TYPE[comp?.type ?? 'text'] } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-2">
        <div className="eagle-label min-w-0 truncate">{label}</div>
        <div className="flex items-center gap-1">
          {actions}
          <button
            className="eagle-collapse"
            title={collapsed ? 'Expand card' : 'Collapse card'}
            onClick={() => setCollapsed((c) => !c)}
          >{collapsed ? '▸' : '▾'}</button>
        </div>
      </div>
      {!collapsed && <div className={compact ? 'mt-0.5' : 'mt-1'}>{children}</div>}
    </div>
  );
};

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

/** 0 → target sweep with delay — powers the trust-ring draw-in. */
function useSweep(target: number, duration = 900, delay = 0): number {
  const [display, setDisplay] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(target); return; }
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / duration));
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(target * eased);
      if (p < 1) raf = requestAnimationFrame(step);
      else setDisplay(target);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return display;
}

const MetricCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.value);
  const value = typeof raw === 'number' ? useTickUp(raw) : raw;
  const prev = resolvePrev(ctx.prevNodeOutputs, comp.bindings?.value?.ref);
  const d = deltaInfo(prev, typeof raw === 'number' ? raw : undefined);
  const hero = String(comp.props.prominence ?? '') === 'hero';
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Metric')} prominence={comp.props.prominence as string}>
      <div className="flex items-baseline justify-between gap-2">
        <div className={`eagle-num text-ink ${hero ? 'text-[clamp(2.5rem,13cqw,3.75rem)]' : 'text-[clamp(1.75rem,13cqw,2.5rem)]'}`}>{formatValue(value, comp.props.format as string)}</div>
        {d && (
          <span key={`${d.dir}${d.amount}`} className={`eagle-delta ${d.dir === 'up' ? 'eagle-delta-up' : 'eagle-delta-down'}`}>
            {d.dir === 'up' ? '↑' : '↓'} {formatValue(Math.round(d.amount * 100) / 100, comp.props.format as string)}
          </span>
        )}
      </div>
      {d && <div className="mt-1 text-[11px] text-muted">vs the previous committed snapshot</div>}
    </Card>
  );
};

const SliderInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = Number(resolveBinding(ctx, comp.bindings?.value) ?? comp.props.min ?? 0);
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Input')} prominence={comp.props.prominence as string}>
      <div className="flex justify-between">
        <span className="eagle-label">Value</span>
        <span className="eagle-mono text-sm font-semibold text-ink">{value}{String(comp.props.suffix ?? '')}</span>
      </div>
      <input
        type="range"
        className="eagle-range mt-2 w-full"
        min={Number(comp.props.min ?? 0)}
        max={Number(comp.props.max ?? 100)}
        value={value}
        onChange={(e) => ctx.onInput(comp.bindings?.value.ref ?? comp.id, Number(e.target.value))}
      />
    </Card>
  );
};

const BarChart: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const labelKey = String(comp.props.labelKey ?? 'label');
  const valueKey = String(comp.props.valueKey ?? 'value');
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  const link = comp.props.linkedTo as { componentId?: string } | undefined;
  const linkedActive = !!link?.componentId && ctx.selection?.componentId === link.componentId && !!ctx.selection?.key;
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Chart') + (linkedActive ? ' · linked' : '')} prominence={comp.props.prominence as string}>
      <div className="mt-3 space-y-2">
        {data.slice(0, 10).map((d, i) => {
          const label = String(d[labelKey]);
          const selected = (ctx.selection?.componentId === comp.id && ctx.selection?.key === label) || (linkedActive && label === ctx.selection?.key);
          return (
            <div
              key={i}
              data-selected={selected || undefined}
              onClick={() => ctx.onSelect(comp.id, label, d)}
              title={`Select ${label}`}
              className={`flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 transition-colors ${selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--row-bg)]'}`}
            >
              <div className="w-28 truncate text-xs text-ink-2">{label}</div>
              <div className="h-3 flex-1 rounded bg-[var(--row-bg)]">
                <div className={`eagle-bar h-3 rounded ${selected ? 'bg-[var(--accent)]' : ''}`} style={{ width: `${((Number(d[valueKey]) || 0) / max) * 100}%`, animationDelay: `${i * 60}ms`, ...(selected ? {} : chartColor(comp.props.color) ? { background: chartColor(comp.props.color) } : { background: 'var(--chart-primary)' }) }} />
              </div>
              <div className="eagle-mono w-16 text-right text-xs text-ink-2">{(Number(d[valueKey]) || 0).toLocaleString()}</div>
            </div>
          );
        })}
        {!data.length && <div className="text-xs text-muted">no data</div>}
      </div>
    </Card>
  );
};

const DataTable: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const maxRows = Number(comp.props.maxRows ?? 10);
  const cols = data[0] ? Object.keys(data[0]) : [];
  const keyCol = cols[0];
  const { rows: viewRows, filtered } = linkedRows(comp, ctx, data);
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Table') + (filtered ? ' · linked to selection' : '')} prominence={comp.props.prominence as string}>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="eagle-label">{cols.map((c) => <th key={c} className="border-b border-[var(--hairline)] px-2 py-1">{c}</th>)}</tr></thead>
          <tbody>
            {viewRows.slice(0, maxRows).map((row, i) => {
              const rowKey = String(row[keyCol] ?? i);
              const selected = ctx.selection?.componentId === comp.id && ctx.selection?.key === rowKey;
              return (
                <tr
                  key={i}
                  data-selected={selected || undefined}
                  onClick={() => ctx.onSelect(comp.id, rowKey, row)}
                  title={`Select ${rowKey}`}
                  className={`cursor-pointer text-ink-2 transition-colors ${selected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--row-bg)]'}`}
                >
                  {cols.map((c) => {
                    const v = row[c] === null || row[c] === undefined ? '—' : String(row[c]);
                    return (
                      <td key={c} className="eagle-mono border-b border-[var(--hairline)] px-2 py-1">
                        <span className="block max-w-[30ch] truncate" title={v}>{v}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const RuleCheck: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const a = Number(resolveBinding(ctx, comp.bindings?.a) ?? 0);
  const b = Number(resolveBinding(ctx, comp.bindings?.b) ?? 0);
  const pass = a >= b;
  return (
    <Card
      comp={comp}
      label={String(comp.props.label ?? 'Rule')}
      prominence={comp.props.prominence as string}
      tone={pass ? 'ok' : 'danger'}
      actions={<span className={`eagle-mono text-[11px] font-semibold ${pass ? 'text-ok' : 'text-danger'}`}>{pass ? '✓ PASS' : '⚠ FAIL'}</span>}
    >
      <div className={`eagle-mono text-sm font-semibold ${pass ? 'text-ok' : 'text-danger'}`}>
        {a.toFixed(2)}% <span className="text-muted">vs target {b.toFixed(2)}%</span>
      </div>
    </Card>
  );
};

const ExportButton: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const scenario = {
    generatedBy: 'EagleForge',
    verified: ctx.receipt?.verified ?? false,
    businessVerification: ctx.badge.label,
    inputs: ctx.inputs,
    // artifact v2 (DATA-01/DOC-02): committed outputs ride along, verifiable
    outputs: Object.fromEntries(ctx.nodeOutputs ?? new Map<string, unknown>()),
    at: new Date().toISOString(),
  };
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Export')} prominence={comp.props.prominence as string}
      actions={<button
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
      </button>}>
      <div className="text-xs text-muted">Gated by the verification badge — exports are labeled when constraints fail.</div>
    </Card>
  );
};

const TextBlock: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp }) => (
  <Card comp={comp} label={String(comp.props.label ?? '')} prominence={comp.props.prominence as string}>
    <div className="text-sm leading-relaxed text-ink-2">{String(comp.props.text ?? '')}</div>
  </Card>
);

const StatusBadge: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const bound = !!comp.bindings?.value;
  const value = resolveBinding(ctx, comp.bindings?.value) ?? comp.props.value;
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Status')} prominence={comp.props.prominence as string}
      actions={<span className="eagle-chip bg-accent/10 text-accent">{String(value ?? '—')}</span>}>
      {/* honest provenance: a bound badge reads the committed snapshot — never a placeholder line */}
      {bound ? <div className="text-xs text-muted">from the committed snapshot</div> : null}
    </Card>
  );
};

const DagView: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const entries = Object.entries(ctx.nodeStatuses);
  const color = (s: string) => (s === 'succeeded' ? 'text-ok' : s === 'failed' ? 'text-danger' : s === 'running' ? 'text-accent' : 'text-muted');
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Execution graph')}</div>
      <div className="mt-2 space-y-1 eagle-mono text-[11px]">
        {entries.length === 0 ? <div className="text-muted">no nodes executed</div> : entries.map(([id, st]) => (
          <div key={id} className="flex gap-2"><span className={color(st)}>■</span><span className="text-ink-2">{id}</span><span className="text-muted">{st}</span></div>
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
        <polyline points={pts} fill="none" stroke={chartColor(comp.props.color) ?? 'var(--accent)'} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
};

const PieChart: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const labelKey = String(comp.props.labelKey ?? 'label');
  const valueKey = String(comp.props.valueKey ?? 'value');
  const total = data.reduce((a, d) => a + (Number(d[valueKey]) || 0), 0) || 1;
  const colors = chartColors(comp.props.colors, ['var(--accent)', 'var(--ok)', 'var(--warn)', 'var(--danger)', 'var(--chart-secondary)', 'var(--coral)']);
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
            <div key={i} className="flex items-center gap-1.5 text-xs text-ink-2">
              <span className="h-2 w-2 rounded-full" style={{ background: colors[i % colors.length] }} />
              {String(d[labelKey])} <span className="eagle-mono text-muted">{Math.round(((Number(d[valueKey]) || 0) / total) * 100)}%</span>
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
      <select className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm text-ink-2 outline-none"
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
      {comp.props.title ? <div className="text-sm font-semibold text-ink">{String(comp.props.title)}</div> : null}
      <div className="mt-1 text-sm text-ink-2">{String(body)}</div>
      {comp.props.tag ? <div className="mt-2"><span className="eagle-chip bg-accent/10 text-accent">{String(comp.props.tag)}</span></div> : null}
    </div>
  );
};

const ListView: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const data = (resolveBinding(ctx, comp.bindings?.value) as Array<Record<string, unknown>>) ?? [];
  const titleKey = String(comp.props.titleKey ?? 'title');
  const bodyKey = String(comp.props.bodyKey ?? 'body');
  const { rows: viewRows, filtered } = linkedRows(comp, ctx, data);
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'List') + (filtered ? ' · linked to selection' : '')}</div>
      <div className="mt-2 space-y-2">
        {viewRows.slice(0, 12).map((row, i) => (
          <div key={i} className="rounded-lg border border-[var(--hairline)] bg-[var(--chip)] p-2.5">
            <div className="text-sm font-medium text-ink-2">{String(row[titleKey] ?? '—')}</div>
            <div className="mt-0.5 text-xs text-muted">{String(row[bodyKey] ?? '')}</div>
          </div>
        ))}
        {!data.length && <div className="text-xs text-muted">no items</div>}
      </div>
    </div>
  );
};

const SearchInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const [q, setQ] = React.useState('');
  return (
    <div className="eagle-panel flex items-center gap-2 p-3">
      <input className="flex-1 bg-transparent text-sm text-ink-2 outline-none" placeholder={String(comp.props.placeholder ?? 'Search documents…')}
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
          <div key={i} className="rounded-lg border border-[var(--hairline)] bg-[var(--chip)] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-accent">{String(r['source'] ?? r['title'] ?? `result ${i + 1}`)}</span>
              {r['score'] !== undefined && <span className="eagle-mono text-[11px] text-muted">score {Number(r['score']).toFixed(3)}</span>}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">{String(r['snippet'] ?? r['text'] ?? '')}</p>
          </div>
        ))}
        {!data.length && <div className="text-xs text-muted">no results — index documents via the Eagle gateway first</div>}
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
        {!pks.length && <div className="text-xs text-muted">ingest an audio file to render the waveform</div>}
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
        : <div className="mt-1 text-xs text-muted">run a transform to produce audio</div>}
    </div>
  );
};

const SpectrogramCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const src = resolveBinding(ctx, comp.bindings?.value);
  const url = typeof src === 'string'
    ? src
    : src && typeof src === 'object' && typeof (src as { dataUrl?: unknown }).dataUrl === 'string'
      ? (src as { dataUrl: string }).dataUrl
      : null;
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Spectrogram')}</div>
      {url
        ? <img src={url} alt="spectrogram heatmap" className="mt-2 w-full rounded-lg" style={{ imageRendering: 'auto' }} />
        : <div className="mt-1 text-xs text-muted">run the spectrogram analysis to render (local FFT)</div>}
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
            {data.thumbnails.map((t, i) => <img key={i} src={t} className="h-16 rounded border border-[var(--hairline)]" alt={`frame ${i + 1}`} />)}
          </div>
          <div className="eagle-mono mt-2 text-xs text-muted">{data.width}×{data.height} · {data.durationSec}s</div>
        </>
      ) : <div className="mt-1 text-xs text-muted">ingest a video file to inspect</div>}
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
        ? <img src={src} alt={String(caption ?? 'preview')} className="mt-2 max-h-64 rounded-lg border border-[var(--hairline)]" />
        : <div className="mt-2 text-xs text-muted">no image — run a transform or ingest a file</div>}
    </div>
  );
};

const TrustGauge: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const v = ctx.verification;
  // Fixed call order → hooks are stable across renders.
  const ring = (label: string, frac: number | null, color: string, idx: number) => {
    const r = 15.9;
    const c = 2 * Math.PI * r;
    const target = frac === null ? 0 : Math.max(0, Math.min(1, frac));
    const sweep = useSweep(target, 900, idx * 140);
    return (
      <div key={label} className="flex flex-col items-center gap-1">
        <svg viewBox="0 0 42 42" className="h-14 w-14 -rotate-90">
          <circle cx="21" cy="21" r={r} fill="none" stroke="var(--hairline)" strokeWidth="4" />
          {frac !== null && (
            <circle cx="21" cy="21" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${sweep * c} ${c}`} />
          )}
        </svg>
        <div className="text-center">
          <div className="eagle-mono text-xs font-semibold text-ink">{frac === null ? '—' : Math.round(sweep * 100) + '%'}</div>
          <div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>
        </div>
      </div>
    );
  };
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Trust — verified execution, business rules, validators, cache')} prominence={comp.props.prominence as string}>
      <div className="mt-1 flex items-start justify-around">
        {ring('Execution', v.execution, 'var(--ok)', 0)}
        {ring('Business', v.business, 'var(--accent)', 1)}
        {ring('Validators', v.validators, 'var(--chart-secondary)', 2)}
        {ring('Cache', v.cache, 'var(--warn)', 3)}
      </div>
    </Card>
  );
};


/* ── Widget vocabulary v2 — the bento design set ───────────────────── */

/** stattile — editorial big number + delta + inline sparkline from history */
const StatTile: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.value);
  const value = typeof raw === 'number' ? useTickUp(raw) : raw;
  const prev = resolvePrev(ctx.prevNodeOutputs, comp.bindings?.value?.ref);
  const d = deltaInfo(prev, typeof raw === 'number' ? raw : undefined);
  const history = (comp.props.history as number[] | undefined) ?? [];
  const min = history.length ? Math.min(...history, typeof raw === 'number' ? raw : Infinity) : 0;
  const max = history.length ? Math.max(...history, typeof raw === 'number' ? raw : -Infinity) : 1;
  const pts = [...history, typeof raw === 'number' ? raw : undefined].filter((v): v is number => typeof v === 'number').slice(-16);
  const path = pts.map((v, i) => `${(i / Math.max(pts.length - 1, 1)) * 100},${34 - ((v - min) / Math.max(max - min, 1e-9)) * 30}`).join(' ');
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Metric')} prominence={comp.props.prominence as string}>
      <div className="eagle-num min-w-0 text-ink text-[clamp(2rem,16cqw,3.5rem)] leading-[1.04]">{formatValue(value, comp.props.format as string)}</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        {d && (
          <span key={`${d.dir}${d.amount}`} className={`eagle-delta ${d.dir === 'up' ? 'eagle-delta-up' : 'eagle-delta-down'}`}>
            {d.dir === 'up' ? '↑' : '↓'} {formatValue(Math.round(d.amount * 100) / 100, comp.props.format as string)}
          </span>
        )}
        {pts.length > 1 && (
          <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-9 w-28 flex-shrink-0" aria-hidden>
            <polyline points={path} fill="none" stroke='var(--accent)' strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
          </svg>
        )}
      </div>
    </Card>
  );
};

/** heatmap — GitHub-style dot intensity grid over {label, value} buckets */
const Heatmap: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.data);
  const data = (Array.isArray(raw) ? raw : (comp.props.data as Array<{ label: string; value: number }> | undefined)) ?? [];
  const max = Math.max(...data.map((d) => Number(d.value) || 0), 1);
  const base = chartColor(comp.props.color) ?? 'var(--accent)';
  const shade = (v: number) => `color-mix(in srgb, ${base} ${Math.round((Number(v) / max) * 88 + 8)}%, transparent)`;
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Activity')} prominence={comp.props.prominence as string}>
      <div className="flex flex-wrap gap-1.5">
        {data.slice(0, 60).map((d, i) => (
          <div key={i} className="group relative h-7 w-7 rounded-lg" style={{ background: shade(d.value) }} title={`${d.label}: ${d.value}`}>
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--navy)] px-1.5 py-0.5 text-[10px] text-white group-hover:block">{d.label}: {d.value}</span>
          </div>
        ))}
        {!data.length && <div className="text-xs text-muted">no activity yet</div>}
      </div>
    </Card>
  );
};

/** timeline — labeled blocks on a rail (sessions, runs, phases) */
const Timeline: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.items);
  const items = (Array.isArray(raw) ? raw : (comp.props.items as Array<{ label: string; at: string; detail?: string }> | undefined)) ?? [];
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Timeline')} prominence={comp.props.prominence as string}>
      <div className="relative space-y-2 pl-4">
        <div className="absolute bottom-2 left-[5px] top-2 w-[2px] rounded bg-[var(--row-bg)]" aria-hidden />
        {items.slice(0, 8).map((it, i) => (
          <div key={i} className="eagle-row relative">
            <span className="absolute -left-4 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full" style={{ background: i === 0 ? 'var(--accent)' : 'var(--muted)', opacity: i === 0 ? 1 : 0.5 }} aria-hidden />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-ink">{it.label}</div>
              {it.detail && <div className="truncate text-[11px] text-muted">{it.detail}</div>}
            </div>
            <span className="eagle-row-value eagle-mono">{it.at}</span>
          </div>
        ))}
        {!items.length && <div className="text-xs text-muted">nothing yet — build something</div>}
      </div>
    </Card>
  );
};

/** progress — target bar with % + streak dots */
const ProgressCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = Number(resolveBinding(ctx, comp.bindings?.value) ?? comp.props.value ?? 0);
  const target = Number(comp.props.target ?? 100);
  const pct = Math.max(0, Math.min(100, target > 0 ? (value / target) * 100 : 0));
  const ok = pct >= 100;
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Progress')} prominence={comp.props.prominence as string}>
      <div className="flex items-baseline justify-between">
        <div className={`eagle-num text-2xl ${ok ? 'text-ok' : 'text-ink'}`}>{Math.round(pct)}%</div>
        <div className="text-xs text-muted eagle-mono">{formatValue(value, comp.props.format as string)} / {formatValue(target, comp.props.format as string)}</div>
      </div>
      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--row-bg)]">
        <div className={`eagle-bar h-full rounded-full ${ok ? 'bg-ok' : 'bg-[var(--accent)]'}`} style={{ width: `${pct}%` }} />
      </div>
    </Card>
  );
};

/** quote — the AI takeaway, set in the display serif */
const QuoteCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const text = String(resolveBinding(ctx, comp.bindings?.text) ?? comp.props.text ?? '');
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Takeaway')} prominence={comp.props.prominence as string}>
      <div className="font-display text-lg leading-snug text-ink" style={{ fontVariationSettings: "'SOFT' 70" }}>“{text}”</div>
      {comp.props.attribution ? <div className="mt-2 eagle-label">{String(comp.props.attribution)}</div> : null}
    </Card>
  );
};

/** medialist — real thumbnails from ingested media/files */
const MediaList: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const raw = resolveBinding(ctx, comp.bindings?.items);
  const items = (Array.isArray(raw) ? raw : (comp.props.items as Array<{ label: string; src?: string; detail?: string }> | undefined)) ?? [];
  return (
    <Card comp={comp} label={String(comp.props.label ?? 'Media')} prominence={comp.props.prominence as string}>
      <div className="grid grid-cols-3 gap-2">
        {items.slice(0, 6).map((it, i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-[var(--row-bg)]" title={it.label}>
            {it.src ? <img src={it.src} alt={it.label} className="h-16 w-full object-cover" /> : (
              <div className="flex h-16 w-full items-center justify-center text-lg" aria-hidden>{it.label.slice(0, 1).toUpperCase()}</div>
            )}
            <div className="truncate px-2 py-1 text-[10px] text-muted">{it.detail ?? it.label}</div>
          </div>
        ))}
        {!items.length && <div className="col-span-3 text-xs text-muted">no media ingested</div>}
      </div>
    </Card>
  );
};


/** perspective — FINOS Perspective WASM pivot: drag dimensions over the real
 *  rows. Local, lazy, honest fallback.
 *  Phase 4 power-up: the spec's row/value/agg land as a REAL pivot config
 *  through the 5.9 viewer's PROPERTY API (this build's `restore()` rejects
 *  view-config keys — probed empirically); recomputes flow through the
 *  capability port's table.update() (upsert by id) so the wasm viewer — and
 *  the user's pivot layout — survive; layouts persist per component (saved on
 *  `perspective-config-update`, valid once a panel exists); clicks publish
 *  cross-component selection and a linked selection narrows the pivot input
 *  (FLOW, like every other card). Edit-port write-back is deferred honestly:
 *  this build of the Eagle perspective module exposes no edit port. */
let pspBooted: Promise<boolean> | null = null;
let activeViewerHost: HTMLElement | null = null;
let pspBootFail = "";

type PspBuilt = {
  viewer: {
    restore(cfg: Record<string, unknown>): Promise<void>;
    save(): Promise<Record<string, unknown>>;
    addEventListener?(type: string, fn: (e: Event) => void): void;
    removeEventListener?(type: string, fn: (e: Event) => void): void;
  };
  capability: { update(rows: Array<Record<string, unknown>>): Promise<unknown> };
  dispose(): void;
};
/** User-saved view layouts, keyed by component id — session-scoped, like collapse state. */
const pspLayouts = new Map<string, Record<string, unknown>>();
let pspModule: { createStandaloneViewer(o: { host: HTMLElement; rows: Array<Record<string, unknown>>; name?: string }): Promise<PspBuilt> } | null = null;

/** Pivot config from the spec — Perspective 5.9 vocabulary (`group_by`/`columns`/
 *  `aggregates`; the legacy `row_pivots` names are REJECTED by this build).
 *  Only columns that actually exist in the bound data are set — the honest
 *  guard: the aggregate renames the group column to `category`, so specs must
 *  bind the OUTPUT columns. */
export function buildPivotConfig(row: string, value: string, agg: string, first: Record<string, unknown> | undefined): Record<string, unknown> {
  const cfg: Record<string, unknown> = {};
  if (row && first && row in first) cfg.group_by = [row];
  if (value && first && value in first) {
    cfg.columns = [value];
    cfg.aggregates = { [value]: agg };
  }
  return cfg;
}

/** Apply a pivot config to a live viewer — the Perspective 5.9 sequence,
 *  probed empirically: a property write materializes the workspace panel
 *  (ASYNCHRONOUSLY — `save()` starts working only once it exists), and only
 *  then does `restore(<ViewerConfigUpdate>)` accept the view config. This
 *  build's `restore()` rejects view keys while no panel exists ("Cannot
 *  create a panel without a `table`"). Returns whether the config landed. */
async function applyPivotLive(viewer: PspBuilt['viewer'], cfg: Record<string, unknown>): Promise<boolean> {
  if (!Object.keys(cfg).length) return false; // no valid columns — nothing to apply (honest no-op)
  const el = viewer as unknown as Record<string, unknown>;
  try {
    el.groupBy = (cfg.group_by as unknown) ?? [];
    for (let i = 0; i < 20; i++) {
      try { await viewer.save(); break; } catch { await new Promise((r) => setTimeout(r, 400)); } // panel not ready yet
    }
    await viewer.restore(cfg);
    return true;
  } catch { return false; }
}

/** Map a `perspective-click` detail to a selection key — in priority order:
 *  1. the pivot-dimension column when present (unpivoted datagrid clicks),
 *  2. the deepest `__ROW_PATH__` entry (pivoted chart clicks — the row identity),
 *  3. the first non-__ROW_PATH__ data column (best-effort fallback). */
export function pivotClickKey(detail: { row?: Record<string, unknown> } | undefined, row: string): string {
  const r = detail?.row ?? {};
  if (row && row in r && r[row] !== null && r[row] !== undefined) return String(r[row]);
  const path = r['__ROW_PATH__'];
  const leaf = Array.isArray(path) ? path[path.length - 1] : undefined;
  if (leaf !== null && leaf !== undefined) return String(leaf);
  const k = Object.keys(r).find((k) => k !== '__ROW_PATH__' && r[k] !== null && r[k] !== undefined);
  return k ? String(r[k]) : '';
}

/** Load the Eagle perspective module's standalone build — static files, wasm via relative URLs, zero bundler rewriting. */
async function ensurePerspective(): Promise<boolean> {
  if (!pspBooted) {
    pspBooted = (async () => {
      try {
        pspModule = (await import(/* @vite-ignore */ (PSP_URL as string))) as typeof pspModule;
        return !!pspModule?.createStandaloneViewer;
      } catch (e) {
        pspBootFail = String(e).slice(0, 140);
        console.warn('[psp] standalone load failed:', pspBootFail);
        return false;
      }
    })();
  }
  return pspBooted;
}

const PerspectivePivot: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const builtRef = React.useRef<PspBuilt | null>(null);
  const shapeRef = React.useRef<{ cols: string; len: number }>({ cols: '', len: 0 });
  const ctxRef = React.useRef(ctx);
  ctxRef.current = ctx;
  const rows = resolveBinding(ctx, comp.bindings?.value);
  const allRows = (Array.isArray(rows) ? rows : (comp.props.data as Array<Record<string, unknown>> | undefined)) ?? [];
  // FLOW: a selection published by another card narrows the pivot input — same contract as tables/charts.
  const { rows: viewData, filtered } = linkedRows(comp, ctx, allRows);
  const data = viewData;
  const row = String(comp.props.row ?? '');
  const value = String(comp.props.value ?? '');
  const agg = String(comp.props.agg ?? 'sum');
  const [state, setState] = React.useState<'loading' | 'live' | 'fallback'>('loading');
  const [failReason, setFailReason] = React.useState('');
  const [expanded, setExpanded] = React.useState(false);

  const dataRef = React.useRef(data);
  dataRef.current = data;
  const pivotRef = React.useRef({ row, value, agg });
  pivotRef.current = { row, value, agg };
  // Recompute signature — same-length recomputes MUST re-run the effect (the
  // old code keyed on data.length alone and showed stale rows). Full JSON for
  // workspace-sized tables; just the endpoints beyond.
  const sig = React.useMemo(
    () => (data.length <= 2000 ? JSON.stringify(data) : `${data.length}:${JSON.stringify(data[0])}:${JSON.stringify(data[data.length - 1])}`),
    [data],
  );

  React.useEffect(() => {
    let cancelled = false;
    // LAST-RESORT honesty window only: cold wasm compile legitimately takes
    // ~50s on a loaded machine (the e2e allows 55s) — a tight watchdog would
    // kill a boot that is about to succeed and strand a zombie viewer.
    const watchdog = window.setTimeout(() => {
      if (cancelled) return;
      builtRef.current?.dispose?.();
      builtRef.current = null;
      if (activeViewerHost) activeViewerHost.innerHTML = '';
      setFailReason('cold load exceeded 120s');
      setState((st2) => (st2 === 'loading' ? 'fallback' : st2));
    }, 120_000);
    const timer = window.setTimeout(() => { void boot(); }, 400); // debounce rapid dataset switches
    let bootInFlight = false; // one boot at a time per mounted component — no re-entrant races
    async function boot() {
      if (cancelled || bootInFlight || !dataRef.current.length || !hostRef.current) return; // rows arrive when the node completes — stay loading
      bootInFlight = true;
      try {
        setState('loading');
        // one wasm viewer alive at a time — concurrent workers crash the tab
        if (activeViewerHost && activeViewerHost !== hostRef.current) { activeViewerHost.innerHTML = ''; builtRef.current?.dispose?.(); builtRef.current = null; }
        activeViewerHost = hostRef.current;
        const ok = await ensurePerspective();
        if (cancelled || !ok || !hostRef.current || !pspModule) { if (!cancelled) { setFailReason(pspBootFail || 'standalone module unavailable'); setState('fallback'); } return; }
        const data = dataRef.current;
        const rowsWithId = data.map((r, i) => ({ id: `${i + 1}`, ...(r as Record<string, unknown>) }));
        const cols = data[0] ? Object.keys(data[0]).sort().join(',') : '';
        const built = builtRef.current;
        // SAME SHAPE → live upsert through the capability port: the wasm viewer,
        // its threads and the user's pivot layout survive the recompute. (A
        // shrinking table rebuilds instead — upsert can't retract rows.)
        if (built && shapeRef.current.cols === cols && data.length >= shapeRef.current.len) {
          try {
            await built.capability.update(rowsWithId);
            await applyPivotLive(built.viewer, buildPivotConfig(pivotRef.current.row, pivotRef.current.value, pivotRef.current.agg, data[0]));
            if (!cancelled) { window.clearTimeout(watchdog); setState('live'); }
            return;
          } catch { /* fell through to a clean rebuild */ }
        }
        try {
          built?.dispose?.();
          const next = await pspModule.createStandaloneViewer({ host: hostRef.current, rows: rowsWithId, name: `pivot-${comp.id}` });
          builtRef.current = next;
          shapeRef.current = { cols, len: data.length };
          // spec pivots, with the user's saved layout winning where present
          const saved = pspLayouts.get(comp.id);
          await applyPivotLive(next.viewer, { ...buildPivotConfig(pivotRef.current.row, pivotRef.current.value, pivotRef.current.agg, data[0]), ...(saved ?? {}) });
          // layout persistence — drag state survives dataset switches (session-scoped)
          next.viewer.addEventListener?.('perspective-config-update', () => {
            void next.viewer.save().then((c) => pspLayouts.set(comp.id, c)).catch(() => {});
          });
          // cross-filter: a click on the pivot publishes selection like every other card
          next.viewer.addEventListener?.('perspective-click', (e: Event) => {
            try {
              const key = pivotClickKey((e as CustomEvent).detail, pivotRef.current.row);
              if (key) ctxRef.current.onSelect(comp.id, key, (e as CustomEvent).detail?.row);
            } catch { /* selection is best-effort — never break the pivot */ }
          });
          if (!cancelled) { window.clearTimeout(watchdog); setState('live'); }
        } catch (e) {
          const reason = String(e).slice(0, 140);
          console.warn('[psp] pivot failed:', reason);
          builtRef.current?.dispose?.();
          builtRef.current = null;
          if (activeViewerHost) activeViewerHost.innerHTML = '';
          if (!cancelled) { setFailReason(reason); setState('fallback'); }
        }
      } finally {
        bootInFlight = false;
      }
    }
    return () => { cancelled = true; bootInFlight = false; window.clearTimeout(watchdog); window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, comp.id]);

  const fallbackRows = expanded ? Math.min(data.length, 200) : Math.min(data.length, 8);
  return (
    <Card
      comp={comp}
      label={String(comp.props.label ?? 'Pivot') + (filtered ? ' · linked to selection' : '')}
      prominence={comp.props.prominence as string}
      actions={<span className="eagle-chip bg-[var(--row-bg)] px-2 py-0.5 text-[10px]" data-testid="pivot-rows">{data.length.toLocaleString()} rows</span>}
    >
      {state === 'fallback' ? (
        <div>
          <div className="text-[11px] text-muted mb-2">
            Perspective needs cross-origin isolation (COOP/COEP) to boot its threads — until then the same rows render compactly here. {failReason || pspBootFail ? `(${(failReason || pspBootFail).slice(0, 60)})` : ''}
          </div>
          <table className="w-full text-left text-xs">
            <thead><tr className="eagle-label">{data[0] ? Object.keys(data[0]).slice(0, 4).map((c) => <th key={c} className="border-b border-[var(--hairline)] px-2 py-1">{c}</th>) : null}</tr></thead>
            <tbody>
              {data.slice(0, fallbackRows).map((r, i) => (
                <tr key={i} className="text-ink-2">
                  {Object.keys(data[0] ?? {}).slice(0, 4).map((c) => {
                    const v = r[c] === null || r[c] === undefined ? '—' : String(r[c]);
                    return <td key={c} className="eagle-mono border-b border-[var(--hairline)] px-2 py-1"><span className="block max-w-[26ch] truncate" title={v}>{v}</span></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {data.length > 8 && (
            <button className="eagle-btn eagle-btn-ghost mt-2 px-2 py-0.5 text-[10px]" data-testid="pivot-expand" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'show less' : `show ${Math.min(data.length, 200).toLocaleString()} of ${data.length.toLocaleString()} rows`}
            </button>
          )}
        </div>
      ) : (
        <div ref={hostRef} data-testid="pivot-host" className="h-72 w-full overflow-hidden rounded-2xl bg-[var(--row-bg)] [data-theme='dark']:bg-black/20" style={{ minHeight: 260 }}>
          <div className="flex h-full items-center justify-center text-[11px] text-muted">booting the local pivot engine…</div>
        </div>
      )}
    </Card>
  );
};

type KitRunResult = { text: string | null; readout: unknown; files: Array<{ name: string; type: string; url: string }> };

/**
 * kittool — an EagleKit tool embedded IN the card. The iframe is the real
 * tool page (same-origin, mounted visibly while the run settles), the page
 * resolves through the build-time allowlist (resolveKitEmbed), and the
 * bridge hands the outputs back inline. Without the deployed app export the
 * card says exactly that (E_KIT_ABSENT) — it never pretends.
 */
const KitToolCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const p = comp.props as Record<string, unknown>;
  const toolId = String(p.toolId ?? '');
  const label = String(p.label ?? (toolId.split('.').slice(2).join(' ') || 'EagleKit tool'));
  const values = (p.values ?? {}) as Record<string, unknown>;
  const boundText = resolveBinding(ctx, comp.bindings?.text);
  const text = typeof p.text === 'string' ? p.text : typeof boundText === 'string' ? boundText : undefined;
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const runNoRef = React.useRef(0);
  const [phase, setPhase] = React.useState<'running' | 'done' | 'failed'>('running');
  const [message, setMessage] = React.useState('');
  const [result, setResult] = React.useState<KitRunResult | null>(null);
  const [page, setPage] = React.useState<{ category: string; slug: string } | null>(null);
  const [sent, setSent] = React.useState<Set<string>>(new Set());
  const valuesKey = JSON.stringify(values ?? {});

  /** Output → workspace: the file goes through the app's local ingestion road
   *  (magic-byte detection + studio routing) — it becomes a first-class
   *  session file, plan-bindable like any dropped input. */
  const sendToWorkspace = async (f: { name: string; type: string; url: string }) => {
    if (!ctx.onUseFile) return;
    const blob = await (await fetch(f.url)).blob();
    ctx.onUseFile(new File([blob], f.name, { type: f.type || 'application/octet-stream' }));
    setSent((prev) => new Set(prev).add(f.name));
  };

  const run = React.useCallback(async () => {
    const runNo = ++runNoRef.current;
    setPhase('running');
    setResult(null);
    setMessage('');
    try {
      const embed = await resolveKitEmbed(toolId);
      if (runNo !== runNoRef.current) return;
      if (!embed) {
        setPhase('failed');
        setMessage(`E_KIT_UNKNOWN: "${toolId || '(no toolId)'}" is not an EagleKit tool in this build's allowlist`);
        return;
      }
      setPage(embed);
      const out = await runKitTool({ category: embed.category, slug: embed.slug, text, values, container: hostRef.current, timeoutMs: 120_000 });
      if (runNo !== runNoRef.current) return;
      setResult({
        text: out.text ?? null,
        readout: out.readout ?? null,
        files: out.files.map((f) => ({ name: f.name, type: f.type, url: URL.createObjectURL(f) })),
      });
      setPhase('done');
    } catch (e) {
      if (runNo !== runNoRef.current) return;
      const err = e as Error & { code?: string };
      setPhase('failed');
      setMessage(`${err.code ?? 'E_KIT'}: ${err.message}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId, text, valuesKey]);

  React.useEffect(() => {
    void run();
    return () => {
      runNoRef.current += 1; // a stale run may never touch state again
    };
  }, [run]);

  return (
    <Card
      comp={comp}
      label={label}
      tone={phase === 'failed' ? 'danger' : phase === 'done' ? 'ok' : 'default'}
      actions={
        phase !== 'running' ? (
          <button
            className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[10px]"
            title="Run the embedded tool again"
            onClick={() => void run()}
          >
            run
          </button>
        ) : null
      }
    >
      {phase === 'running' ? (
        <div className="space-y-1" data-testid="kittool-running">
          <div className="text-xs text-muted">running inside the embedded EagleKit app…</div>
          <div ref={hostRef} className="h-72 w-full overflow-hidden rounded border border-white/10" />
        </div>
      ) : null}
      {phase === 'failed' ? (
        <div className="space-y-1" data-testid="kittool-failed">
          <div className="text-xs text-danger">{message}</div>
          <div className="text-[10px] text-muted">headless kit tools still work through run_capability; embed runs need the EagleKit app export deployed beside this build.</div>
        </div>
      ) : null}
      {phase === 'done' && result ? (
        <div className="space-y-2" data-testid="kittool-done">
          {result.text ? <pre className="eagle-panel max-h-48 overflow-auto whitespace-pre-wrap p-2 text-xs">{result.text}</pre> : null}
          {result.files.length ? (
            <div className="flex flex-wrap gap-1">
              {result.files.map((f) => (
                <span key={f.name} className="inline-flex items-center gap-1">
                  <a href={f.url} download={f.name} className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[10px]">
                    ⬇ {f.name}
                  </a>
                  {ctx.onUseFile ? (
                    sent.has(f.name) ? (
                      <span className="eagle-chip bg-ok/10 text-ok px-2 py-0.5 text-[10px]" data-testid={`kit-sent-${f.name}`}>✓ in workspace</span>
                    ) : (
                      <button
                        title="Route this output through local ingestion — it becomes a workspace file (magic-byte detected, studio-routed)"
                        className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[10px]"
                        data-testid={`kit-use-${f.name}`}
                        onClick={() => void sendToWorkspace(f)}
                      >
                        → workspace
                      </button>
                    )
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}
          {result.readout != null ? (
            <details>
              <summary className="cursor-pointer text-[10px] text-muted">readout</summary>
              <pre className="max-h-48 overflow-auto text-[10px]">{JSON.stringify(result.readout, null, 2)}</pre>
            </details>
          ) : null}
        </div>
      ) : null}
      {page && phase !== 'running' ? (
        <a href={kitPageUrl(page.category, page.slug)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[10px] text-muted underline">
          open {toolId} in the EagleKit app ↗
        </a>
      ) : null}
    </Card>
  );
};

const REGISTRY: Record<string, React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }>> = {
  trustgauge: TrustGauge,
  metric: MetricCard,
  slider: SliderInput,
  select: SelectInput,
  barchart: BarChart,
  line: LineChart,
  pie: PieChart,
  table: DataTable,
  rulecheck: RuleCheck,
  export: ExportButton,
  text: TextBlock,
  badge: StatusBadge,
  dagview: DagView,
  card: CardBox,
  list: ListView,
  searchinput: SearchInput,
  evidence: Evidence,
  waveform: Waveform,
  audio: AudioPlayer,
  spectrogram: SpectrogramCard,
  videoinspector: VideoInspector,
  image: ImagePreview,
  stattile: StatTile,
  heatmap: Heatmap,
  timeline: Timeline,
  progress: ProgressCard,
  quote: QuoteCard,
  medialist: MediaList,
  perspective: PerspectivePivot,
  kittool: KitToolCard,
};

/** Registry contract surface — validateComponentSpec checks against this. */
export const COMPONENT_TYPES: string[] = Object.keys(REGISTRY);

/**
 * The model-facing design vocabulary — generated next to the registry it
 * describes, injected into the compose prompt, mirrored in the MCP server
 * and docs/AGENT-INTERFACE.md. One sentence per type keeps the prompt bounded.
 */
export interface ComponentDoc {
  description: string;
  props: string;
  bindings: string;
}

export const COMPONENT_DOCS: Record<string, ComponentDoc> = {
  kittool: { description: 'EagleKit tool embedded in the card — runs the real tool page same-origin; outputs land inline; honest E_KIT_ABSENT without the deployed app export', props: 'toolId (jellykit.*), label, text, values', bindings: 'text' },
  metric: { description: 'key number with a delta chip vs the previous snapshot', props: 'label, format(currency-inr|percent|default), prominence(hero|compact)', bindings: 'value:number' },
  stattile: { description: 'editorial hero number + delta + sparkline', props: 'label, format, prominence:hero, history:number[]', bindings: 'value:number' },
  slider: { description: 'numeric input that recomputes the DAG', props: 'label, min, max, suffix, region', bindings: 'value:plan-input', },
  select: { description: 'dropdown that sets a plan input', props: 'label, options:string[]', bindings: 'value:plan-input' },
  table: { description: 'grouped rows; selectable; supports props.linkedTo {componentId, keyField} to filter by another card’s selection', props: 'label, maxRows, region, linkedTo', bindings: 'value:rows' },
  barchart: { description: 'bars over {label,value}; selectable; custom color', props: 'labelKey, valueKey, color (#hex), region, linkedTo', bindings: 'value:rows' },
  line: { description: 'trend line over {label,value}; custom color', props: 'labelKey, valueKey, color (#hex), region', bindings: 'value:rows' },
  pie: { description: 'share rings over {label,value}; custom palette', props: 'labelKey, valueKey, colors (comma-separated #hex)', bindings: 'value:rows' },
  heatmap: { description: 'activity grid over {label,value}; custom base color', props: 'label, color (#hex), data', bindings: 'value:rows' },
  timeline: { description: 'run history rail over {label,at,detail}', props: 'label, items', bindings: 'items:rows' },
  progress: { description: 'target-vs-actual bar', props: 'label, target, format', bindings: 'value:number' },
  rulecheck: { description: 'pass/fail rule a ≥ b — the constraint card', props: 'label', bindings: 'a:number, b:number' },
  badge: { description: 'status chip from a bound value', props: 'label', bindings: 'value' },
  text: { description: 'paragraph or transcript block', props: 'label, text, region', bindings: 'text' },
  quote: { description: 'the takeaway, set in display serif', props: 'label, text, attribution', bindings: 'text' },
  list: { description: 'rows of {title,body}; supports linkedTo', props: 'label, titleKey, bodyKey, linkedTo', bindings: 'value:rows' },
  card: { description: 'title/body/tag box', props: 'title, body, tag', bindings: '—' },
  searchinput: { description: 'search box → workspace search', props: 'label, placeholder', bindings: '—' },
  evidence: { description: 'retrieved snippets [{source,snippet,score}]', props: 'label', bindings: 'value:rows' },
  dagview: { description: 'node status list from the committed run', props: 'label', bindings: '—' },
  trustgauge: { description: 'four verification rings — computed from the snapshot, never claimed', props: 'label', bindings: '—' },
  export: { description: 'download the verified scenario/artifact (badge-gated)', props: 'label, region', bindings: '—' },
  waveform: { description: 'audio peak envelope bars', props: 'label', bindings: 'value:number[]' },
  spectrogram: { description: 'FFT heatmap {dataUrl,frames,durationSec} — local DSP', props: 'label', bindings: 'value:spectrogram' },
  audio: { description: 'playable audio for a processed clip URL', props: 'label', bindings: 'value:url' },
  videoinspector: { description: 'contact sheet + dimensions {thumbnails,durationSec,width,height}', props: 'label', bindings: 'value:inspection' },
  image: { description: 'preview for a URL/dataUrl; compare pairs', props: 'label', bindings: 'value:url' },
  medialist: { description: 'thumbnail grid [{label,src,detail}]', props: 'label, items', bindings: 'items:rows' },
  perspective: { description: 'drag-dimension pivot over the raw rows (WASM)', props: 'label, row, value, agg', bindings: 'value:rows' },
};

/**
 * One workspace spec, three presentations (UI-01/02): liquid bento,
 * workstation (dense pro surface), focus (one primary card + promote rail).
 * Same REGISTRY, same RenderContext — the renderer reads only committed
 * snapshots, so switching modes never disturbs kernel state.
 */
/**
 * SEMANTIC PLACEMENT (audit §3) — width floors + default regions by component
 * TYPE, never by array position. A table is a table whether it is first or
 * seventh. lib/workflows.semanticLayout applies the floors at spec-build time;
 * the renderer enforces the regions and the container-query responsiveness.
 */
export interface PlacementRule {
  cls: 'stage' | 'wide' | 'control' | 'kpi' | 'full';
  /** Minimum span (12-col grid) for the component to be usable. */
  minSpan: number;
  /** Default region when the spec ships no hint (Workstation docking). */
  region: 'main' | 'left' | 'right' | 'bottom';
}

export const COMPONENT_PLACEMENT: Record<string, PlacementRule> = {
  // stage — analytical surfaces: never dock left/right, never narrow
  table: { cls: 'stage', minSpan: 8, region: 'main' },
  perspective: { cls: 'stage', minSpan: 8, region: 'main' },
  kittool: { cls: 'stage', minSpan: 8, region: 'main' },
  videoinspector: { cls: 'stage', minSpan: 8, region: 'main' },
  waveform: { cls: 'stage', minSpan: 8, region: 'main' },
  spectrogram: { cls: 'stage', minSpan: 7, region: 'main' },
  // wide — charts, narrative and media that read at half-to-two-thirds width
  barchart: { cls: 'wide', minSpan: 6, region: 'main' },
  line: { cls: 'wide', minSpan: 6, region: 'main' },
  pie: { cls: 'wide', minSpan: 6, region: 'main' },
  heatmap: { cls: 'wide', minSpan: 6, region: 'main' },
  audio: { cls: 'wide', minSpan: 6, region: 'main' },
  image: { cls: 'wide', minSpan: 6, region: 'main' },
  medialist: { cls: 'wide', minSpan: 6, region: 'main' },
  evidence: { cls: 'wide', minSpan: 7, region: 'main' },
  list: { cls: 'wide', minSpan: 6, region: 'main' },
  timeline: { cls: 'wide', minSpan: 6, region: 'main' },
  quote: { cls: 'wide', minSpan: 6, region: 'bottom' },
  text: { cls: 'wide', minSpan: 6, region: 'bottom' },
  card: { cls: 'wide', minSpan: 4, region: 'bottom' },
  // control — inputs and verdicts
  slider: { cls: 'control', minSpan: 4, region: 'right' },
  select: { cls: 'control', minSpan: 4, region: 'right' },
  rulecheck: { cls: 'control', minSpan: 4, region: 'right' },
  progress: { cls: 'control', minSpan: 4, region: 'right' },
  searchinput: { cls: 'control', minSpan: 4, region: 'right' },
  badge: { cls: 'control', minSpan: 3, region: 'right' },
  // kpi — numbers
  metric: { cls: 'kpi', minSpan: 3, region: 'main' },
  stattile: { cls: 'kpi', minSpan: 4, region: 'main' },
  // full — status + artifacts
  trustgauge: { cls: 'full', minSpan: 12, region: 'bottom' },
  dagview: { cls: 'full', minSpan: 12, region: 'bottom' },
  export: { cls: 'full', minSpan: 12, region: 'bottom' },
};

const DEFAULT_PLACEMENT: PlacementRule = { cls: 'wide', minSpan: 6, region: 'main' };
export const placementOf = (type: string): PlacementRule => COMPONENT_PLACEMENT[type] ?? DEFAULT_PLACEMENT;
/** Stage surfaces never dock into the narrow side columns. */
export const isStageType = (type: string): boolean => placementOf(type).cls === 'stage';

export const WorkspaceRenderer: React.FC<{ spec: WorkspaceSpec; ctx: RenderContext; mode?: 'liquid' | 'workstation' | 'focus' }> = ({ spec, ctx, mode = 'workstation' }) => {
  const [focusId, setFocusId] = React.useState<string | null>(null);
  /**
   * ANALYSIS RAIL height (PR-RESIZE): the workstation's bottom region is a
   * named, resizable pane. `null` = content height until the user drags the
   * rule above it; a dragged height is persisted so it stays where they
   * left it ("auto height" returns to content height).
   */
  const [analysisH, setAnalysisH] = React.useState<number | null>(() => {
    try { const n = Number(localStorage.getItem('eagleforge.analysisH')); return Number.isFinite(n) && n >= 160 ? n : null; } catch { return null; }
  });
  const analysisGridRef = React.useRef<HTMLDivElement>(null);
  const commitAnalysisH = (h: number | null) => {
    setAnalysisH(h);
    try { if (h === null) localStorage.removeItem('eagleforge.analysisH'); else localStorage.setItem('eagleforge.analysisH', String(h)); } catch { /* preference only */ }
  };
  /**
   * CONTAINER-QUERY spans (audit Phase 5): a card takes its fractional width
   * only when the CANVAS itself is wide enough. Narrow canvas — copilot docked
   * on a tablet, split screen — every card is full width and usable; wide
   * canvas — the semantic bento. Type floors live in COMPONENT_PLACEMENT.
   */
  const SPAN_CLASS: Record<number, string> = {
    1: '@3xl:col-span-1', 2: '@3xl:col-span-2', 3: '@xl:col-span-3',
    4: '@lg:col-span-4', 5: '@lg:col-span-5', 6: '@lg:col-span-6',
    7: '@md:col-span-7', 8: '@md:col-span-8',
    9: '@md:col-span-9', 10: '@md:col-span-10', 11: '@md:col-span-11', 12: 'col-span-12',
  };
  const labelOf = (comp: WorkspaceComponent) => String((comp.props as Record<string, unknown>).label ?? comp.id);
  const renderComp = (comp: WorkspaceComponent, spanClass?: string) => {
    const Cmp = REGISTRY[comp.type];
    return (
      <div key={comp.id} className={`${spanClass ?? ''} min-w-0`}>
        {Cmp ? <Cmp comp={comp} ctx={ctx} /> : <div className="eagle-panel p-4 text-xs text-muted">unknown component: {comp.type}</div>}
        {comp.buttons?.length ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {comp.buttons.map((b) => (
              <button key={b.label} onClick={() => ctx.onCardAction(b.actionType, b.arguments ?? {})} className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[10px]">
                {b.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  };
  // focus: the hero-prominence card is primary, else the widest span
  const primary = mode === 'focus'
    ? spec.components.find((c) => String((c.props as Record<string, unknown>).prominence) === 'hero')
      ?? [...spec.components].sort((a, b) => (b.span ?? 12) - (a.span ?? 12))[0]
    : null;
  const focused = mode === 'focus' ? (spec.components.find((c) => c.id === focusId) ?? primary) : null;
  const gridCls = (comp: WorkspaceComponent) => `col-span-12 ${SPAN_CLASS[Math.min(Math.max(comp.span, 1), 12)] ?? 'md:col-span-12'}`;
  // auto-regions (UI-08): every card without a region hint gets its TYPE's
  // default dock (regionOf below) so every dataset gets the pro layout
  const DEFAULT_REGION: Record<string, string> = {
    slider: 'right', select: 'right', badge: 'right', rulecheck: 'right', progress: 'right',
    quote: 'bottom', text: 'bottom', card: 'bottom', export: 'bottom', dagview: 'bottom', trustgauge: 'bottom',
  };
  const regionOf = (c: WorkspaceComponent): string => {
    // PER-CARD fallback: a hinted card docks where it says; an un-hinted card
    // still gets its type's default dock (a quote still reads at the bottom
    // even when only the badge carries a region hint).
    const hinted = String((c.props as Record<string, unknown>).region ?? '');
    const resolved = hinted || (DEFAULT_REGION[c.type] ?? 'main');
    // SEMANTIC REGIONS (audit §3): analytical surfaces never dock into the
    // narrow side columns — a table hinted "right" still renders on the main
    // stage. Position never overrides what a component IS.
    if (isStageType(c.type) && resolved !== 'bottom') return 'main';
    return resolved;
  };
  const header = (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
      <h2 className="font-display text-[32px] leading-[1.1] text-ink">{spec.title}</h2>
      <span className={`eagle-chip ${ctx.badge.tone === 'ok' ? 'bg-ok/10 text-ok' : ctx.badge.tone === 'warn' ? 'bg-warn/10 text-warn' : ctx.badge.tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-[var(--chip)] text-muted'}`}>
        {ctx.badge.label}
      </span>
      <span className="eagle-chip eagle-mono">rev {spec.revision}</span>
    </div>
  );
  if (mode === 'workstation') {
    // region-docked pro surface (UI-07/08): props.region left|right|bottom, main default;
    // no hints at all → auto-assigned per type (regionOf) so every dataset gets the layout
    const byRegion = (r: string) => spec.components.filter((c) => regionOf(c) === r);
    const left = byRegion('left');
    const right = byRegion('right');
    const bottom = byRegion('bottom');
    const main = byRegion('main');
    return (
      <div data-mode={mode}>
        {header}
        <div className="flex items-start gap-3">
          {left.length > 0 && <div data-region="left" className="w-56 shrink-0 space-y-3">{left.map((c) => renderComp(c))}</div>}
          <div data-region="main" className="min-w-0 flex-1">
            <div className="eagle-stagger eagle-grid grid grid-flow-row-dense grid-cols-12 @container">
              {main.map((comp) => renderComp(comp, gridCls(comp)))}
            </div>
          </div>
          {right.length > 0 && <div data-region="right" className="w-72 shrink-0 space-y-3">{right.map((c) => renderComp(c))}</div>}
        </div>
        {bottom.length > 0 && (
          <div data-region="bottom" data-testid="analysis-rail" className="relative mt-3">
            {/* the rule between the stage and the analysis — drag it (or focus it and use the arrows); the height persists */}
            <SplitHandle
              orientation="horizontal" invert value={analysisH ?? 320} min={160}
              max={Math.max(240, (typeof window === 'undefined' ? 900 : window.innerHeight) - 200)} step={24}
              readValue={() => analysisGridRef.current?.getBoundingClientRect().height ?? 320}
              onChange={(h) => setAnalysisH(h)} onCommit={commitAnalysisH} label="Resize the analysis pane"
              className="inset-x-0 -top-[10px]"
            />
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="eagle-label">Analysis</span>
              <span className={`eagle-chip ${ctx.badge.tone === 'ok' ? 'bg-ok/10 text-ok' : 'bg-[var(--chip)] text-muted'}`}>{ctx.badge.tone === 'ok' ? '✓ done' : ctx.badge.label.toLowerCase()}</span>
              {analysisH !== null && (
                <button className="eagle-chip bg-[var(--chip)] text-[10px] text-muted hover:text-ink" onClick={() => commitAnalysisH(null)} title="Back to content height">auto height</button>
              )}
            </div>
            <div ref={analysisGridRef} className="eagle-grid grid grid-flow-row-dense grid-cols-12 @container" style={analysisH !== null ? { height: analysisH, overflowY: 'auto', overscrollBehavior: 'contain' } : undefined}>
              {bottom.map((comp) => renderComp(comp, 'col-span-12'))}
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div data-mode={mode}>
      {header}
      {focused ? (
        <>
          <div className="eagle-stagger mx-auto max-w-4xl">{renderComp(focused)}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="eagle-label mr-1">Focus</span>
            {spec.components.map((c) => (
              <button key={c.id} onClick={() => setFocusId(c.id)} title={`Focus ${labelOf(c)}`}
                className={`eagle-chip ${c.id === focused.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink'}`}>
                {labelOf(c)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="eagle-stagger eagle-grid grid grid-flow-row-dense grid-cols-12 @container">
          {spec.components.map((comp) => renderComp(comp, gridCls(comp)))}
        </div>
      )}
    </div>
  );
};
