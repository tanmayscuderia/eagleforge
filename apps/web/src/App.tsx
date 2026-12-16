/**
 * EagleForge — app shell. Five areas: Home, Canvas, Lens, Control, Vault, Lab.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { useEagle, routerConfig } from './state/store';
import { ingestCsv, defaultPricingPlan, pricingDerived, pricingWorkspaceSpec, modelPlan } from './lib/workflows';
import { WorkspaceRenderer } from './workspace/renderer';

const AREAS = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'canvas', label: 'Canvas', icon: '▣' },
  { id: 'lens', label: 'Lens', icon: '◎' },
  { id: 'control', label: 'Control', icon: '⚙' },
  { id: 'vault', label: 'Vault', icon: '▤' },
  { id: 'lab', label: 'Lab', icon: '⚗' },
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
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">Fireworks buildathon</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs ${modelStatus === 'available' ? 'bg-emerald-500/10 text-emerald-400' : modelStatus === 'unavailable' ? 'bg-amber-500/10 text-amber-400' : 'bg-white/5 text-slate-400'}`}>
            {modelStatus === 'available' ? 'open-weight models: live' : modelStatus === 'unavailable' ? 'deterministic mode (no model)' : 'models: not probed'}
          </span>
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-400">Connected · MacBook</span>
        </div>
      </header>

      <nav className="flex gap-1 py-3">
        {AREAS.map((a) => (
          <button key={a.id} onClick={() => setArea(a.id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${area === a.id ? 'bg-sky-500/15 text-sky-300' : 'text-slate-400 hover:bg-white/5'}`}>
            {a.icon} {a.label}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-auto pb-4">
        {area === 'home' && (
          <div className="mx-auto mt-10 max-w-2xl">
            <h1 className="text-3xl font-semibold">What are we working on today?</h1>
            <p className="mt-2 text-sm text-slate-400">Describe a task, upload a file, or connect a live context.</p>
            <textarea
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="eagle-panel mt-4 h-24 w-full p-3 text-sm outline-none"
              placeholder="Ask, speak or add context…"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={loadFixture} className="eagle-panel px-3 py-1.5 text-sm hover:bg-white/10">📊 Analyze data <span className="text-slate-500">(CSV fixture)</span></button>
              <label className="eagle-panel cursor-pointer px-3 py-1.5 text-sm hover:bg-white/10">
                📁 Upload CSV/image
                <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
              </label>
              <button onClick={buildWorkspace} disabled={busy}
                className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-1.5 text-sm text-sky-300 hover:bg-sky-500/20 disabled:opacity-40">
                {busy ? 'working…' : '⚡ Build workspace'}
              </button>
            </div>
            <div className="eagle-panel mt-6 p-3 text-xs text-slate-400">
              <div className="font-semibold text-slate-300">Execution log</div>
              {log.length === 0 ? <div className="mt-1">no runs yet — everything you see will be real, or clearly labeled.</div> : log.map((l, i) => <div key={i} className="mt-1">{l}</div>)}
            </div>
          </div>
        )}

        {area === 'canvas' && (
          workspaceSpec
            ? <WorkspaceRenderer spec={workspaceSpec} ctx={renderContext} />
            : <div className="eagle-panel mt-10 p-6 text-sm text-slate-400">Canvas is empty — build a workspace from Home.</div>
        )}

        {area === 'lens' && (
          <div className="eagle-panel mt-10 p-6 text-sm text-slate-400">
            <div className="font-semibold text-slate-300">Eagle Lens — authorized live context</div>
            <p className="mt-2">Voice + screen context panel. Browser speech recognition and display capture are wired in the next sprint; capture indicators and stop controls ship with them (never silent capture).</p>
          </div>
        )}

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
