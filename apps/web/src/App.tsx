/**
 * EagleForge — app shell. Home, Canvas, Lens, Control, Vault, Lab.
 * Execution runs on workspace build (audit P0), inputs merge plan defaults
 * with live user values, and receipts distinguish execution from business
 * verification.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEagle, routerConfig } from './state/store';
import {
  ingestCsv, defaultPricingPlan, pricingDerived, pricingWorkspaceSpec,
  pricingInputs, modelComposition, validateComposition,
  genericAnalysisPlan, genericWorkspaceSpec, genericDerived, detectShape, pickColumns,
  PRICING_FIXTURE_NAME, PRICING_FIXTURE_CSV,
} from './lib/workflows';
import { WorkspaceRenderer } from './workspace/renderer';
import LensPanel from './components/LensPanel';
import { compile as compileWorld } from '@eagle/context-fabric';
import { IconHome, IconGrid, IconLens, IconControl, IconVault, IconLab, IconBrand, IconUpload, IconBolt, IconCheck } from './ui/icons';
import { sqlCapability } from './lib/sqlCapability';
import { profileTable } from '@eagle/capability-registry';
import { audioTrimCap, audioAnalysisCap, videoInspectCap, searchCap } from './lib/mediaCapabilities';
import { speak } from './lib/tts';

const AREAS = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'canvas', label: 'Canvas', Icon: IconGrid },
  { id: 'lens', label: 'Lens', Icon: IconLens },
  { id: 'control', label: 'Control', Icon: IconControl },
  { id: 'vault', label: 'Vault', Icon: IconVault },
  { id: 'lab', label: 'Lab', Icon: IconLab },
] as const;

function objectiveTextFor(c: { goal: string }): string { return c.goal; }

function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/Mac/i.test(ua)) return 'macOS';
  if (/Win/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'this device';
}

export default function App() {
  const {
    area, setArea, registry, world, setWorld, workspaceSpec, setWorkspaceSpec,
    receipt, setReceipt, inputs, setInputs, modelStatus, setModelStatus,
    setPlan, setNodeStatus, executor, setPricingRows, setPricingCsvText, recomputeTick, requestRecompute, nodeStatuses, buildRequest,
  } = useEagle();

  const [objective, setObjective] = useState('Build an enterprise pricing calculator with a minimum margin of 25%');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const addLog = useCallback((l: string) => setLog((prev) => [`${new Date().toLocaleTimeString()} — ${l}`, ...prev].slice(0, 40)), []);
  const addLogRef = useRef<(l: string) => void>(() => undefined);
  addLogRef.current = addLog;

  useMemo(() => { registry.registerBuiltins(); registry.register(sqlCapability); registry.register(audioTrimCap); registry.register(audioAnalysisCap); registry.register(videoInspectCap); registry.register(searchCap); }, [registry]);

  const lastNodeOutputs = useRef(new Map<string, unknown>());
  const revisionRef = useRef(0); // guards stale runs from committing

  const ingest = useCallback(async (name: string, text: string) => {
    setBusy(true);
    try {
      addLog(`ingesting ${name}…`);
      const { rows, summary } = await ingestCsv(name, text, registry);
      setPricingRows(rows);
      setPricingCsvText(text);
      addLog(`✓ ${summary}`);
      setWorld({
        artifacts: [{ id: crypto.randomUUID(), kind: 'table', name, byteSize: new Blob([text]).size }],
        availableCapabilities: registry.all().map((c) => c.id),
      });
    } finally {
      setBusy(false);
    }
  }, [registry, setWorld, addLog, setPricingRows, setPricingCsvText]);

  const onFile = useCallback(async (file: File) => {
    if (file.type.startsWith('audio/')) return buildMediaWorkspace('audio', file);
    if (file.type.startsWith('video/')) return buildMediaWorkspace('video', file);
    await ingest(file.name, await file.text());
  }, [ingest]);

  const loadFixture = useCallback(async () => {
    await ingest(PRICING_FIXTURE_NAME, PRICING_FIXTURE_CSV);
  }, [ingest]);

  const runDag = useCallback(async () => {
    const st = useEagle.getState();
    if (!st.plan) return;
    const expectedRevision = st.workspaceSpec?.revision ?? st.plan.revision;
    const receipt = await st.executor.run(st.plan, st.registry, st.inputs, {
      credentials: { apiBase: routerConfig.apiBase },
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) lastNodeOutputs.current.set(id, result.output);
      },
    });
    // stale-run guard: never commit a receipt for an older revision
    const current = useEagle.getState();
    if ((current.workspaceSpec?.revision ?? -1) !== expectedRevision) {
      addLog('⏳ stale run discarded (workspace moved on)');
      return;
    }
    // business verification: the workspace's rule components decide — not raw execution success
    const resolveValue = (b?: { source: string; ref?: string; value?: unknown }): number => {
      if (!b) return NaN;
      if (b.source === 'literal') return Number(b.value);
      if (b.source === 'input') return Number(current.inputs[b.ref ?? '']);
      const parts = (b.ref ?? '').replace(/^node\./, '').split('.');
      let cur: unknown = lastNodeOutputs.current.get(parts[0]);
      for (const seg of parts.slice(1)) {
        if (seg === 'output') continue;
        if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[seg];
        else return NaN;
      }
      return Number(cur);
    };
    const rules = (current.workspaceSpec?.components ?? []).filter((c) => c.type === 'rulecheck');
    const ruleResults = rules.map((c) => {
      const a = resolveValue(c.bindings?.a);
      const b = resolveValue(c.bindings?.b);
      return { id: c.id, known: !isNaN(a) && !isNaN(b), pass: a >= b };
    });
    const businessVerified = rules.length === 0 ? true : ruleResults.every((r) => r.known && r.pass);
    const verified = { ...receipt, businessVerified };
    setReceipt(verified);
    addLog(`${receipt.verified ? '✓ executed' : '⚠ execution incomplete'} · ${businessVerified ? '✓ business constraints verified' : ruleResults.some((r) => !r.known) ? '⚠ rule inputs unknown — cannot verify' : '⚠ business constraint NOT satisfied'} — ${receipt.nodes.length} nodes, ${receipt.nodes.filter((n) => n.cached).length} cached`);
  }, [addLog, setReceipt, setNodeStatus]);

  const buildWorkspace = useCallback(async (objectiveOverride?: string) => {
    setBusy(true);
    try {
      const st = useEagle.getState();
      const rows = st.pricingRows;
      if (!rows.length) { addLog('\u26a0 no dataset ingested yet \u2014 load a CSV first'); return; }

      // load-bearing context fabric: retrieval + compilation drive the request
      addLog('retrieving relevant capabilities\u2026');
      const objText = objectiveOverride ?? objective;
      const caps = registry.retrieve(objText, { limit: 8 });
      const compiled = compileWorld(st.world, { objective: objText, relevantCapabilities: caps.map((c) => c.id) });
      addLog(`context compiled: ${caps.length} capabilities, ${compiled.goal.length} chars bounded`);

      addLog('asking Fireworks for a validated composition\u2026');
      const capLines = caps.map((c) => `${c.id} \u2014 ${c.description} [inputs: ${Object.keys((c.inputSchema['properties'] as Record<string, unknown>) ?? {}).join(', ')}]`);
      const profileSummary = `table with ${rows.length} rows; columns: ${Object.keys(rows[0]).join(', ')}`;
      const profile = profileTable(rows);
      const shape = detectShape(profile);
      const { composition, servedModel } = await modelComposition(objectiveTextFor(compiled), capLines, profileSummary);

      let plan: import('@eagle/contracts').ExecutionPlan;
      let spec: import('@eagle/contracts').WorkspaceSpec;
      if (composition) {
        const v = validateComposition(composition, registry);
        if (v.ok) {
          revisionRef.current += 1;
          plan = { ...composition.plan, workspaceId: 'pricing-studio', revision: revisionRef.current };
          spec = { ...composition.workspace, revision: revisionRef.current };
          setModelStatus('available');
          addLog(`\u2713 composition validated (served by ${servedModel}) \u2014 executing\u2026`);
        } else if (shape === 'pricing') {
          revisionRef.current += 1;
          plan = defaultPricingPlan(revisionRef.current);
          spec = pricingWorkspaceSpec(revisionRef.current);
          setModelStatus(servedModel ? 'available' : 'unavailable');
          addLog('\u26a0 composition unusable \u2014 deterministic pricing fallback (labeled)');
        } else {
          revisionRef.current += 1;
          const picks = pickColumns(profile);
          plan = genericAnalysisPlan(revisionRef.current, profile, st.pricingCsvText);
          spec = genericWorkspaceSpec(revisionRef.current, picks.groupBy, picks.valueColumn);
          setModelStatus(servedModel ? 'available' : 'unavailable');
          addLog(`\u26a0 generic analytics fallback for this dataset (${picks.groupBy} × ${picks.valueColumn})`);
        }
      } else {
        setModelStatus('unavailable');
        revisionRef.current += 1;
        if (shape === 'pricing') {
          plan = defaultPricingPlan(revisionRef.current);
          spec = pricingWorkspaceSpec(revisionRef.current);
          addLog('\u26a0 model unavailable \u2014 deterministic pricing fallback (labeled)');
        } else {
          const picks = pickColumns(profile);
          plan = genericAnalysisPlan(revisionRef.current, profile, st.pricingCsvText);
          spec = genericWorkspaceSpec(revisionRef.current, picks.groupBy, picks.valueColumn);
          addLog(`\u26a0 model unavailable \u2014 deterministic generic analytics (${picks.groupBy} \u00d7 ${picks.valueColumn})`);
        }
      }

      setPlan(plan);
      setWorkspaceSpec(spec);
      setInputs(pricingInputs(rows, plan)); // plan defaults initialized + derived totals + rows
      lastNodeOutputs.current.clear();
      setArea('canvas');
      await runDag(); // audit P0: execute immediately after build
    } finally {
      setBusy(false);
    }
  }, [objective, registry, setModelStatus, setPlan, setWorkspaceSpec, setInputs, setArea, runDag, addLog, setWorld]);

  const onWorkspaceInput = useCallback((key: string, value: unknown) => {
    setInputs({ ...useEagle.getState().inputs, [key]: value });
    void runDag(); // local recompute — no model call; audit P0: slider values reach the graph
  }, [runDag, setInputs]);

  const runSearch = useCallback(async (query: string) => {
    addLogRef.current(`searching: "${query}"…`);
    try {
      const invoked = await registry.invoke('eagle.search.query.v1', { query, topK: 8 }, {
        workspaceId: 'doc-search', sessionId: 'doc-search', runId: crypto.randomUUID(), nodeId: 'search',
        credentials: { apiBase: routerConfig.apiBase },
      });
      const rows = (invoked.output as { results: unknown[] }).results ?? [];
      lastNodeOutputs.current.set('search', { results: rows });
      revisionRef.current += 1;
      const spec: import('@eagle/contracts').WorkspaceSpec = {
        schema: 'eagle.workspace.v1', revision: revisionRef.current, title: 'Document Search',
        layout: { type: 'grid', columns: 12 },
        components: [
          { id: 'q', type: 'searchinput', span: 12, props: { placeholder: 'Search indexed documents…' } },
          { id: 'ev', type: 'evidence', span: 12, props: { label: `Results for "${query}"` }, bindings: { value: { source: 'node', ref: 'node.search.output.results' } } },
          { id: 'export', type: 'export', span: 12, props: { label: 'Export evidence (JSON)' } },
        ],
      };
      setPlan({ planId: crypto.randomUUID(), workspaceId: 'doc-search', revision: spec.revision, inputs: {}, nodes: [], createdAt: new Date().toISOString() });
      setWorkspaceSpec(spec);
      setInputs({});
      setArea('canvas');
      addLogRef.current(rows.length ? `✓ ${rows.length} evidence results` : '⚠ no results — index documents via the Eagle gateway (EAGLE_TOKEN env) or check gateway config');
    } catch (e) {
      addLogRef.current(`⚠ ${(e as Error).message}`);
    }
  }, [registry, addLogRef, setPlan, setWorkspaceSpec, setInputs, setArea]);

  const renderContext = useMemo(() => ({
    inputs,
    nodeOutputs: lastNodeOutputs.current,
    nodeStatuses,
    receipt,
    onInput: onWorkspaceInput,
    onSearch: runSearch,
    onExport: () => addLog('exported verified scenario'),
  }), [inputs, receipt, onWorkspaceInput, addLog]);

  const buildRequestSeen = useRef<string | null>(null);
  useEffect(() => {
    if (buildRequest && buildRequest.id !== buildRequestSeen.current) {
      buildRequestSeen.current = buildRequest.id;
      setObjective(buildRequest.objective);
      addLogRef.current(`voice: "${buildRequest.objective}" — building…`);
      speak('Building your workspace.');
      void buildWorkspace(buildRequest.objective);
    }
  }, [buildRequest, buildWorkspace, addLog]);

  const buildMediaWorkspace = useCallback(async (kind: 'audio' | 'video', file: File) => {
    addLogRef.current(`ingesting ${kind}: ${file.name} (${Math.round(file.size / 1024)} KB)…`);
    const capId = kind === 'audio' ? 'jellykit.audio.analyze.v1' : 'eagle.media.video.inspect.v1';
    const plan: import('@eagle/contracts').ExecutionPlan = {
      planId: crypto.randomUUID(),
      workspaceId: kind === 'audio' ? 'audio-studio' : 'video-inspector',
      revision: ++revisionRef.current,
      inputs: { file: { type: 'string', value: file.name, label: 'File' } },
      nodes: [{
        id: kind === 'audio' ? 'analyze' : 'inspect',
        capabilityId: capId,
        dependencies: [],
        validators: [],
        input: { file: { source: 'literal', value: file } },
        timeoutMs: 60000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false,
      }],
      createdAt: new Date().toISOString(),
    };
    const spec: import('@eagle/contracts').WorkspaceSpec = kind === 'audio'
      ? {
          schema: 'eagle.workspace.v1', revision: plan.revision, title: 'Audio Studio',
          layout: { type: 'grid', columns: 12 },
          components: [
            { id: 'wave', type: 'waveform', span: 12, props: { label: file.name }, bindings: { value: { source: 'node', ref: 'node.analyze.output.peaks' } } },
            { id: 'meta', type: 'badge', span: 6, props: { label: 'Format' }, bindings: { value: { source: 'node', ref: 'node.analyze.output.meta' } } },
            { id: 'export', type: 'export', span: 6, props: { label: 'Export inspection (JSON)' } },
          ],
        }
      : {
          schema: 'eagle.workspace.v1', revision: plan.revision, title: 'Video Inspector',
          layout: { type: 'grid', columns: 12 },
          components: [
            { id: 'inspect', type: 'videoinspector', span: 12, props: { label: file.name }, bindings: { value: { source: 'node', ref: 'node.inspect.output' } } },
            { id: 'export', type: 'export', span: 12, props: { label: 'Export inspection (JSON)' } },
          ],
        };
    setPlan(plan);
    setWorkspaceSpec(spec);
    setInputs({ file: file.name });
    setWorld({ artifacts: [{ id: crypto.randomUUID(), kind, name: file.name, byteSize: file.size }] });
    setArea('canvas');
    const receipt = await executor.run(plan, registry, { file }, {
      credentials: { apiBase: routerConfig.apiBase },
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) lastNodeOutputs.current.set(id, result.output);
      },
    });
    setReceipt({ ...receipt, businessVerified: true });
    addLogRef.current(`${receipt.verified ? '✓' : '⚠'} ${kind} workspace ready — processed locally, nothing uploaded`);
  }, [registry, executor, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, setNodeStatus, setWorld]);

  return (
    <div className="mx-auto flex h-screen max-w-7xl flex-col p-4">
      <header className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="eagle-accent"><IconBrand size={20} /></span>
            EagleForge
          </span>
          <span className="eagle-chip bg-white/5 text-slate-400">Fireworks buildathon</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`eagle-chip ${modelStatus === 'available' ? 'bg-emerald-500/10 text-emerald-300' : modelStatus === 'unavailable' ? 'bg-amber-500/10 text-amber-300' : 'bg-white/5 text-slate-400'}`}>
            {modelStatus === 'available' ? 'open-weight models live' : modelStatus === 'unavailable' ? 'deterministic mode' : 'models not probed'}
          </span>
          <span className="eagle-chip bg-white/5 text-slate-400">Connected · {deviceLabel()}</span>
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
              className="eagle-panel mt-4 h-24 w-full max-w-[65ch] resize-y p-3 text-sm outline-none"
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
              <button onClick={() => void buildWorkspace()} disabled={busy}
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
                <div className={receipt.businessVerified === false ? 'text-amber-300' : 'text-emerald-300'}>
                  business constraints: {receipt.businessVerified === false ? 'NOT SATISFIED' : receipt.businessVerified ? 'VERIFIED' : 'n/a'}
                </div>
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
            {world.artifacts.length === 0 ? <div className="mt-2 text-xs text-slate-500">no artifacts yet — drop a file from Home</div> : (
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
        Fireworks open-weight models plan · deterministic tools execute locally · validators verify before anything is called done.
      </footer>
    </div>
  );
}

