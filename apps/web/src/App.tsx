/**
 * EagleForge — app shell. Five areas: Home, Canvas, Lens, Control, Vault, Lab.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { useEagle, routerConfig } from './state/store';
import { ingestCsv, defaultPricingPlan, pricingDerived, pricingWorkspaceSpec, modelPlan } from './lib/workflows';
import { WorkspaceRenderer } from './workspace/renderer';
import LensPanel from './components/LensPanel';
import { IconHome, IconGrid, IconLens, IconControl, IconVault, IconLab, IconBrand, IconUpload, IconBolt } from './ui/icons';

const AREAS = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'canvas', label: 'Canvas', Icon: IconGrid },
  { id: 'lens', label: 'Lens', Icon: IconLens },
  { id: 'control', label: 'Control', Icon: IconControl },
  { id: 'vault', label: 'Vault', Icon: IconVault },
  { id: 'lab', label: 'Lab', Icon: IconLab },
] as const;

export default function App() {
  const { area, setArea, registry, world, setWorld, workspaceSpec, receipt, nodeStatuses, inputs, setInputs, setPlan, setReceipt, setWorkspaceSpec, modelStatus, setModelStatus, setNodeStatus } = useEagle();
  const [objective, setObjective] = useState('Build an enterprise pricing calculator with a minimum margin of 25%');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const addLog = (l: string) => setLog((prev) => [`${new Date().toLocaleTimeString()} — ${l}`, ...prev].slice(0, 30));

  useMemo(() => registry.registerBuiltins(), [registry]);

  const ingest = useCallback(async (name: string, text: string) => {
    setBusy(true);
    try {
      addLog(`ingesting ${name}…`);
      const { rows, summary } = await ingestCsv(name, text, registry);
      addLog(`✓ ${summary}`);
      setWorld({ artifacts: [{ id: crypto.randomUUID(), kind: 'table', name, byteSize: new Blob([text]).size }], availableCapabilities: registry.all().map((c) => c.id) });
      (useEagle.getState() as unknown as { pricingRows: Array<Record<string, unknown>> }).pricingRows = rows;
    } finally {
      setBusy(false);
    }
  }, [registry, setWorld]);

  const onFile = useCallback(async (file: File) => {
    const text = await file.text();
    await ingest(file.name, text);
  }, [ingest]);

  const loadFixture = useCallback(async () => {
    const res = await fetch('/fixtures/pricing.csv');
    const text = await res.text();
    await ingest('pricing.csv (fixture)', text);
  }, [ingest]);

  const buildWorkspace = useCallback(async () => {
    setBusy(true);
    try {
      const rows = (useEagle.getState() as unknown as { pricingRows?: Array<Record<string, unknown>> }).pricingRows ?? [];
      if (!rows.length) { addLog('⚠ no dataset ingested yet'); return; }
      addLog('asking Fireworks for a typed plan…');
      const capabilities = registry.all().map((c) => `${c.id} — ${c.description} [input fields: ${Object.keys(c.inputSchema.properties ?? {}).join(', ')}]`);
      const profile = `table with ${rows.length} rows; columns: ${Object.keys(rows[0]).join(', ')}`;
      const { plan: modelPlanResult, servedModel } = await modelPlan(objective, capabilities, profile);
      let plan = modelPlanResult;
      if (plan) {
        addLog(`✓ model plan received (served by ${servedModel})`);
        setModelStatus('available');
      } else {
        addLog('⚠ model unavailable — using deterministic fallback plan (clearly labeled)');
        setModelStatus('unavailable');
        plan = defaultPricingPlan(1);
      }
      setPlan(plan);
      setWorkspaceSpec(pricingWorkspaceSpec());
      setInputs(pricingDerived(rows));
      setArea('canvas');
    } finally {
      setBusy(false);
    }
  }, [objective, registry, setModelStatus, setPlan, setWorkspaceSpec, setInputs, setArea, addLog]);

  const lastNodeOutputs = useMemo(() => new Map<string, unknown>(), []);

  const runDag = useCallback(async () => {
    const { plan, executor, registry, setReceipt, setNodeStatus } = useEagle.getState();
    const rows = (useEagle.getState() as unknown as { pricingRows?: Array<Record<string, unknown>> }).pricingRows ?? [];
    if (!plan) return;
    const receipt = await executor.run(plan, registry, pricingDerived(rows), {
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) lastNodeOutputs.set(id, result.output);
      },
    });
    setReceipt(receipt);
    addLog(`${receipt.verified ? '✓ verified' : '⚠ incomplete'} — ${receipt.nodes.length} nodes, ${receipt.nodes.filter((n) => n.cached).length} cached`);
  }, [registry, setReceipt, setNodeStatus, addLog, lastNodeOutputs]);

  const onWorkspaceInput = useCallback((key: string, value: unknown) => {
    setInputs({ ...useEagle.getState().inputs, [key]: value });
    void runDag(); // local recompute — no model call
  }, [runDag, setInputs]);

  const renderContext = useMemo(() => ({
    inputs, nodeOutputs: lastNodeOutputs, receipt,
    onInput: onWorkspaceInput, onExport: () => addLog('exported'),
  }), [inputs, lastNodeOutputs, receipt, onWorkspaceInput, addLog]);

  return (
    <div className="mx-auto flex h-screen max-w-7xl flex-col p-4">
      <header className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold tracking-tight">🦅 Eagle Eagle <span className="eagle-accent">Forge</span></span>
          <span className="eagle-chip bg-white/5 text-slate-400">Fireworks buildathon</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`eagle-chip ${modelStatus === 'available' ? 'bg-emerald-500/10 text-emerald-300' : modelStatus === 'unavailable' ? 'bg-amber-500/10 text-amber-300' : 'bg-white/5 text-slate-400'}`}>
            {modelStatus === 'available' ? 'open-weight models live' : modelStatus === 'unavailable' ? 'deterministic mode' : 'models not probed'}
          </span>
          <span className="eagle-chip bg-white/5 text-slate-400">Connected · MacBook</span>
        </div>
      </header>

      <nav className="flex gap-1 py-3">
        {AREAS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setArea(id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${area === id ? 'bg-sky-500/12 text-sky-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-auto pb-4">
        {area === 'home' && (
          <div className="mx-auto mt-10 max-w-2xl">
            <h1 className="max-w-[24ch] text-2xl font-semibold leading-snug">What are we working on today?</h1>
            <p className="mt-2 max-w-[65ch] text-sm text-slate-400">Describe a task, drop a file, or connect live context. EagleForge composes the working environment — and verifies it.</p>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="eagle-panel mt-4 h-24 w-full max-w-[65ch] p-3 text-sm outline-none resize-y"
              placeholder="Ask, speak or add context…"
            />
            <div className="mt-3 grid max-w-[65ch] grid-cols-2 gap-2">
              <button onClick={loadFixture} className="eagle-panel eagle-panel-hover flex items-start gap-2.5 p-3 text-left">
                <span className="eagle-accent mt-0.5"><IconGrid size={16} /></span>
                <span>
                  <span className="block text-sm font-medium text-slate-200">Analyze data</span>
                  <span className="block text-xs text-slate-500">CSV fixture · instant</span>
                </span>
              </button>
              <label className="eagle-panel eagle-panel-hover flex cursor-pointer items-start gap-2.5 p-3 text-left">
                <span className="eagle-accent mt-0.5"><IconUpload size={16} /></span>
                <span>
                  <span className="block text-sm font-medium text-slate-200">Upload files</span>
                  <span className="block text-xs text-slate-500">CSV or images · stays local</span>
                  <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
                </span>
              </label>
              <button onClick={buildWorkspace} disabled={busy}
                className="eagle-btn eagle-btn-primary col-span-2 justify-center !py-2.5 disabled:opacity-40">
                <IconBolt size={14} /> {busy ? 'Working…' : 'Build workspace'}
              </button>
            </div>
            <div className="eagle-panel mt-6 bg-[#0b111b] p-3">
              <div className="eagle-label">Execution log</div>
              <div className="eagle-mono mt-2 space-y-1 text-[11px] text-slate-400">
                {log.length === 0 ? (
                  <div className="flex items-center gap-1.5">no runs yet — everything shown is real, or clearly labeled <span className="inline-block h-3 w-1.5 animate-pulse bg-emerald-400/70" /></div>
                ) : log.map((l, i) => <div key={i}>{l}</div>)}
              </div>
            </div>
          </div>
        )}

        {area === 'canvas' && (
          workspaceSpec
            ? <WorkspaceRenderer spec={workspaceSpec} ctx={renderContext} />
            : <div className="eagle-panel eagle-settle mt-10 p-8"><div className="text-sm font-medium text-slate-200">Canvas is empty</div><p className="mt-1 max-w-[60ch] text-xs text-slate-400">Head to Home, describe an objective and drop a dataset — the workspace composes here, bound to verified computation.</p></div>
        )}

        {area === 'lens' && <LensPanel />}

        {area === 'control' && (
          <div className="eagle-panel mt-10 p-6">
            <div className="font-semibold text-slate-300">Eagle Control — execution trace</div>
            {!receipt ? <div className="mt-2 text-xs text-slate-500">no runs yet</div> : (
              <div className="mt-3 space-y-1 font-mono text-xs">
                {receipt.nodes.map((n) => (
                  <div key={n.nodeId} className="flex items-center gap-2">
                    <span className={n.status === 'succeeded' ? 'text-emerald-400' : 'text-amber-400'}>{n.status === 'succeeded' ? '✓' : '⚠'}</span>
                    <span className="text-slate-300">{n.nodeId}</span>
                    <span className="text-slate-500">{n.durationMs}ms{n.cached ? ' (cached)' : ''}</span>
                    {n.validation.map((v) => <span key={v.validator} className="text-slate-500">[{v.validator}: {v.valid ? 'ok' : 'FAIL'}]</span>)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {area === 'vault' && (
          <div className="eagle-panel mt-10 p-6">
            <div className="font-semibold text-slate-300">Eagle Vault — artifacts & memory</div>
            {world.artifacts.length === 0 ? <div className="mt-2 text-xs text-slate-500">no artifacts yet</div> : (
              <div className="mt-3 space-y-1 text-xs">
                {world.artifacts.map((a) => <div key={a.id}>▤ {a.name} <span className="text-slate-500">({a.kind}{a.byteSize ? `, ${a.byteSize}B` : ''})</span></div>)}
              </div>
            )}
          </div>
        )}

        {area === 'lab' && (
          <div className="eagle-panel mt-10 p-6">
            <div className="font-semibold text-slate-300">Eagle Lab — evaluations</div>
            <p className="mt-2 text-xs text-slate-400">Awaiting benchmark — bare model vs context-compiled vs verified Eagle vs adaptive routing. Measured numbers only; never fabricated.</p>
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 pt-2 text-center text-xs text-slate-500">
        Ask, speak or add context… — EagleForge uses Fireworks open-weight models; deterministic tools run locally in your browser.
      </footer>
    </div>
  );
}
