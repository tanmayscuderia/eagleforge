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
  receipt: { verified: boolean; nodes: ExecutionResult[] } | null;
  onInput: (key: string, value: unknown) => void;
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

const MetricCard: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = resolveBinding(ctx, comp.bindings?.value);
  return (
    <div className="eagle-panel p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Metric')}</div>
      <div className="eagle-mono mt-1 text-2xl font-semibold text-sky-300">{formatValue(value, comp.props.format as string)}</div>
    </div>
  );
};

const SliderInput: React.FC<{ comp: WorkspaceComponent; ctx: RenderContext }> = ({ comp, ctx }) => {
  const value = Number(resolveBinding(ctx, comp.bindings?.value) ?? comp.props.min ?? 0);
  return (
    <div className="eagle-panel p-4">
      <div className="flex justify-between">
        <span className="eagle-label">{String(comp.props.label ?? 'Input')}</span>
        <span className="eagle-mono text-sm font-semibold text-sky-300">{value}{String(comp.props.suffix ?? '')}</span>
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
            <div className="w-28 truncate text-xs text-slate-300">{String(d[labelKey])}</div>
            <div className="h-3 flex-1 rounded bg-white/5">
              <div className="h-3 rounded bg-gradient-to-r from-sky-500 to-sky-300" style={{ width: `${((Number(d[valueKey]) || 0) / max) * 100}%` }} />
            </div>
            <div className="eagle-mono w-16 text-right text-xs text-sky-300">{(Number(d[valueKey]) || 0).toLocaleString()}</div>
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
              <tr key={i} className="text-slate-200">
                {cols.map((c) => <td key={c} className="eagle-mono border-b border-white/5 px-2 py-1">{String(row[c])}</td>)}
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
  const scenario = { generatedBy: 'EagleForge', verified: ctx.receipt?.verified ?? false, inputs: ctx.inputs, at: new Date().toISOString() };
  return (
    <div className="eagle-panel flex items-center justify-between p-4">
      <div className="eagle-label">{String(comp.props.label ?? 'Export')}</div>
      <button
        className="eagle-btn eagle-btn-primary"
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
  <div className="eagle-panel p-4 text-sm leading-relaxed text-slate-300">{String(comp.props.text ?? '')}</div>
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
          <div key={id} className="flex gap-2"><span className={color(st)}>■</span><span className="text-slate-300">{id}</span><span className="text-slate-500">{st}</span></div>
        ))}
      </div>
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
      <span className={`rounded-full px-2 py-0.5 text-xs ${ctx.receipt?.verified ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
        {ctx.receipt?.verified ? 'VERIFIED' : 'PROVISIONAL'}
      </span>
      <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">rev {spec.revision}</span>
    </div>
    <div className="grid grid-cols-12 gap-3">
      {spec.components.map((comp) => {
        const Cmp = REGISTRY[comp.type];
        return (
          <div key={comp.id} className={`col-span-12 md:col-span-${Math.min(comp.span, 12)}`}>
            {Cmp ? <Cmp comp={comp} ctx={ctx} /> : <div className="eagle-panel p-4 text-xs text-slate-500">unknown component: {comp.type}</div>}
          </div>
        );
      })}
    </div>
  </div>
);
