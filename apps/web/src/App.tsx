/**
 * EagleForge — Liquid Glass Studio.
 * Single authoritative snapshot kernel: every execution path (pricing, SQL,
 * audio, video, search, restore) commits through the same guarded pipeline.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEagle, routerConfig, setByokKey } from './state/store';
import {
  ingestCsv, defaultPricingPlan, pricingDerived, pricingWorkspaceSpec,
  pricingInputs, modelComposition, validateComposition, genericAnalysisPlan, genericWorkspaceSpec, detectShape, pickColumns, shapeFromObjective, understandDocument,
  semanticLayout, COMPOSITION_NODE_CAP,
  PRICING_FIXTURE_NAME, PRICING_FIXTURE_CSV,
} from './lib/workflows';
import { WorkspaceRenderer, COMPONENT_TYPES } from './workspace/renderer';
import LensPanel from './components/LensPanel';
import { loadProviderKeys } from './lib/secureKey';
import { QualityLab } from './components/QualityLab';
import { ModelAccessHub } from './components/ModelAccessHub';
import { KitLibrary } from './components/KitLibrary';
import { loadSettings, shortModel, type ModelSettings, type ProviderSlot } from './lib/modelAccess';
import { compilePacket, packetSystemText } from '@eagle/context-fabric';
import { remember, memoryBlock, forget } from './lib/memory';
import { listFacts, listPlaybooks, saveFact, datasetFingerprint } from './lib/agentMemory';
import type { ComposeOutcome } from './lib/composeOutcome';
import { loadCatalog, retrieveCatalog } from './lib/catalog';
import { renderFeasibilityBlock, suggestCapabilities, capabilitiesForKind, fwUsableProvider, type CapabilitySuggestion } from './lib/feasibility';
import { tierOf, unlockFor, unplannableCapabilityIds, unknownCapabilitySummary, type KeyContext } from './lib/actionSpace';
import { byokCredentials } from './lib/feasibility';
import { makeTranscribeCap, makeSpectrogramCap, makeTtsCap } from './lib/sttCapability';
import { codeRunCap, CODE_CAP_ID, revokeCodePermits } from './lib/codeCapability';
import { jobs, useJobs } from './lib/jobs';
import { events, useEvents } from './lib/events';
import { PSP_URL } from './lib/psp';
import { profileTable } from '@eagle/capability-registry';
import { agentAudioCaps, searchCap } from './lib/mediaCapabilities';
import { sqlCapability, tableCreateCap, tablesListCap } from './lib/sqlCapability';
import { joinCap } from './lib/joinCapability';
import { mortarCapabilitiesCap } from './lib/eaglekitCaps';
import { agentDocumentCaps } from './lib/documentCapabilities';
import { kitEmbedCap } from './lib/jellykit/embedCapability';
import { makeLocalTranscribeCap } from './lib/localTranscribe';
import { dedupeFiles, pagesToCsv, mergePdfs } from './lib/documents';
import { detectKind, SUPPORTED_SUMMARY, SIZE_CAPS, isDocumentKind, isTableKind, type FileKind } from './lib/detect';
import { filesFromZip, fileFromGz } from './lib/archives';
import { listTables, registerDataset, warmDuckDB, setDuckDBWorkspace } from './lib/duckdb';
import { speak } from './lib/tts';
import { WorkspaceComponent, verificationBadge } from '@eagle/contracts';
import { validateComponentSpec } from '@eagle/contracts';
import type { WorkspaceSelection, ActionRequest } from '@eagle/contracts';
import { classifyDrop, type DropBrief } from './lib/classifyDrop';
import { IconHome, IconGrid, IconLens, IconVault, IconBrand, IconUpload, IconBolt, IconMic, IconHistory, IconCheck, IconMerge } from './ui/icons';
import { SplitHandle } from './ui/primitives';
import { DocumentSourceViewer } from './shell/DocumentSourceViewer';
import type { ExecutionPlan, ExecutionReceipt, ExecutionSnapshot, WorkspaceAction, WorkspaceSpec, ActionType, NodeStatus, ExecutionNode, WorkspaceBinding } from '@eagle/contracts';
import { useActivityLog } from './shell/useActivityLog';
import { useSessions } from './shell/useSessions';
import { useMediaOps } from './shell/useMediaOps';
import { useAgentCopilot } from './shell/useAgentCopilot';
import { useVoiceControl } from './shell/useVoiceControl';
import { resolveTemplate, TEMPLATES, templateById, SALES_SAMPLE_NAME, SALES_SAMPLE_CSV, type WorkspaceTemplate } from './templates/registry';
import { BUSINESS_RECIPES, RECIPE_COUNT, RECIPE_FAMILIES, recipeById, rankBusinessRecipes, readinessFor, recipeHint, recipeObjective, isTabularRecipe, type BusinessRecipe, type CapabilityTier } from './templates/businessRecipes';

type Palette = 'auto' | 'carbon' | 'ivory' | 'midnight' | 'racing' | 'slate' | 'archive';
const DARK_PALETTES = new Set<Palette>(['carbon', 'midnight', 'racing', 'slate']);
const PALETTE_OPTIONS: Array<{ value: Palette; label: string }> = [
  { value: 'auto', label: 'Palette · auto' },
  { value: 'carbon', label: 'Carbon & Copper' },
  { value: 'ivory', label: 'Studio Ivory' },
  { value: 'midnight', label: 'Midnight & Champagne' },
  { value: 'racing', label: 'British Racing' },
  { value: 'slate', label: 'Nordic Slate' },
  { value: 'archive', label: 'Museum Archive' },
];
const AREAS = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'canvas', label: 'Canvas', Icon: IconGrid },
  { id: 'lens', label: 'Lens', Icon: IconLens },
  { id: 'vault', label: 'Vault', Icon: IconVault },
] as const;

/** Home proof montage — real studios, crossfading. */
const SHOTS = [
  { src: 'canvas.png', caption: 'A pricing studio — from one sentence' },
  { src: 'analytics.png', caption: 'Analytics — from a CSV drop' },
  { src: 'document.png', caption: 'Document studio — from a PDF' },
];

/** One-click recipes — fill the objective (sample data where useful). */
const RECIPES: Array<{ label: string; objective: string; sample?: 'pricing' | 'generic' }> = [
  { label: 'Pricing calculator', objective: 'Build an enterprise pricing calculator with a minimum margin of 25%', sample: 'pricing' },
  { label: 'Sales analytics from a CSV', objective: 'Analyze sales by region — totals, chart and ranking', sample: 'generic' },
  { label: 'Contract review from a PDF', objective: 'Review this contract: parties, term, payment and termination' },
];


async function probeModel(apiBase: string, key: string): Promise<'available' | 'rejected' | 'unreachable'> {
  try {
    const res = await fetch(`${apiBase}/fw/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: 'glm-5p3-flash', messages: [{ role: 'user', content: 'ping' }], max_tokens: 1 }),
    });
    if (res.ok) return 'available';
    if (res.status === 401 || res.status === 403) return 'rejected';
    return 'unreachable';
  } catch { return 'unreachable'; }
}

/**
 * Server-key probe — answers honestly whether THIS deployment serves models
 * AND STT without a BYOK bearer. Public deployments are BYOK-only (the proxy
 * never hands its env key to a visitor — apps/api resolveUpstreamKey with
 * SERVER_KEY_FALLBACK unset answers 503 here); only a dev/private deployment
 * that opted into the fallback answers 200. GET /fw/v1/models costs zero tokens.
 */
async function probeServer(apiBase: string): Promise<'available' | 'unavailable'> {
  try {
    const res = await fetch(`${apiBase}/fw/v1/models`);
    return res.ok ? 'available' : 'unavailable';
  } catch { return 'unavailable'; }
}


/** Map a typed ActionRequest (workspace-patch actionTypes) onto the ONE dispatcher's WorkspaceAction. */
function toWorkspaceAction(req: ActionRequest): WorkspaceAction | null {
  const a = req.arguments ?? {};
  switch (req.actionType) {
    case 'component.add': return a.component ? { type: 'component.add', component: structuredClone(a.component) as WorkspaceComponent } : null;
    case 'component.update': return a.componentId ? { type: 'component.update', componentId: String(a.componentId), props: (a.props ?? {}) as Record<string, unknown> } : null;
    case 'component.remove': return a.componentId ? { type: 'component.remove', componentId: String(a.componentId) } : null;
    case 'binding.update': return a.componentId && a.field && a.binding ? { type: 'binding.update', componentId: String(a.componentId), field: String(a.field), binding: structuredClone(a.binding) as WorkspaceBinding } : null;
    case 'node.add': return a.node ? { type: 'node.add', node: structuredClone(a.node) as ExecutionNode } : null;
    case 'node.update': return a.nodeId && a.node ? { type: 'node.update', nodeId: String(a.nodeId), node: structuredClone(a.node) as ExecutionNode } : null;
    case 'node.remove': return a.nodeId ? { type: 'node.remove', nodeId: String(a.nodeId) } : null;
    case 'constraint.add': return a.a && a.b ? { type: 'constraint.add', label: String(a.label ?? 'rule'), a: structuredClone(a.a) as WorkspaceBinding, b: structuredClone(a.b) as WorkspaceBinding } : null;
    case 'dataset.join': return a.csvB ? { type: 'dataset.join', csvB: String(a.csvB), kind: a.kind === 'left' ? 'left' : 'inner' } : null;
    default: return null;
  }
}

export default function App() {
  const {
    area, setArea, registry, world, setWorld, workspaceSpec, setWorkspaceSpec,
    receipt, setReceipt, inputs, setInputs, modelStatus, setModelStatus,
    plan, setPlan, setNodeStatus, nodeStatuses, executor, setPricingRows, setPricingCsvText, pricingRows, pricingCsvText,
    snapshot, commitSnapshot, markRunning, inputVersion, commitCandidateWorkspace,
    requestBuild, buildRequest, setDispatcher, dispatch,
  } = useEagle();

  const [objective, setObjective] = useState('Build an enterprise pricing calculator with a minimum margin of 25%');
  const [busy, setBusy] = useState(false);
  const { log, toasts, pushToast, addLog, addLogRef } = useActivityLog();
  const [firstRun, setFirstRun] = useState(() => !localStorage.getItem('eagleforge.seen'));
  const [keyPanel, setKeyPanel] = useState(false);
  const [kitPanel, setKitPanel] = useState(false);
  const [headerMenu, setHeaderMenu] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  /** Copilot width in px — dragged once, kept (PR-RESIZE). */
  const [copilotW, setCopilotW] = useState(() => { try { const n = Number(localStorage.getItem('eagleforge.copilotW')); return Number.isFinite(n) && n >= 280 && n <= 720 ? n : 320; } catch { return 320; } });
  /** Source-pane height for the document viewer (px) — dragged once, kept. */
  const [docViewH, setDocViewH] = useState(() => { try { const n = Number(localStorage.getItem('eagleforge.docViewH')); return Number.isFinite(n) && n >= 220 ? n : 560; } catch { return 560; } });
  /**
   * The document the CURRENT workspace was built from (PR-DOCVIEW) — keyed
   * by workspace id, so a restored or replaced studio never shows a stale
   * source. Null for every non-document studio.
   */
  const [docSource, setDocSource] = useState<{ file: File; kind: FileKind; workspaceId: string } | null>(null);
  /** The files behind the LAST multi-workspace drop — the options bar acts on these, never on a later drop. */
  const lastBatchFilesRef = useRef<Array<{ file: File; kind: string }>>([]);

  const [shotIdx, setShotIdx] = useState(0);
  const [traceOpen, setTraceOpen] = useState(() => { try { return localStorage.getItem('eagleforge.trace') === 'open'; } catch { return false; } }); // diagnostics sit behind the trace toggle — the conversation leads (the preference survives a reload)
  const [vaultTab, setVaultTab] = useState<'artifacts' | 'lab'>('artifacts');
  const [keyHelpOpen, setKeyHelpOpen] = useState(false);
  const [connectCardDismissed, setConnectCardDismissed] = useState(() => localStorage.getItem('eagleforge.hubcard') === '1');
  const [suggested, setSuggested] = useState<Array<{ label: string; run: () => void }>>([]);
  // Business recipes (Final Pack V2): the gallery, the launch sheet, and the
  // recipe the CURRENT workspace runs under (banner · Stage B hint · brief)
  const [recipesOpen, setRecipesOpen] = useState(false);
  const [recipeQuery, setRecipeQuery] = useState('');
  const [recipeFamily, setRecipeFamily] = useState('All families');
  const [pendingRecipeId, setPendingRecipeId] = useState<string | null>(null);
  const [activeRecipe, setActiveRecipe] = useState<BusinessRecipe | null>(null);
  /** True when the active recipe was launched over the SYNTHETIC sample — the banner says so, loudly. */
  const [recipeOnSample, setRecipeOnSample] = useState(false);
  /** A recipe waiting for the file picker's drop — the new workspace must keep it. */
  const queuedRecipeRef = useRef<BusinessRecipe | null>(null);

  /** Append result cards to the current workspace spec (media options land here). */
  const appendSpecCards = useCallback((cards: WorkspaceComponent[]) => {
    const prev = useEagle.getState().workspaceSpec;
    if (prev) setWorkspaceSpec({ ...prev, components: [...prev.components, ...cards] });
  }, [setWorkspaceSpec]);

  /** Build epoch — advances on EVERY workspace replacement; late callbacks compare against it. */
  const buildEpochRef = useRef(0);
  /** True once the user edits an input — a pending background recompose must not undo that. */
  const userTouchedRef = useRef(false);
  /**
   * Workspace REPLACEMENT guard (audit P0-02): every genuinely new build —
   * tabular, media, image, document, combined, restore — advances the epoch
   * (pending recomposes and late media ops from the previous workspace are
   * dropped), clears the user-edit latch (the new build IS the user's intent)
   * and revokes outstanding code-approval permits (they belong to the old
   * payload). Returns the new epoch for the caller's own late-callback checks.
   */
  const invalidatePending = useCallback((): number => {
    buildEpochRef.current += 1;
    userTouchedRef.current = false;
    revokeCodePermits();
    // The agent loop belongs to the workspace it started in: a replacement
    // STOPS it (the Stop button's own path). A late turn could neither execute
    // nor paint (owner guards) — but a visible stop is the honest outcome.
    if (!agentBuildRef.current) agentAbortHolder.current?.current?.abort();
    return buildEpochRef.current;
  }, []);
  const getBuildEpoch = useCallback((): number => buildEpochRef.current, []);
  /** AbortController ref of the running agent loop — wired once the copilot hook mounts. */
  const agentAbortHolder = useRef<{ current: AbortController | null } | null>(null);
  /** True while the agent's OWN compose runs — that build must not abort its own loop. */
  const agentBuildRef = useRef(false);
  /** The outcome of the last tabular compose — buildWorkspace keeps its `string | null` contract for existing callers. */
  const lastComposeRef = useRef<ComposeOutcome>({ ok: false, reason: 'no-dataset', summary: 'no compose has run yet' });
  /** The business recipe the current workspace was launched with (null = a native studio). */
  const activeRecipeRef = useRef<{ id: string } | null>(null);

  /**
   * VERIFIED FACT (audit P1 — provenance). After a published run the KERNEL
   * records what was computed, by which run, over which dataset. This is the
   * only path that marks a fact `verified`; model-stated facts stay drafts.
   * One current verified fact per studio (subject) — not one per slider move.
   */
  const recordVerifiedFact = useCallback((title: string, snap: ExecutionSnapshot, datasetText?: string) => {
    const st = useEagle.getState();
    const nums: string[] = [];
    for (const [id, out] of Object.entries(snap.outputs ?? {})) {
      const o = (out ?? null) as { value?: unknown; rows?: unknown[] } | null;
      if (o && typeof o.value === 'number' && Number.isFinite(o.value)) nums.push(`${id} ${Math.round(o.value * 100) / 100}`);
      else if (o && Array.isArray(o.rows)) nums.push(`${id} ${o.rows.length} rows`);
      if (nums.length >= 4) break;
    }
    const inputs = Object.entries(snap.inputs ?? {}).filter(([, v]) => typeof v === 'number').slice(0, 3).map(([k, v]) => `${k} ${v}`);
    const text = `${title}: run ${snap.runId.slice(0, 8)} · execution ${snap.executionVerified ? 'verified' : 'incomplete'} · business ${snap.businessVerification}${inputs.length ? ` · ${inputs.join(' · ')}` : ''}${nums.length ? ` · ${nums.join(' · ')}` : ''}`;
    void saveFact(st.world.workspaceId, 'result', text, { verified: snap.executionVerified, runId: snap.runId, datasetHash: datasetText ? datasetFingerprint(datasetText) : undefined, subject: title });
  }, []);

  /**
   * Mint a NEW workspace (+ chat) for a freshly ingested source. The previous
   * workspace keeps its own facts, transcript and DuckDB tables — reachable
   * through its saved session, invisible to the new one (audit P1 — identity).
   * `keepRecipe` is set only while a recipe launch is waiting for this source.
   */
  const mintWorkspace = useCallback((keepRecipe = false): { workspaceId: string; sessionId: string } => {
    if (!keepRecipe) {
      activeRecipeRef.current = null; // a native build leaves the recipe context
      queuedRecipeRef.current = null;
      setActiveRecipe(null);
      setRecipeOnSample(false);
    }
    useEagle.getState().newWorkspace();
    const w = useEagle.getState().world;
    setDuckDBWorkspace(w.workspaceId); // registrations from here on belong to the new workspace
    return { workspaceId: w.workspaceId, sessionId: w.sessionId };
  }, []);
  // the DuckDB scope follows the live workspace id (restore, new chat, new data)
  useEffect(() => { setDuckDBWorkspace(world.workspaceId); }, [world.workspaceId]);

  // Media operations — local DSP / gateway ops for audio, video and image studios.
  const {
    mediaFile, setMediaFile, mediaFileRef, mediaBusy, setMediaBusy,
    lastImageFile, visionBusy, setVisionBusy, visionBullets, setVisionBullets, lastModelCall,
    runVoiceProfile, runLoudness, runSpectrogram, runTranscribe, runClip,
    runImageCompare, sampleFrames, runContactSheet, runDescribeFrames, runVisionDescribe,
  } = useMediaOps({ appendSpecCards, addLog, setKeyPanel, setSuggested, getBuildEpoch });
  const jobsList = useJobs();
  const eventList = useEvents();
  const [layoutMode, setLayoutModeState] = useState<'liquid' | 'workstation' | 'focus'>(() => {
    // WORKSTATION IS THE DEFAULT — every studio, every device. A stored
    // choice is honoured; a stored 'liquid' from before this switch is
    // migrated once (flagged) so nobody is stranded on the old default,
    // and an explicit later choice is always kept.
    try {
      const stored = localStorage.getItem('eagleforge.mode') as 'liquid' | 'workstation' | 'focus' | null;
      if (stored === 'liquid' && !localStorage.getItem('eagleforge.mode.v2')) {
        localStorage.setItem('eagleforge.mode', 'workstation');
        localStorage.setItem('eagleforge.mode.v2', '1');
        return 'workstation';
      }
      return stored ?? 'workstation';
    } catch { return 'workstation'; }
  });

  // Copilot placement (all class strings literal — Tailwind scans source):
  // liquid → slide-over below xl, docked at xl · workstation (dense pro
  // surface) → slide-over below lg, docked at lg · focus → hidden.
  const copilotAsideCls = layoutMode === 'focus'
    ? 'hidden'
    : `max-w-[85vw] shrink-0 fixed inset-y-2 right-2 z-40 transition-transform duration-300 ${
        copilotOpen
          ? layoutMode === 'workstation' ? 'translate-x-0 max-lg:visible' : 'translate-x-0 max-xl:visible'
          : layoutMode === 'workstation' ? 'translate-x-[110%] max-lg:invisible' : 'translate-x-[110%] max-xl:invisible'
      } ${
        layoutMode === 'workstation'
          ? 'lg:sticky lg:top-[4.5rem] lg:inset-y-auto lg:right-auto lg:max-w-none lg:translate-x-0 lg:visible'
          : 'xl:sticky xl:top-[4.5rem] xl:inset-y-auto xl:right-auto xl:max-w-none xl:translate-x-0 xl:visible'
      }`;
  // the copilot is a chat: a fixed-height column — header, conversation, composer
  const copilotInnerCls = layoutMode === 'workstation'
    ? 'eagle-card flex h-full flex-col overflow-hidden'
    : 'eagle-card flex h-full flex-col overflow-hidden';
  const copilotFabCls = layoutMode === 'workstation' ? 'eagle-btn eagle-btn-primary fixed bottom-24 right-4 z-30 shadow-lg lg:hidden' : 'eagle-btn eagle-btn-primary fixed bottom-24 right-4 z-30 shadow-lg xl:hidden';
  const copilotBackdropCls = layoutMode === 'workstation' ? 'fixed inset-0 z-30 bg-black/20 backdrop-blur-[2px] lg:hidden' : 'fixed inset-0 z-30 bg-black/20 backdrop-blur-[2px] xl:hidden';
  const copilotCloseCls = layoutMode === 'workstation' ? 'eagle-chip px-2 lg:hidden' : 'eagle-chip px-2 xl:hidden';
  const setLayoutMode = (m: 'liquid' | 'workstation' | 'focus') => { setLayoutModeState(m); try { localStorage.setItem('eagleforge.mode', m); localStorage.setItem('eagleforge.mode.v2', '1'); } catch { /* ignore */ } };
  /** Server-held key state — a lazy probe decides honestly whether THIS deployment serves (models + STT) without BYOK. */
  const serverModelRef = useRef(false);
  const serverProbeRef = useRef<Promise<boolean> | null>(null);
  const [serverModel, setServerModel] = useState(false);
  /** Probe ONCE per session — only where a decision needs it (chips, copilot), never at boot. */
  const ensureServerProbe = useCallback((): Promise<boolean> => {
    if (serverModelRef.current) return Promise.resolve(true);
    serverProbeRef.current ??= probeServer(routerConfig.apiBase).then((r) => {
      if (r === 'available') {
        serverModelRef.current = true;
        setServerModel(true);
        setModelStatus('available');
        addLogRef.current?.('ℹ deployment serves models + STT with its server-held key');
        return true;
      }
      return false;
    });
    return serverProbeRef.current;
  }, [setModelStatus]);
  // One idle-deferred zero-token probe: boot itself stays network-free, but the header pill must
  // never claim off on a deployment that serves models with its own key.
  useEffect(() => {
    const id = window.setTimeout(() => { void ensureServerProbe(); }, 1500);
    return () => window.clearTimeout(id);
  }, [ensureServerProbe]);
  /** ONE key-class resolver — compose, the copilot loop and the capability chips all read the same truth. */
  const currentKeys = useCallback((): KeyContext => ({
    hasModelKey: modelStatus === 'available' || !!routerConfig.fireworksKey || serverModel || serverModelRef.current,
    hasFireworksKey: (fwUsableProvider(routerConfig.provider) && !!routerConfig.fireworksKey) || serverModel || serverModelRef.current,
  }), [modelStatus, serverModel]);
  const ingestedKindsRef = useRef<FileKind[]>([]); // FEAS-02 — availability ground truth for the compose packet
  const [tableCtx, setTableCtx] = useState<{ csvText: string; groupBy: string; valueColumn: string } | null>(null);
  const [dropBrief, setDropBrief] = useState<DropBrief | null>(null);
  // cross-component selection (Phase 2) — table rows / chart bars publish here
  const [selection, setSelection] = useState<WorkspaceSelection | null>(null);
  const [memoryTick, setMemoryTick] = useState(0); // MEMORY-01/02 — Vault rows re-read on revoke
  const [captureStream, setCaptureStream] = useState<MediaStream | null>(null);
  const [capturing, setCapturing] = useState(false);
  const onSelect = useCallback((componentId: string, key?: string, value?: unknown) => {
    const sel: WorkspaceSelection = { componentId, key, value, at: new Date().toISOString() };
    setSelection(sel);
    events.emit(key !== undefined ? 'dataset.selected' : 'ui.selection.changed', evCtx(), { componentId, key }, 'user');
  }, []);
  useEffect(() => {
    const t = setInterval(() => setShotIdx((i) => (i + 1) % SHOTS.length), 4200);
    return () => clearInterval(t);
  }, []);
  const [modelSettingsUi, setModelSettingsUi] = useState<ModelSettings>(() => loadSettings());
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>(() => (localStorage.getItem('eagleforge.theme') as 'light' | 'dark' | 'auto') || 'auto');
  /** Palette — the Final Pack's sets. Dark: carbon (default) · midnight · racing · slate. Light: ivory (default) · archive. */
  const [palette, setPaletteState] = useState<Palette>(() => (localStorage.getItem('eagleforge.palette') as Palette) || 'auto');
  const setPalette = (p: Palette) => {
    setPaletteState(p);
    // a palette that exists in one scheme only pulls the theme along with it
    if (p !== 'auto') setTheme(DARK_PALETTES.has(p) ? 'dark' : 'light');
  };
  useEffect(() => {
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', apply);
    localStorage.setItem('eagleforge.theme', theme);
    return () => mq.removeEventListener?.('change', apply);
  }, [theme]);
  useEffect(() => {
    // auto follows the scheme: dark = Carbon & Copper, light = Studio Ivory (the token defaults)
    if (palette === 'auto') delete document.documentElement.dataset.palette;
    else document.documentElement.dataset.palette = palette;
    try { localStorage.setItem('eagleforge.palette', palette); } catch { }
  }, [palette, theme]);
  const lastNodeOutputs = useRef(new Map<string, unknown>()); // staging only — renderer reads the snapshot
  const revisionRef = useRef(0);
  /** Live event envelope — reads the kernel store at emit time, never stale. */
  const evCtx = () => {
    const s = useEagle.getState();
    return { workspaceId: s.world.workspaceId, sessionId: s.world.sessionId, inputVersion: s.inputVersion, workspaceRevision: revisionRef.current };
  };

  useMemo(() => {
    registry.registerBuiltins();
    // File resolver for agent-issued capability calls: `fileRef` → the ACTIVE media.
    const resolveActiveMedia = (ref?: string): File | null => (!ref || ref === 'active' ? mediaFileRef.current : null);
    registry.register(sqlCapability);
    registry.register(tableCreateCap);
    registry.register(tablesListCap);
    registry.register(makeTranscribeCap(resolveActiveMedia));
    registry.register(makeLocalTranscribeCap(resolveActiveMedia));
    registry.register(makeSpectrogramCap(resolveActiveMedia));
    registry.register(makeTtsCap());
    registry.register(codeRunCap);
    // Audio/video/document caps registered with the file resolver — the agent
    // passes `fileRef: 'active'`; the DAG executor still passes raw `file`
    // literals (file wins in resolveMediaFile). Both surfaces, one manifest.
    for (const cap of agentAudioCaps(resolveActiveMedia)) registry.register(cap);
    for (const cap of agentDocumentCaps(resolveActiveMedia)) registry.register(cap);
    registry.register(searchCap);
    registry.register(joinCap);
    registry.register(mortarCapabilitiesCap);
    // Kit embed — the one capability that reaches every EagleKit tool without
    // a headless host, through the same-origin bridge (allowlist-checked).
    registry.register(kitEmbedCap((id) => registry.get(id), resolveActiveMedia));
    // JellyKit JIT — the EagleKit vocabulary registers on idle (never blocks boot)
    void import('./lib/jellykit/jit').then(({ ensureJellykitTools }) => ensureJellykitTools((cap) => registry.register(cap), (id) => !!registry.get(id), resolveActiveMedia).then((counts) => {
      (window as unknown as Record<string, unknown>).__eagleforgeJellykit = counts;
    }));
  }, [registry]);

    void (window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 800)))(() => {
      warmDuckDB();
      void loadCatalog();
      void import(/* @vite-ignore */ (PSP_URL as string)).catch(() => undefined); // pre-warm the pivot module at boot
    });
  useEffect(() => {
    void (async () => {
      const keys = await loadProviderKeys();
      const settings = loadSettings();
      const key = keys[settings.activeSlot];
      setByokKey(key);
      routerConfig.provider = settings.activeSlot;
      routerConfig.modelOverride = settings.mode === 'pinned' ? settings.pinnedModel : undefined;
      setModelSettingsUi(settings);
      if (key) {
        const r = await probeModel(routerConfig.apiBase, key);
        setModelStatus(r === 'available' ? 'available' : 'unavailable');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Session persistence — save/restore/remove + activity heatmap (shell hook).
  const { sessions, setSessions, persist, removeSession, restoreSession, heatmap } = useSessions({ lastNodeOutputs, addLog, onWorkspaceReplaced: invalidatePending });

  const ingest = useCallback(async (name: string, text: string, keepRecipe = false) => {
    setBusy(true);
    try {
      addLog(`ingesting ${name}…`);
      const { rows, summary } = await ingestCsv(name, text, registry);
      setPricingRows(rows);
      setPricingCsvText(text);
      addLog(`✓ ${summary}`);
      // a NEW dataset is a NEW workspace (and chat) — the previous dataset's
      // facts, transcript and tables stay with its own session, never leak here
      mintWorkspace(keepRecipe);
      setWorld({
        artifacts: [{ id: crypto.randomUUID(), kind: 'table', name, byteSize: new Blob([text]).size }],
        availableCapabilities: registry.all().map((c) => c.id),
      });
    } finally {
      setBusy(false);
    }
  }, [registry, setWorld, addLog, setPricingRows, setPricingCsvText, mintWorkspace]);

  const buildMedia = useCallback(async (file: File, kind: 'audio' | 'video', keepRecipe = false) => {
    setMediaFile(file);
    addLog(`ingesting ${kind}: ${file.name} (${Math.round(file.size / 1024)} KB)…`);
    const capId = kind === 'audio' ? 'jellykit.audio.analyze.v1' : 'eagle.media.video.inspect.v1';
    invalidatePending();
    revisionRef.current += 1;
    const plan: ExecutionPlan = {
      planId: crypto.randomUUID(),
      workspaceId: kind === 'audio' ? 'audio-studio' : 'video-inspector',
      revision: revisionRef.current,
      inputs: {},
      nodes: [{
        id: kind === 'audio' ? 'analyze' : 'inspect',
        capabilityId: capId,
        dependencies: [], validators: [],
        input: { file: { source: 'literal', value: file } },
        timeoutMs: 60000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false,
      }],
      createdAt: new Date().toISOString(),
    };
    const spec: WorkspaceSpec = kind === 'audio'
      ? {
          schema: 'eagle.workspace.v1', revision: plan.revision, title: 'Audio Studio',
          layout: { type: 'grid', columns: 12 },
          components: [
            { id: 'wave', type: 'waveform', span: 12, props: { label: file.name }, bindings: { value: { source: 'node', ref: 'node.analyze.output.peaks' } } },
            { id: 'duration', type: 'metric', span: 4, props: { label: 'Duration (s)', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.analyze.output.meta.durationSec' } } },
            { id: 'channels', type: 'badge', span: 4, props: { label: 'Channels' }, bindings: { value: { source: 'node', ref: 'node.analyze.output.meta.channels' } } },
            { id: 'sampleRate', type: 'metric', span: 4, props: { label: 'Sample rate (Hz)', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.analyze.output.meta.sampleRate' } } },
            { id: 'export', type: 'export', span: 12, props: { label: 'Export inspection (JSON)' } },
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
    setInputs({});
    mintWorkspace(keepRecipe); // a media studio is its own workspace (+ chat)
    setWorld({ artifacts: [{ id: crypto.randomUUID(), kind, name: file.name, byteSize: file.size }] });
    setArea('canvas');
    const runId = crypto.randomUUID();
    const inputVersion = useEagle.getState().inputVersion;
    markRunning({ workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId, status: 'running', inputs: {}, outputs: useEagle.getState().snapshot?.outputs ?? {}, nodeStatuses: {}, executionVerified: false, businessVerification: 'unknown', validationResults: [], cachedNodes: [], startedAt: Date.now() });
    const staging = new Map<string, unknown>(); // run-local — never the shared map
    const receipt = await executor.run(plan, registry, { file }, {
      credentials: byokCredentials(routerConfig),
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) staging.set(id, result.output);
      },
    });
    const mediaSnap: ExecutionSnapshot = {
      workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
      status: receipt.verified ? 'completed' : 'failed',
      inputs: {}, outputs: Object.fromEntries(staging),
      nodeStatuses: Object.fromEntries(receipt.nodes.map((n) => [n.nodeId, n.status])),
      executionVerified: receipt.verified, businessVerification: 'not-applicable',
      validationResults: receipt.nodes.flatMap((n) => n.validation),
      cachedNodes: receipt.nodes.filter((n) => n.cached).map((n) => n.nodeId),
      tables: (await listTables().catch(() => [])).map((t) => t.name),
      startedAt: Date.now(), completedAt: Date.now(),
    };
    const published = commitSnapshot(mediaSnap);
    if (!published) { addLog('⏳ stale run discarded (a newer workspace took over) — nothing overwritten'); return null; }
    lastNodeOutputs.current = staging;
    setReceipt({ ...receipt, businessVerified: true });
    recordVerifiedFact(spec.title, mediaSnap);
    addLog(`${receipt.verified ? '✓' : '⚠'} ${kind} workspace ready — processed locally, nothing uploaded`);
    return await persist(spec, mediaSnap, receipt, `${spec.title} · ${file.name}`);
  }, [registry, executor, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, setNodeStatus, setWorld, addLog, persist, markRunning, commitSnapshot]);

  const buildImageStudio = useCallback(async (file: File, keepRecipe = false) => {
    lastImageFile.current = file;
    setVisionBullets(null);
    addLog(`ingesting image: ${file.name} (${Math.round(file.size / 1024)} KB)…`);
    invalidatePending();
    revisionRef.current += 1;
    const plan: ExecutionPlan = {
      planId: crypto.randomUUID(), workspaceId: 'image-studio', revision: revisionRef.current,
      inputs: {},
      nodes: [{
        id: 'compress', capabilityId: 'jellykit.image.compress.v1',
        dependencies: [], validators: [],
        input: { file: { source: 'literal', value: file }, quality: { source: 'literal', value: 0.7 }, maxWidth: { source: 'literal', value: 1600 } },
        timeoutMs: 30000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false,
      }],
      createdAt: new Date().toISOString(),
    };
    const spec: WorkspaceSpec = {
      schema: 'eagle.workspace.v1', revision: plan.revision, title: 'Image Studio',
      layout: { type: 'grid', columns: 12 },
      components: [
        // media archetype (Final Pack): the artifact leads full-width, the measures join in one row, export closes
        { id: 'preview', type: 'image', span: 12, props: { label: `Compressed · ${file.name}` }, bindings: { value: { source: 'node', ref: 'node.compress.output.url' } } },
        { id: 'origBytes', type: 'metric', span: 4, props: { label: 'Original size (KB)', format: 'default' }, bindings: { value: { source: 'input', ref: 'originalKb' } } },
        { id: 'newBytes', type: 'metric', span: 4, props: { label: 'Compressed size (bytes)', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.compress.output.bytes' } } },
        { id: 'dims', type: 'badge', span: 4, props: { label: 'Dimensions' }, bindings: { value: { source: 'node', ref: 'node.compress.output.width' } } },
        { id: 'export', type: 'export', span: 12, props: { label: 'Export result (JSON)' } },
      ],
    };
    setPlan(plan);
    setWorkspaceSpec(spec);
    setInputs({ originalKb: Math.round(file.size / 1024) });
    mintWorkspace(keepRecipe); // an image studio is its own workspace (+ chat)
    setWorld({ artifacts: [{ id: crypto.randomUUID(), kind: 'image', name: file.name, byteSize: file.size }] });
    setArea('canvas');
    const runId = crypto.randomUUID();
    const inputVersion = useEagle.getState().inputVersion;
    markRunning({ workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId, status: 'running', inputs: {}, outputs: useEagle.getState().snapshot?.outputs ?? {}, nodeStatuses: {}, executionVerified: false, businessVerification: 'unknown', validationResults: [], cachedNodes: [], startedAt: Date.now() });
    const staging = new Map<string, unknown>(); // run-local — never the shared map
    const receipt = await executor.run(plan, registry, {}, {
      credentials: byokCredentials(routerConfig),
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) staging.set(id, result.output);
      },
    });
    const mediaSnap: ExecutionSnapshot = {
      workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
      status: receipt.verified ? 'completed' : 'failed',
      inputs: {}, outputs: Object.fromEntries(staging),
      nodeStatuses: Object.fromEntries(receipt.nodes.map((n) => [n.nodeId, n.status])),
      executionVerified: receipt.verified, businessVerification: 'not-applicable',
      validationResults: receipt.nodes.flatMap((n) => n.validation),
      cachedNodes: receipt.nodes.filter((n) => n.cached).map((n) => n.nodeId),
      tables: (await listTables().catch(() => [])).map((t) => t.name),
      startedAt: Date.now(), completedAt: Date.now(),
    };
    const published = commitSnapshot(mediaSnap);
    if (!published) { addLog('⏳ stale run discarded (a newer workspace took over) — nothing overwritten'); return null; }
    lastNodeOutputs.current = staging;
    setReceipt({ ...receipt, businessVerified: true });
    recordVerifiedFact(spec.title, mediaSnap);
    addLog(`${receipt.verified ? '✓' : '⚠'} image studio ready — compressed locally, nothing uploaded`);
    return await persist(spec, mediaSnap, receipt, `${spec.title} · ${file.name}`);
  }, [registry, executor, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, setNodeStatus, setWorld, addLog, persist, markRunning, commitSnapshot]);

  /**
   * FLOW — the flagship: mixed drops become ONE linked workstation. Every
   * family contributes nodes to a single plan; the executor runs them in one
   * CAS-guarded snapshot; cards carry region hints so Workstation mode docks
   * them (media main, controls left, export bottom).
   */
  const buildCombinedStudio = useCallback(async (items: Array<{ file: File; kind: string }>, keepRecipe = false) => {
    if (!items.length) return;
    setBusy(true);
    const jobC = jobs.begin(`Combined workstation — ${items.length} sources`, 'kernel');
    try {
      events.newCorrelation();
      invalidatePending();
      revisionRef.current += 1;
      mintWorkspace(keepRecipe); // the combined workstation is its own workspace (+ chat)
      const nodes: ExecutionPlan['nodes'] = [];
      const components: WorkspaceComponent[] = [];
      const pick = (pred: (k: string) => boolean) => items.find((i) => pred(i.kind));

      const audio = pick((k) => k === 'audio');
      if (audio) {
        nodes.push({ id: 'audio_peaks', capabilityId: 'jellykit.audio.analyze.v1', dependencies: [], validators: [], input: { file: { source: 'literal', value: audio.file } }, timeoutMs: 30000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false });
        components.push(
          { id: 'c_waveform', type: 'waveform', span: 12, props: { label: `Waveform — ${audio.file.name} (local DSP)` }, bindings: { value: { source: 'node', ref: 'node.audio_peaks.output.peaks' } } },
          { id: 'c_audio_meta', type: 'badge', span: 6, props: { label: 'Audio · duration (s)', region: 'left' }, bindings: { value: { source: 'node', ref: 'node.audio_peaks.output.meta.durationSec' } } },
        );
      }
      const video = pick((k) => k === 'video');
      if (video) {
        nodes.push({ id: 'video_inspect', capabilityId: 'eagle.media.video.inspect.v1', dependencies: [], validators: [], input: { file: { source: 'literal', value: video.file } }, timeoutMs: 45000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false });
        components.push({ id: 'c_video', type: 'videoinspector', span: 6, props: { label: `Frames — ${video.file.name} (local)` }, bindings: { value: { source: 'node', ref: 'node.video_inspect.output' } } });
      }
      const image = pick((k) => k === 'image');
      if (image) {
        nodes.push({ id: 'image_compress', capabilityId: 'jellykit.image.compress.v1', dependencies: [], validators: [], input: { file: { source: 'literal', value: image.file }, quality: { source: 'literal', value: 0.75 }, maxWidth: { source: 'literal', value: 1400 } }, timeoutMs: 30000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false });
        components.push(
          { id: 'c_image', type: 'image', span: 6, props: { label: `Preview — ${image.file.name}` }, bindings: { value: { source: 'node', ref: 'node.image_compress.output.url' } } },
          { id: 'c_image_bytes', type: 'metric', span: 3, props: { label: 'Image (bytes)', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.image_compress.output.bytes' } } },
        );
      }
      const doc = pick((k) => isDocumentKind(k as FileKind));
      if (doc) {
        nodes.push({ id: 'doc_extract', capabilityId: 'eagle.document.extract.v1', dependencies: [], validators: [], input: { file: { source: 'literal', value: doc.file } }, timeoutMs: 45000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false });
        components.push({ id: 'c_doc', type: 'table', span: 6, props: { label: `Document — ${doc.file.name} (pages, local extraction)`, maxRows: 6 }, bindings: { value: { source: 'node', ref: 'node.doc_extract.output.pages' } } });
      }
      const sheet = pick((k) => ['xlsx', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'parquet'].includes(k));
      if (sheet) {
        nodes.push({ id: 'table_import', capabilityId: 'eagle.data.import_table.v1', dependencies: [], validators: [], input: { file: { source: 'literal', value: sheet.file } }, timeoutMs: 30000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false });
        components.push({ id: 'c_sheet', type: 'table', span: 6, props: { label: `Table — ${sheet.file.name} (local parse)`, maxRows: 8 }, bindings: { value: { source: 'node', ref: 'node.table_import.output.rows' } } });
      }
      const csv = pick((k) => k === 'csv' || k === 'tsv');
      if (csv) {
        components.push({ id: 'c_csv_note', type: 'text', span: 12, props: { label: 'CSV — SQL lives in its Analytics studio', text: `${csv.file.name} stays in its Analytics studio (batch bar above) — chart it, aggregate it, and ⚭-join it there. This card keeps the combined view honest about where SQL runs.` } });
      }
      components.push({ id: 'c_export', type: 'export', span: 12, props: { label: 'Export combined artifact (JSON)', region: 'bottom' } });

      if (!nodes.length) { addLog('⚠ nothing executable in this drop — build each studio from the batch bar'); jobs.done(jobC, 'no executable nodes'); setBusy(false); return; }

      const plan: ExecutionPlan = { planId: crypto.randomUUID(), workspaceId: 'combined-studio', revision: revisionRef.current, inputs: {}, nodes, createdAt: new Date().toISOString() };
      const spec: WorkspaceSpec = { schema: 'eagle.workspace.v1', revision: plan.revision, title: `Combined Workstation — ${items.length} sources`, layout: { type: 'grid', columns: 12 }, components };
      setPlan(plan);
      setWorkspaceSpec(spec);
      setInputs({});
      setWorld({ artifacts: items.map((i) => ({ id: crypto.randomUUID(), kind: i.kind, name: i.file.name, byteSize: i.file.size })) });
      setArea('canvas');
      events.emit('dataset.loaded', { workspaceId: 'combined-studio', sessionId: useEagle.getState().world.sessionId, inputVersion: useEagle.getState().inputVersion, workspaceRevision: revisionRef.current }, { sources: items.length }, 'kernel');
      const runId = crypto.randomUUID();
      const inputVersion = useEagle.getState().inputVersion;
      markRunning({ workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId, status: 'running', inputs: {}, outputs: useEagle.getState().snapshot?.outputs ?? {}, nodeStatuses: {}, executionVerified: false, businessVerification: 'unknown', validationResults: [], cachedNodes: [], startedAt: Date.now() });
      const staging = new Map<string, unknown>(); // run-local — never the shared map
    const receipt = await executor.run(plan, registry, {}, {
        credentials: byokCredentials(routerConfig),
        onNodeStatus: (id, status, result) => {
          setNodeStatus(id, status);
          if (result?.output !== undefined) staging.set(id, result.output);
        },
      });
      const combinedSnap: ExecutionSnapshot = {
        workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
        status: receipt.verified ? 'completed' : 'failed',
        inputs: {}, outputs: Object.fromEntries(staging),
        nodeStatuses: Object.fromEntries(receipt.nodes.map((n) => [n.nodeId, n.status])),
        executionVerified: receipt.verified, businessVerification: 'not-applicable',
        validationResults: receipt.nodes.flatMap((n) => n.validation),
        cachedNodes: receipt.nodes.filter((n) => n.cached).map((n) => n.nodeId),
        tables: (await listTables().catch(() => [])).map((t) => t.name),
        startedAt: Date.now(), completedAt: Date.now(),
      };
      const published = commitSnapshot(combinedSnap);
      if (!published) { addLog('⏳ stale run discarded (a newer workspace took over) — nothing overwritten'); jobs.supersede(jobC, 'a newer workspace took over'); setBusy(false); return null; }
      lastNodeOutputs.current = staging;
      setReceipt({ ...receipt, businessVerified: true });
      events.emit('workspace.committed', { workspaceId: 'combined-studio', sessionId: useEagle.getState().world.sessionId, inputVersion: useEagle.getState().inputVersion, workspaceRevision: revisionRef.current }, { sources: items.length, nodes: nodes.length }, 'kernel');
      remember(useEagle.getState().world.sessionId, 'compose', `combined workstation — ${items.length} sources, ${nodes.length} nodes`);
      recordVerifiedFact(spec.title, combinedSnap);
      jobs.done(jobC, `${receipt.verified ? 'verified' : 'partial'} · ${nodes.length} nodes`);
      addLog(`${receipt.verified ? '✓' : '⚠'} combined workstation — ${items.length} sources in one snapshot, all local`);
      return await persist(spec, combinedSnap, receipt, `${spec.title}`);
    } catch (e) {
      jobs.fail(jobC, (e as Error).message);
      addLog(`⚠ combined studio failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }, [registry, executor, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, setNodeStatus, addLog, persist, markRunning, commitSnapshot, setBusy]);

  /**
   * Document Studio — PDF/DOCX extracted locally (pdf.js/mammoth), pages also
   * registered as a DuckDB dataset so the text is SQL-searchable.
   */
  const buildDocumentStudio = useCallback(async (file: File, keepRecipe = false) => {
    addLog(`ingesting document: ${file.name} (${Math.round(file.size / 1024)} KB)…`);
    invalidatePending();
    revisionRef.current += 1;
    const plan: ExecutionPlan = {
      planId: crypto.randomUUID(),
      workspaceId: 'document-studio',
      revision: revisionRef.current,
      inputs: {},
      nodes: [{
        id: 'extract',
        capabilityId: 'eagle.document.extract.v1',
        dependencies: [], validators: [],
        input: { file: { source: 'literal', value: file } },
        timeoutMs: 60000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false,
      }],
      createdAt: new Date().toISOString(),
    };
    const spec: WorkspaceSpec = {
      schema: 'eagle.workspace.v1', revision: plan.revision, title: 'Document Studio',
      layout: { type: 'grid', columns: 12 },
      components: [
        // documents archetype (Final Pack): source -> measures -> passages -> verification -> export
        { id: 'docname', type: 'text', span: 12, props: { label: file.name, text: `${file.name} — extracted locally, nothing uploaded` }, bindings: {} },
        { id: 'pages', type: 'metric', span: 4, props: { label: 'Pages / blocks', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.extract.output.meta.pages' } } },
        { id: 'words', type: 'metric', span: 4, props: { label: 'Words', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.extract.output.meta.words' } } },
        { id: 'chars', type: 'metric', span: 4, props: { label: 'Characters', format: 'default' }, bindings: { value: { source: 'node', ref: 'node.extract.output.meta.chars' } } },
        { id: 'pagelist', type: 'table', span: 12, props: { label: 'Extracted text (per page)', maxRows: 12 }, bindings: { value: { source: 'node', ref: 'node.extract.output.pages' } } },
        { id: 'trust', type: 'trustgauge', span: 12, props: { label: 'Verification' }, bindings: {} },
        { id: 'export', type: 'export', span: 12, props: { label: 'Export extracted text (JSON)' } },
      ],
    };
    setPlan(plan);
    setWorkspaceSpec(spec);
    setInputs({});
    const { workspaceId: docWsId } = mintWorkspace(keepRecipe); // a document studio is its own workspace (+ chat)
    // the source document goes on stage (PR-DOCVIEW) — keyed to THIS workspace, so a later drop can never leave a stale source behind
    void detectKind(file).then((k) => setDocSource((prev) => (useEagle.getState().world.workspaceId === docWsId ? { file, kind: k, workspaceId: docWsId } : prev))).catch(() => { /* the extracted text below is complete on its own */ });
    setWorld({ artifacts: [{ id: crypto.randomUUID(), kind: 'document', name: file.name, byteSize: file.size }] });
    setArea('canvas');
    const runId = crypto.randomUUID();
    const inputVersion = useEagle.getState().inputVersion;
    markRunning({ workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId, status: 'running', inputs: {}, outputs: useEagle.getState().snapshot?.outputs ?? {}, nodeStatuses: {}, executionVerified: false, businessVerification: 'unknown', validationResults: [], cachedNodes: [], startedAt: Date.now() });
    const staging = new Map<string, unknown>(); // run-local — never the shared map
    const receipt = await executor.run(plan, registry, { file }, {
      credentials: byokCredentials(routerConfig),
      onNodeStatus: (id, status, result) => {
        setNodeStatus(id, status);
        if (result?.output !== undefined) staging.set(id, result.output);
      },
    });
    // register the extracted pages as a DuckDB dataset — full-text SQL over `t`
    const extractOut = staging.get('extract') as { pages?: Array<{ page: number; text: string }>; meta?: { pages?: number; words?: number; chars?: number } } | undefined;
    const pages = extractOut?.pages ?? [];
    if (pages.length) {
      try {
        const { name } = await registerDataset(pagesToCsv(pages));
        addLog(`✓ searchable as table \`${name}\` — try: SELECT page, text FROM t WHERE text ILIKE '%keyword%'`);
      } catch (e) {
        addLog(`⚠ SQL registration skipped: ${(e as Error).message}`);
      }
    }
    // ── email: header badges for .eml drops (deterministic, instant) ──
    if (/\.eml$/i.test(file.name) && pages.length) {
      const head = pages[0]?.text ?? '';
      const from = /From:\s*([^\n]+)/i.exec(head)?.[1]?.trim();
      const subject = /Subject:\s*([^\n]+)/i.exec(head)?.[1]?.trim();
      const date = /Date:\s*([^\n]+)/i.exec(head)?.[1]?.trim();
      const bits = [from && `From ${from}`, date, subject].filter(Boolean) as string[];
      if (bits.length) {
        setWorkspaceSpec({ ...spec, components: [{ id: 'eml-headers', type: 'badge', span: 12, props: { label: 'Email' }, bindings: { value: { source: 'literal', value: bits.join(' · ') } } } as WorkspaceComponent, ...spec.components] });
        addLog('✓ email headers extracted');
      }
    }

    // commit FIRST (stage-A doctrine): the extracted studio is live and verified
    // before any model read — a late or failed read never withholds it.
    const docSnap: ExecutionSnapshot = {
      workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
      status: receipt.verified ? 'completed' : 'failed',
      inputs: {}, outputs: Object.fromEntries(staging),
      nodeStatuses: Object.fromEntries(receipt.nodes.map((n) => [n.nodeId, n.status])),
      executionVerified: receipt.verified, businessVerification: 'not-applicable',
      validationResults: receipt.nodes.flatMap((n) => n.validation),
      cachedNodes: receipt.nodes.filter((n) => n.cached).map((n) => n.nodeId),
      tables: (await listTables().catch(() => [])).map((t) => t.name),
      startedAt: Date.now(), completedAt: Date.now(),
    };
    const published = commitSnapshot(docSnap);
    if (!published) { addLog('⏳ stale run discarded (a newer workspace took over) — nothing overwritten'); return null; }
    lastNodeOutputs.current = staging;
    setReceipt({ ...receipt, businessVerified: true });
    recordVerifiedFact(spec.title, docSnap);
    addLog(`${receipt.verified ? '✓' : '⚠'} document studio ready — extracted locally, nothing uploaded`);
    // persist the committed studio BEFORE the model read — a late model result
    // never decides whether a verified session exists
    const docSessionId = await persist(spec, docSnap, receipt, `${spec.title} · ${file.name}`);

    // ── liquid: the model reads a bounded excerpt and understands the document ──
    const meta = extractOut?.meta ?? {};
    const docPages = meta.pages ?? pages.length;
    const docWords = meta.words ?? pages.reduce((n, p) => n + (p.text ?? '').split(/\s+/).length, 0);
    if ((modelStatus === 'available' || !!routerConfig.fireworksKey) && pages.length) {
      const docEpoch = buildEpochRef.current; // a workspace replaced during the model call must not receive this result
      setAgentStream({
        phase: 'thinking',
        model: routerConfig.modelOverride ?? (String(routerConfig.provider).startsWith('zai') ? 'GLM-5.3' : 'the model'),
        intent: `Understand “${file.name}”`,
        dataFit: `${docPages} pages · ~${docWords} words extracted locally — a bounded excerpt goes to the model, never the full file`,
        tools: ['eagle.document.extract.v1', 'eagle.documents.understand.v1'],
        sketch: 'Extract locally → model reads a bounded excerpt → summary, takeaways, entities land in the studio.',
      });
      addLog('✦ the model is reading a bounded excerpt of the document…');
      const jobDoc = jobs.begin('Understand document', 'model');
      const ai = await understandDocument({
        name: file.name,
        pages: docPages,
        words: docWords,
        excerpt: pages.slice(0, 3).map((p) => p.text ?? '').join('\n\n'),
      });
      setAgentStream(null);
      if (buildEpochRef.current !== docEpoch) {
        // the user moved on (new file / new build) while the model was reading — drop the late result
        jobs.supersede(jobDoc, 'a newer workspace took over');
        addLog('ℹ document understanding finished late — your newer workspace was kept');
        return docSessionId;
      }
      if (ai.summary) {
        {
          const base = spec;
          setWorkspaceSpec({
            ...base,
            components: [
              { id: 'ai-summary', type: 'quote', span: 7, props: { label: '✦ AI read', text: ai.summary, attribution: ai.servedModel ? `understood by ${ai.servedModel}` : 'model' }, bindings: {} },
              { id: 'ai-takeaways', type: 'list', span: 5, props: { label: 'Takeaways', items: ai.takeaways }, bindings: {} },
              ...base.components.filter((c) => c.id !== 'export'),
              ...(ai.entities.length ? [{ id: 'ai-entities', type: 'badge', span: 4, props: { label: 'Entities' }, bindings: { value: { source: 'literal', value: ai.entities.join(' · ') } } } as WorkspaceComponent] : []),
              { id: 'export', type: 'export', span: 8, props: { label: 'Export extracted text (JSON)' } },
            ],
          });
        }
        jobs.done(jobDoc, `${ai.servedModel ?? 'unknown'} · ${ai.modelLatencyMs ?? '?'}ms`);
        lastModelCall.current = [{ purpose: 'doc_understand', model: ai.servedModel ?? 'unknown', latencyMs: ai.modelLatencyMs }];
        setLastReasoning({
          model: ai.servedModel ?? 'model',
          intent: `Understand “${file.name}”`,
          dataFit: `${docPages} pages · ~${docWords} words — bounded excerpt only`,
          tools: ['eagle.document.extract.v1', 'eagle.documents.understand.v1'],
          sketch: ai.summary,
        });
        remember(useEagle.getState().world.sessionId, 'compose', `understood ${file.name} — summary + ${ai.takeaways.length} takeaways via ${ai.servedModel ?? 'model'}`);
        addLog(`✓ document understood (served by ${ai.servedModel ?? 'model'}) — summary, takeaways${ai.entities.length ? `, ${ai.entities.length} entities` : ''}`);
      } else {
        jobs.fail(jobDoc, 'understanding unavailable');
        addLog('⚠ document understanding unavailable — the extracted text and SQL search remain fully usable');
      }
    }
    return docSessionId;
  }, [registry, executor, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, setNodeStatus, setWorld, addLog, persist, markRunning, commitSnapshot]);

  const loadFixture = useCallback(async () => {
    await ingest(PRICING_FIXTURE_NAME, PRICING_FIXTURE_CSV);
  }, [ingest]);

  /**
   * THE kernel: execute plan → staging → business rules → CAS commit → persist.
   * Every execution path (pricing, SQL, audio, video, search, restore) goes here.
   *
   * Candidate mode (audit P0-01): `opts.candidate` is a workspace spec that is
   * NOT installed yet. The run executes against run-local staging + statuses,
   * business rules evaluate against the CANDIDATE spec, and nothing touches the
   * live store — the caller commits plan+spec+inputs+snapshot+receipt together
   * through `commitCandidateWorkspace` only if the workspace is still current.
   * On failure the prior committed workspace simply remains.
   */
  const runAndCommit = useCallback(async (plan: ExecutionPlan, baseInputs: Record<string, unknown>, opts?: { candidate?: WorkspaceSpec }): Promise<{
    snapshot: ExecutionSnapshot; receipt: ExecutionReceipt; nodeStatuses: Record<string, NodeStatus>;
    published: boolean; sessionId: string | null; milestoneCard: WorkspaceComponent | null;
  } | null> => {
    const candidateSpec = opts?.candidate ?? null;
    const st = useEagle.getState();
    const inputVersion = st.inputVersion;
    const runId = crypto.randomUUID();
    const startedAt = Date.now();
    const spec = candidateSpec ?? st.workspaceSpec;

    const runningSnap: ExecutionSnapshot = {
      workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
      status: 'running', inputs: baseInputs,
      outputs: st.snapshot?.outputs ?? {}, nodeStatuses: { ...st.nodeStatuses },
      executionVerified: false, businessVerification: 'unknown',
      validationResults: [], cachedNodes: [], startedAt,
    };
    // A live run announces itself (claims the publish right); a candidate run
    // stays invisible — the committed Stage A workspace remains on screen.
    if (!candidateSpec) commitSnapshot(runningSnap, { inputVersion, revision: plan.revision, runId });

    const staging = new Map<string, unknown>();
    const cachedNodes: string[] = [];
    const localStatuses: Record<string, NodeStatus> = {};
    const receipt = await executor.run(plan, registry, baseInputs, {
      credentials: byokCredentials(routerConfig),
      onNodeStatus: (id, status, result) => {
        if (result?.output !== undefined) staging.set(id, result.output);
        if (result?.cached) cachedNodes.push(id);
        if (candidateSpec) { localStatuses[id] = status; return; } // run-local — an obsolete run never paints
        setNodeStatus(id, status);
        markRunning({ ...runningSnap, nodeStatuses: { ...useEagle.getState().nodeStatuses } });
      },
      // PLAN-02 — checkpoint progress is visible, and a halt is named, never silent
      onMilestone: (i, m, status, error) => {
        if (status === 'done') addLog(`✓ milestone ${i + 1}/${plan.milestones?.length ?? 0}: ${m.title}`);
        else if (status === 'halted') addLog(`⚠ milestone ${i + 1} HALTED — ${m.title}: ${error ?? 'failed'} · later milestones skipped (honest stop)`);
      },
    });

    // business rules evaluate against THIS run's staging outputs
    const resolveValue = (b?: { source: string; ref?: string; value?: unknown }): number => {
      if (!b) return NaN;
      if (b.source === 'literal') return Number(b.value);
      if (b.source === 'input') return Number(baseInputs[b.ref ?? '']);
      const parts = (b.ref ?? '').replace(/^node\./, '').split('.');
      let cur: unknown = staging.get(parts[0]);
      for (const seg of parts.slice(1)) {
        if (seg === 'output') continue;
        if (cur && typeof cur === 'object') cur = (cur as Record<string, unknown>)[seg];
        else return NaN;
      }
      return Number(cur);
    };
    const rules = (spec?.components ?? []).filter((c) => c.type === 'rulecheck');
    const ruleResults = rules.map((c) => {
      const a = resolveValue(c.bindings?.a);
      const b = resolveValue(c.bindings?.b);
      return { id: c.id, known: !isNaN(a) && !isNaN(b), pass: a >= b };
    });
    const businessVerification: ExecutionSnapshot['businessVerification'] =
      rules.length === 0 ? 'not-applicable'
        : ruleResults.every((r) => r.known && r.pass) ? 'passed'
        : ruleResults.some((r) => r.known) ? 'failed'
        : 'unknown';

    const executionVerified = receipt.verified;
    const nodeStatuses = candidateSpec ? localStatuses : { ...useEagle.getState().nodeStatuses };
    const finalSnap: ExecutionSnapshot = {
      workspaceId: plan.workspaceId, revision: plan.revision, inputVersion, runId,
      status: executionVerified ? 'completed' : 'failed',
      inputs: baseInputs,
      outputs: Object.fromEntries(staging),
      nodeStatuses,
      executionVerified, businessVerification,
      validationResults: receipt.nodes.flatMap((n) => n.validation),
      cachedNodes,
      tables: (await listTables().catch(() => [])).map((t) => t.name),
      startedAt, completedAt: Date.now(),
    };
    const verifiedReceipt: ExecutionReceipt = { ...receipt, businessVerified: businessVerification === 'passed', businessVerification, modelCalls: lastModelCall.current ?? [] };
    // PLAN-02 — multi-level plans render their checkpoint evidence as a timeline card
    const ms = verifiedReceipt.milestones;
    const milestoneCard: WorkspaceComponent | null = ms && ms.length > 1 ? {
      id: `milestones-${plan.revision}`, type: 'timeline', span: 12,
      props: {
        label: `Plan milestones — ${ms.filter((m) => m.status === 'done').length}/${ms.length} checkpoints passed`,
        items: ms.map((m) => ({
          label: `${m.status === 'done' ? '✓' : m.status === 'halted' ? '⚠' : '○'} ${m.title}`,
          at: m.status,
          detail: m.status === 'halted' ? (m.error ?? 'failed') : m.status === 'skipped' ? 'skipped — an earlier milestone failed (honest stop)' : `${m.nodeIds.length} node(s)`,
        })),
      },
      bindings: {},
    } : null;

    // ── candidate: hand everything to the caller — NOTHING is committed here ──
    if (candidateSpec) {
      return { snapshot: finalSnap, receipt: verifiedReceipt, nodeStatuses, published: false, sessionId: null, milestoneCard };
    }

    const published = commitSnapshot(finalSnap, { inputVersion, revision: plan.revision, runId });
    if (!published) {
      addLog('⏳ stale run discarded (inputs changed mid-run) — previous results preserved');
      return null;
    }
    setReceipt(verifiedReceipt);
    recordVerifiedFact(spec?.title ?? plan.workspaceId, finalSnap, st.pricingCsvText);
    if (milestoneCard) {
      const cur = useEagle.getState().workspaceSpec;
      if (cur && !cur.components.some((c) => c.id === milestoneCard.id)) setWorkspaceSpec({ ...cur, components: [...cur.components, milestoneCard] });
    }
    const badge = verificationBadge(finalSnap);
    addLog(`${executionVerified ? '✓ executed' : '⚠ execution incomplete'} · ${badge.label} · ${receipt.nodes.length} nodes, ${cachedNodes.length} cached`);
    const sessionId = await persist(spec ?? useEagle.getState().workspaceSpec ?? plan as unknown as WorkspaceSpec, finalSnap, verifiedReceipt);
    speak(businessVerification === 'failed' ? 'Constraint failed. Suggestion available.' : '');
    return { snapshot: finalSnap, receipt: verifiedReceipt, nodeStatuses, published: true, sessionId, milestoneCard: null };
  }, [registry, executor, setNodeStatus, markRunning, commitSnapshot, setReceipt, addLog, persist, setWorkspaceSpec]);

  const buildWorkspace = useCallback(async (objectiveOverride?: string) => {
    setBusy(true);
    try {
      const st = useEagle.getState();
      const rows = st.pricingRows;
      const csvText = st.pricingCsvText;
      if (!rows.length || !csvText) {
        lastComposeRef.current = { ok: false, reason: 'no-dataset', summary: 'no dataset ingested — drop a CSV/Excel first, then compose again (nothing was built)' };
        addLog('⚠ no dataset ingested yet — drop a CSV/Excel first');
        return null;
      }
      const objText = objectiveOverride ?? objective;
      const sessionId = st.world.sessionId;
      // the objective is the world's goal — the copilot brief and the packet read it
      st.setWorld({ intent: { ...st.world.intent, goal: objText, successCriteria: activeRecipeRef.current ? st.world.intent.successCriteria : [] } });
      const shape = detectShape(profileTable(rows));
      const t0 = performance.now();
      const epoch = invalidatePending();
      events.newCorrelation();

      // ════ Stage A — INSTANT deterministic studio (<1s, blocking) ════
      addLog('stage A — instant studio (deterministic kernel)…');
      const jobA = jobs.begin('Stage A — deterministic commit', 'kernel');
      revisionRef.current += 1;
      let planA: ExecutionPlan;
      let specA: WorkspaceSpec;
      if (shape === 'pricing') {
        planA = defaultPricingPlan(revisionRef.current);
        specA = pricingWorkspaceSpec(revisionRef.current);
      } else {
        const picks = pickColumns(profileTable(rows));
        const sh = shapeFromObjective(objText, profileTable(rows));
        const groupBy = sh.groupBy ?? picks.groupBy;
        const op = sh.op ?? picks.op;
        planA = genericAnalysisPlan(revisionRef.current, profileTable(rows), csvText, { groupBy, op });
        specA = genericWorkspaceSpec(revisionRef.current, groupBy, picks.valueColumn, op, sh.chart, objText);
      }
      if (shape === 'pricing') setTableCtx(null);
      else {
        const picks = pickColumns(profileTable(rows));
        const sh = shapeFromObjective(objText, profileTable(rows));
        setTableCtx({ csvText, groupBy: sh.groupBy ?? picks.groupBy, valueColumn: picks.valueColumn });
      }
      setPlan(planA);
      setWorkspaceSpec(specA);
      setInputs({ ...pricingInputs(rows, planA), totalRows: rows.length });
      lastNodeOutputs.current.clear();
      setArea('canvas');
      const committedA = await runAndCommit(planA, useEagle.getState().inputs);
      const stageAMs = Math.round(performance.now() - t0);
      const stageARunId = committedA?.snapshot.runId ?? null;
      jobs.done(jobA, `${stageAMs}ms`);
      events.emit('workspace.committed', evCtx(), { ms: stageAMs, shape }, 'kernel');
      // the data event belongs to the deterministic commit — it is a fact about
      // the dataset, not about the model phase (which is skipped keyless)
      events.emit('dataset.loaded', evCtx(), { rows: rows.length, columns: Object.keys(rows[0] ?? {}) }, 'kernel');
      addLog(`✓ live in ${stageAMs}ms — deterministic base committed`);
      void (window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 800)))(() => {
        void import(/* @vite-ignore */ (PSP_URL as string)).catch(() => undefined); // pre-warm the pivot module
      });

      // ════ Stage B — the model recomposes in the background (CANDIDATE) ════
      // Audit P0-01 / P0-03: Stage B runs ONLY with model access — a BYOK key
      // or the deployment's server-held key (decided by the lazy zero-token
      // /models probe). Keyless → Stage B is SKIPPED honestly: no outbound
      // model request, no red job — Stage A is the product. With access, the
      // composition is a CANDIDATE: validated as a whole, executed against
      // run-local staging, business-checked against its OWN spec, and committed
      // atomically (plan + spec + inputs + snapshot + receipt) only if the
      // workspace is still exactly as it was. Anything else → Stage A stands.
      const stageAT0 = t0;
      void (async () => {
        try {
          await ensureServerProbe();
          const keys: KeyContext = currentKeys();
          if (!keys.hasModelKey) {
            setModelStatus('unavailable');
            events.emit('model.skipped', evCtx(), { reason: 'no model access on this deployment' }, 'kernel');
            remember(sessionId, 'fallback', 'stage B skipped — no model access; the deterministic studio is the product');
            addLog('stage B skipped — no model access (connect a key in Model Access to enable AI recomposition)');
            return;
          }
          const caps = registry.retrieve(objText, { limit: 12 });
          // BOUNDED inventory (audit P0-04): the reasoner sees ≤15 relevant tools —
          // retrieval picks + the kind-scoped local core + the matched template's
          // capabilities — never the full registry. Anything else stays one
          // list_capabilities away for the copilot; the composer works with what
          // the data and the template actually need.
          const kindCaps = ingestedKindsRef.current.length ? ingestedKindsRef.current : (['csv'] as FileKind[]);
          const templateHit = resolveTemplate({ objective: objText, kinds: kindCaps, shape });
          // BUSINESS RECIPE (Final Pack): a confident trigger match — or the recipe
          // this workspace was launched under — narrows the inventory and the hint
          const recipeRank = rankBusinessRecipes(BUSINESS_RECIPES, { objective: objText, kinds: kindCaps, explicitRecipeId: activeRecipeRef.current?.id });
          const recipeMatch = recipeRank.selected?.recipe ?? null;
          const inventoryIds = [...new Set<string>([
            ...caps.map((c) => c.id),
            ...capabilitiesForKind(registry, kindCaps[0], keys).filter((e) => e.availability === 'local').map((e) => e.id),
            ...templateHit.template.capabilities,
            ...(recipeMatch?.capabilities ?? []),
          ])].filter((id) => registry.get(id)).slice(0, 15);
          const toolInventory = inventoryIds.map((id) => {
            const c = registry.get(id)!;
            return { id: c.id, description: c.description, inputs: Object.keys((c.inputSchema['properties'] as Record<string, unknown>) ?? {}).join(', '), remote: c.executionTarget === 'mcp' };
          });
          const columns = Object.keys(rows[0]);
          const columnTypes: Record<string, string> = {};
          const columnStats: Record<string, { type: string; distinct: number; missing: number; min?: number; max?: number }> = {};
          const ranges: Record<string, { min: number; max: number }> = {};
          const anonymous = rows.length >= 5;
          for (const col of columns) {
            const vals = rows.map((r) => r[col]);
            const missing = vals.filter((v) => v === null || v === undefined || v === '').length;
            const distinct = new Set(vals.map((v) => String(v))).size;
            const numeric = vals.filter((v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v))));
            if (numeric.length > rows.length * 0.6) {
              columnTypes[col] = 'number';
              columnStats[col] = { type: 'number', distinct, missing };
              if (anonymous) {
                ranges[col] = { min: Math.min(...numeric.map(Number)), max: Math.max(...numeric.map(Number)) };
                columnStats[col].min = ranges[col].min;
                columnStats[col].max = ranges[col].max;
              }
            } else {
              columnTypes[col] = 'string';
              columnStats[col] = { type: 'string', distinct, missing };
            }
          }
          const mem = memoryBlock(sessionId, 6);
          events.emit('memory.retrieved', evCtx(), { memories: mem.length }, 'kernel');
          const packet = compilePacket(st.world, {
            objective: objText,
            tools: toolInventory,
            dataProfile: { kind: 'table', rows: rows.length, columns, columnTypes, columnStats, ranges },
            families: dropBrief?.families.map((f) => f.family) ?? [],
            memory: mem,
            // Phase 4 — packet += selection / artifacts / permissions
            selection: selection ? { componentId: selection.componentId, key: selection.key ?? null } : null,
            artifacts: st.world.artifacts.slice(-5).map((a) => ({ name: a.name, kind: a.kind })),
            permissions: { provider: String(routerConfig.provider), byok: routerConfig.provider !== 'server' },
            // FEAS-02 — DERIVED availability ground truth (registry-sourced): the model plans ONLY what is
            // executable here; needs-key/gateway capabilities must land in plan.deferred instead.
            feasibility: renderFeasibilityBlock(registry, ingestedKindsRef.current.length ? ingestedKindsRef.current : ['csv'], keys),
          });
          // the reasoner sees the EagleKit universe: retrieval-picked catalog tools, honestly marked non-executable
          try {
            const catalogEntries = await loadCatalog();
            const matches = retrieveCatalog(objText, catalogEntries, 8);
            if (matches.length) {
              packet.tools = [...packet.tools, ...matches.map((e: { id: string; title: string; description: string }) => ({ id: e.id, description: `${e.title} — ${e.description}`, inputs: '', remote: false, catalogOnly: true }))];
              addLog(`catalog: ${matches.length} EagleKit tools matched the objective (${catalogEntries.length} available)`);
            }
          } catch { /* catalog is additive — never block a build */ }

          const { routed } = await import('@eagle/intelligence-router');
          const theaterModel = routerConfig.modelOverride ?? (String(routerConfig.provider).startsWith('zai') ? 'GLM-5.3' : 'the model');

          // phase 1 — reason (pinned models skip: the user already chose)
          let reason: { intent: string; dataFit: string; tools: string[]; sketch: string } | undefined;
          let reasonError: string | undefined;
          if (!routerConfig.modelOverride) {
            addLog('stage B — the reasoner is thinking…');
            const jobR = jobs.begin('Reason — flash lane', 'model');
            setAgentStream({ phase: 'thinking', model: theaterModel, intent: '', dataFit: '', tools: [], sketch: '' });
            const reasoning = await routed<{ intent: string; dataFit: string; tools: string[]; sketch: string }>(
              { ...routerConfig, modelOverride: undefined },
              { taskType: 'plan', complexity: 'low', requiresVision: false, requiresTools: false, inputTokenBudget: 1400, outputTokenBudget: 500, sessionId: 'eagleforge' },
              [
                { role: 'system', content: packetSystemText(packet, packet.tools.map((t) => t.id)) },
                { role: 'user', content: 'Reason about this composition request. Return JSON: {"intent": restated goal, "dataFit": what the data supports and what it does not, "tools": exact tool ids you will use (4-10), "sketch": the plan in 2 sentences}.' },
              ],
              { jsonSchemaHint: true, purpose: 'reason', signal: AbortSignal.timeout(30_000) },
            ).catch((e: unknown) => { reasonError = e instanceof Error ? e.message : String(e); return null; });
            reason = reasoning?.data;
            if (!reason) jobs.fail(jobR, reasonError ?? 'no response');
            if (reason?.intent) {
              addLog(`✓ reasoned: ${reason.dataFit.slice(0, 140)}`);
              setLastReasoning({ model: theaterModel, intent: reason.intent, dataFit: reason.dataFit, tools: reason.tools ?? [], sketch: reason.sketch });
            }
          }

          // rate-limit fast path: the deterministic base stands, honestly labeled
          if (reasonError && /429|rate limit/i.test(reasonError)) {
            setModelStatus('unavailable');
            remember(sessionId, 'fallback', `model rate-limited — deterministic base stands`);
            setAgentStream(null);
            addLog('⚠ model rate-limited — deterministic base stands (labeled)');
            return;
          }

          // phase 2 — compose with ONLY the selected tools' schemas
          addLog('stage B — composing with selected tools…');
          const jobC = jobs.begin(`Compose — ${theaterModel}`, 'model');
          setAgentStream((prev) => ({ ...(prev ?? { phase: 'composing', model: theaterModel, intent: reason?.intent ?? '', dataFit: reason?.dataFit ?? '', tools: reason?.tools ?? [], sketch: reason?.sketch ?? '' }), phase: 'composing' }));
          const selectedIds = ((!routerConfig.modelOverride ? reason?.tools : undefined) ?? []).filter((t: string) => inventoryIds.includes(t));
          const chosen = selectedIds.length >= 3 ? selectedIds : inventoryIds;
          const capLines = chosen.map((id) => { const c = registry.get(id)!; return `${c.id} — ${c.description} [inputs: ${Object.keys((c.inputSchema['properties'] as Record<string, unknown>) ?? {}).join(', ')}]`; });
          const profileSummary = `table with ${rows.length} rows; columns: ${columns.join(', ')}`;
          const composeSystem = packetSystemText(packet, chosen) + `\n\nTEMPLATE MATCH: ${templateHit.template.id} — ${templateHit.template.compositionHint}` + (recipeMatch ? `\n\n${recipeHint(recipeMatch)}` : '');
          let { composition, servedModel, modelLatencyMs } = await modelComposition(objText, capLines, profileSummary, composeSystem);

          if (!composition) {
            jobs.fail(jobC, 'model unreachable');
            setModelStatus('unavailable');
            remember(sessionId, 'fallback', `model unreachable — deterministic base stands`);
            setAgentStream(null);
            addLog('⚠ model compose unavailable — deterministic base stands (labeled)');
            return;
          }
          setModelStatus('available'); // the model answered — availability is a fact about the model, not the commit
          events.emit('model.plan.proposed', evCtx(), { model: servedModel, nodes: composition.plan.nodes.length }, 'kernel');
          // ENFORCED availability (audit P0-05): needs-key / gateway / ui-only
          // capabilities AND model-authored code are not plannable here — the
          // rule lives in the validator, not only in the prompt.
          const unplannable = unplannableCapabilityIds(registry, keys);
          unplannable.add(CODE_CAP_ID);
          const validate = (c: { plan: ExecutionPlan; workspace: WorkspaceSpec }) => validateComposition(c, registry, { unavailableCapabilities: unplannable });
          let v = validate(composition); // includes the node cap — re-checked after EVERY repair
          // ── bounded compose loop (Phase 4, LLM-01): ≤2 repairs inside an 8-turn budget ──
          const TURN_BUDGET = 8;
          let turns = 2; // reason + compose spent
          let repairs = 0;
          while (!v.ok && repairs < 2 && turns < TURN_BUDGET) {
            repairs += 1;
            turns += 1;
            addLog(`✦ repair round ${repairs}/2 — feeding the exact validation errors back…`);
            setAgentStream((prev) => (prev ? { ...prev, phase: 'repairing' } : prev));
            const repaired = await modelComposition(objText, capLines, profileSummary, composeSystem + `\n\nREPAIR ROUND ${repairs} — your previous attempt failed validation with these exact errors:\n- ` + v.errors.slice(0, 4).join('\n- ') + '\nReturn the FULL corrected JSON. Fix ONLY these issues; keep everything that passed.');
            if (repaired.composition) {
              composition = repaired.composition;
              servedModel = repaired.servedModel ?? servedModel;
              modelLatencyMs = (modelLatencyMs ?? 0) + (repaired.modelLatencyMs ?? 0);
              v = validate(composition);
              addLog(v.ok ? '✓ repair accepted — the model fixed its own plan' : `⚠ repair ${repairs} still invalid`);
            }
          }
          if (!v.ok) {
            events.emit('model.plan.rejected', evCtx(), { errors: v.errors.slice(0, 3) }, 'kernel');
            jobs.fail(jobC, 'composition rejected');
            remember(sessionId, 'fallback', `composition rejected: ${v.errors.slice(0, 1).join('; ')}`);
            setAgentStream(null);
            addLog(`⚠ model composition rejected (${v.errors.slice(0, 2).join('; ')}) — deterministic base stands`);
            return;
          }

          // ── candidate lifecycle (audit P0-01) ──
          // supersede guard #1 — before spending an execution: user edits or a
          // newer build win over a late recompose
          const superseded = (why: string) => {
            addLog('ℹ recompose finished late — your adjustments kept (skipped)');
            jobs.supersede(jobC, why);
            setAgentStream(null);
          };
          if (buildEpochRef.current !== epoch || userTouchedRef.current) { superseded('the user edit won — recompose dropped'); return; }
          const authority = useEagle.getState();
          const revisionB = revisionRef.current + 1;
          const planB: ExecutionPlan = { ...composition.plan, workspaceId: shape === 'pricing' ? 'pricing-studio' : 'analytics-studio', revision: revisionB };
          const specB: WorkspaceSpec = { ...composition.workspace, revision: revisionB, components: semanticLayout(composition.workspace.components) };
          const inputsB = { ...pricingInputs(rows, planB), totalRows: rows.length };
          addLog(`✓ recomposed by ${servedModel} (${planB.nodes.length} nodes) — executing the candidate…`);
          setAgentStream((prev) => ({ ...(prev ?? { model: theaterModel, intent: '', dataFit: '', tools: [], sketch: '', phase: 'executing' }), phase: 'executing' }));
          const outcome = await runAndCommit(planB, inputsB, { candidate: specB });
          if (!outcome) { jobs.fail(jobC, 'candidate execution failed'); setAgentStream(null); addLog('⚠ recompose could not execute — deterministic base stands'); return; }
          if (outcome.milestoneCard) specB.components = [...specB.components, outcome.milestoneCard];
          if (!outcome.receipt.verified) {
            // the model's plan failed EXECUTION validation — Stage B failed, Stage A stays
            events.emit('model.plan.rejected', evCtx(), { errors: ['candidate failed execution validation'], model: servedModel }, 'kernel');
            jobs.fail(jobC, 'candidate failed execution — base stands');
            remember(sessionId, 'fallback', 'recomposed plan failed execution — deterministic base stands');
            setAgentStream(null);
            addLog('⚠ recomposed plan failed execution — deterministic base stands');
            return;
          }
          // supersede guard #2 — the execution took time; commit only if the
          // workspace is STILL exactly the one the candidate was computed against
          if (buildEpochRef.current !== epoch || userTouchedRef.current
            || useEagle.getState().inputVersion !== authority.inputVersion
            || (useEagle.getState().snapshot?.runId ?? null) !== stageARunId) {
            superseded('a newer run won — recompose dropped');
            return;
          }
          const composeCalls = servedModel ? [{ purpose: 'compose_ui', model: servedModel, latencyMs: modelLatencyMs }] : [];
          const committed = commitCandidateWorkspace({
            plan: planB, spec: specB, inputs: inputsB,
            snapshot: outcome.snapshot,
            receipt: { ...outcome.receipt, modelCalls: composeCalls },
            nodeStatuses: outcome.nodeStatuses,
            expectedInputVersion: authority.inputVersion,
            expectedSnapshotRunId: stageARunId,
          });
          if (!committed) { superseded('the workspace changed — recompose dropped'); return; }
          revisionRef.current = revisionB;
          recordVerifiedFact(specB.title, outcome.snapshot, csvText);
          lastNodeOutputs.current = new Map(Object.entries(outcome.snapshot.outputs));
          // attribution — ONLY for the composition that was actually committed
          lastModelCall.current = composeCalls;
          remember(sessionId, 'compose', `${objText} → recomposed by ${servedModel}`);
          jobs.done(jobC, `${servedModel} · ${modelLatencyMs ?? '?'}ms`);
          events.emit('workspace.committed', evCtx(), { ms: Math.round(performance.now() - stageAT0), shape, stage: 'B', model: servedModel, nodes: planB.nodes.length }, 'kernel');
          setAgentStream((prev) => ({ ...(prev ?? { model: theaterModel, intent: '', dataFit: '', tools: [], sketch: '', phase: 'done' }), phase: 'done' }));
          addLog('✦ workspace upgraded by the model');
          void persist(specB, outcome.snapshot, { ...outcome.receipt, modelCalls: composeCalls }, specB.title)
            .then(async (sid) => { const { listSessions } = await import('./lib/storage'); void listSessions().then(setSessions).catch(() => undefined); return sid; })
            .catch(() => undefined);
        } catch (e) {
          setAgentStream(null);
          addLog(`⚠ AI upgrade skipped: ${(e as Error).message}`);
        }
      })();
      // the tabular compose keeps its `string | null` contract for existing
      // callers; the REAL outcome (for the agent) is recorded alongside
      lastComposeRef.current = committedA
        ? { ok: true, sessionId: committedA.sessionId, summary: `stage A committed in ${stageAMs}ms (${shape} studio, ${planA.nodes.length} nodes); the model upgrade (stage B) follows only when a model is reachable` }
        : { ok: false, reason: 'stale', summary: 'stage A was superseded by a newer run — nothing was committed' };
      return committedA?.sessionId ?? null;
    } finally {
      setBusy(false);
      const { listSessions } = await import('./lib/storage');
      void listSessions().then(setSessions).catch(() => undefined);
    }
  }, [objective, dropBrief, registry, modelStatus, setModelStatus, setPlan, setWorkspaceSpec, setInputs, setArea, runAndCommit, addLog, persist, commitCandidateWorkspace, invalidatePending, ensureServerProbe, currentKeys, recordVerifiedFact]);

  /**
   * composeWorkspace — the AGENT-facing build (audit P0: honest compose
   * outcome). Routes to the RIGHT builder for the current studio: media,
   * image, document and combined studios have real builders (they used to be
   * pushed through the tabular path and reported ok:true over a null build).
   * While it runs, the agent's own loop is exempt from the replacement abort.
   */
  const composeWorkspace = useCallback(async (objectiveOverride?: string): Promise<ComposeOutcome> => {
    const st = useEagle.getState();
    const ws = st.plan?.workspaceId ?? '';
    const objText = objectiveOverride ?? objective;
    const keepRecipe = !!activeRecipeRef.current; // an agent rebuild inside a recipe workspace keeps the recipe context
    agentBuildRef.current = true;
    try {
      if (objText) setObjective(objText);
      if (ws === 'audio-studio' || ws === 'video-inspector') {
        if (!mediaFile) return { ok: false, reason: 'reattach', summary: `the ${ws === 'audio-studio' ? 'audio' : 'video'} file is no longer in memory — drop it again to rebuild this studio` };
        const sid = await buildMedia(mediaFile, ws === 'audio-studio' ? 'audio' : 'video', keepRecipe);
        return sid ? { ok: true, sessionId: sid, summary: `${ws} rebuilt through the media builder — local DSP, committed in one snapshot` } : { ok: false, reason: 'stale', summary: 'the media rebuild was superseded by a newer workspace — nothing was committed' };
      }
      if (ws === 'image-studio') {
        if (!lastImageFile.current) return { ok: false, reason: 'reattach', summary: 'the image is no longer in memory — drop it again to rebuild this studio' };
        const sid = await buildImageStudio(lastImageFile.current, keepRecipe);
        return sid ? { ok: true, sessionId: sid, summary: 'image studio rebuilt — compressed locally, committed in one snapshot' } : { ok: false, reason: 'stale', summary: 'the image rebuild was superseded — nothing was committed' };
      }
      if (ws === 'document-studio') {
        const name = st.world.artifacts[0]?.name;
        const doc = lastFilesRef.current.find((f) => isDocumentKind(f.kind as FileKind) && f.file.name === name)?.file
          ?? lastFilesRef.current.find((f) => isDocumentKind(f.kind as FileKind))?.file;
        if (!doc) return { ok: false, reason: 'reattach', summary: 'the document file is no longer in memory — re-attach it (or restore its session) to rebuild this studio' };
        const sid = await buildDocumentStudio(doc, keepRecipe);
        return sid ? { ok: true, sessionId: sid, summary: `document studio rebuilt — extracted locally from ${doc.name}, committed` } : { ok: false, reason: 'stale', summary: 'the document rebuild was superseded — nothing was committed' };
      }
      if (ws === 'combined-studio') {
        if (!lastFilesRef.current.length) return { ok: false, reason: 'reattach', summary: 'the source files are no longer in memory — drop them again to rebuild the combined workstation' };
        const sid = await buildCombinedStudio(lastFilesRef.current, keepRecipe);
        return sid ? { ok: true, sessionId: sid, summary: 'combined workstation rebuilt — every source family in one snapshot' } : { ok: false, reason: 'stale', summary: 'the combined rebuild was superseded — nothing was committed' };
      }
      const sessionId = await buildWorkspace(objText);
      const outcome = lastComposeRef.current;
      return outcome.ok ? { ok: true, sessionId: sessionId ?? outcome.sessionId, summary: outcome.summary } : outcome;
    } finally {
      agentBuildRef.current = false;
    }
  }, [objective, mediaFile, buildMedia, buildImageStudio, buildDocumentStudio, buildCombinedStudio, buildWorkspace]);

  /**
   * One-click template launch (audit Phase 4): tabular templates load a
   * synthetic sample and build through the SAME kernel; file-based templates
   * fill the intent and open the picker — the existing drop router builds the
   * studio. No template carries execution logic of its own.
   */
  const launchTemplate = useCallback(async (id: string) => {
    const t = templateById(id);
    if (!t) return;
    setObjective(t.launchObjective);
    // NEVER overwrite a real dataset by choosing a template (audit P1): the
    // sample loads only when nothing is ingested OR what is ingested is itself
    // a sample. A real dataset stays and the SAME kernel builds over it.
    const st = useEagle.getState();
    const current = st.world.artifacts[0]?.name ?? '';
    const isSample = current === PRICING_FIXTURE_NAME || current === SALES_SAMPLE_NAME;
    if (t.sample && st.pricingRows.length && !isSample) {
      addLog(`template ${t.id}: keeping your dataset (${current || 'ingested table'}) — no sample loaded; building over it`);
      await buildWorkspace(t.launchObjective);
      return;
    }
    if (t.sample === 'pricing') { await loadFixture(); await buildWorkspace(t.launchObjective); return; }
    if (t.sample === 'generic') { await ingest(SALES_SAMPLE_NAME, SALES_SAMPLE_CSV); await buildWorkspace(t.launchObjective); return; }
    document.getElementById('file-input')?.click();
  }, [ingest, loadFixture, buildWorkspace, addLog]);

  /** The recipe the current workspace runs under — banner, Stage B hint, copilot brief, follow-up intents. */
  const applyRecipe = useCallback((recipe: BusinessRecipe) => {
    activeRecipeRef.current = { id: recipe.id };
    setActiveRecipe(recipe);
    setLayoutMode(recipe.mode);
    setObjective(recipeObjective(recipe));
    const w = useEagle.getState().world;
    useEagle.getState().setWorld({ intent: { ...w.intent, goal: recipeObjective(recipe), successCriteria: recipe.steps.slice(0, 6) } });
    addLog(`recipe ${recipe.id} — ${recipe.title} on ${TEMPLATES[recipe.baseTemplateId].title}: objective set, ${recipe.steps.length} steps guided · verify: ${recipe.verification}`);
  }, [addLog]);

  /** Open the file picker for a recipe launch — the coming drop builds a workspace that KEEPS the recipe. */
  const queueRecipeForDrop = useCallback((recipe: BusinessRecipe) => {
    queuedRecipeRef.current = recipe;
    activeRecipeRef.current = { id: recipe.id };
    setActiveRecipe(recipe);
    setObjective(recipeObjective(recipe));
    setLayoutMode(recipe.mode);
    document.getElementById('file-input')?.click();
  }, []);

  /**
   * Launch a business recipe: the base studio builds through the SAME kernel
   * with the recipe's objective; steps are guided (banner + brief), follow-ups
   * are intents for the agent. `source` decides what the studio builds over:
   *   current — what is already in memory (never replaced)
   *   sample  — the synthetic sales fixture, only when no real table is present
   *   browse  — the file picker; the drop's new workspace keeps the recipe
   */
  const launchRecipe = useCallback(async (recipe: BusinessRecipe, source: 'current' | 'sample' | 'browse') => {
    setPendingRecipeId(null);
    setRecipesOpen(false);
    setObjective(recipeObjective(recipe));
    setLayoutMode(recipe.mode);
    const st = useEagle.getState();
    if (isTabularRecipe(recipe)) {
      if (source === 'browse') { queueRecipeForDrop(recipe); return; }
      if (source === 'sample') {
        await ingest(SALES_SAMPLE_NAME, SALES_SAMPLE_CSV, true);
        addLog('sample data loaded — SYNTHETIC (sales by region), clearly labeled; drop your own table to run this recipe on real data');
        setRecipeOnSample(true);
      } else setRecipeOnSample(false);
      activeRecipeRef.current = { id: recipe.id };
      await buildWorkspace(recipeObjective(recipe));
      applyRecipe(recipe);
      return;
    }
    if (recipe.baseTemplateId === 'document-intelligence') {
      const name = st.world.artifacts[0]?.name;
      const doc = lastFilesRef.current.find((f) => isDocumentKind(f.kind as FileKind) && f.file.name === name)?.file
        ?? lastFilesRef.current.find((f) => isDocumentKind(f.kind as FileKind))?.file;
      if (source === 'browse' || !doc) { queueRecipeForDrop(recipe); return; }
      await buildDocumentStudio(doc, true);
      applyRecipe(recipe);
      return;
    }
    if (recipe.baseTemplateId === 'media-lab') {
      const file = lastImageFile.current ?? mediaFile;
      const kind = file ? (lastFilesRef.current.find((f) => f.file === file)?.kind ?? 'audio') : null;
      if (source === 'browse' || !file) { queueRecipeForDrop(recipe); return; }
      if (kind === 'image') await buildImageStudio(file, true); else await buildMedia(file, kind === 'video' ? 'video' : 'audio', true);
      applyRecipe(recipe);
      return;
    }
    if (source === 'browse' || !lastFilesRef.current.length) { queueRecipeForDrop(recipe); return; }
    await buildCombinedStudio(lastFilesRef.current, true);
    applyRecipe(recipe);
  }, [ingest, buildWorkspace, buildDocumentStudio, buildImageStudio, buildMedia, buildCombinedStudio, applyRecipe, queueRecipeForDrop, addLog, mediaFile]);


  /** Render ONE capability output as an honest card (shape-mapped, never faked). */
  const renderCapabilityOutput = useCallback((id: string, output: unknown) => {
    const o = (output ?? {}) as Record<string, unknown>;
    if (typeof o.text === 'string' && typeof o.servedBy === 'string') {
      appendSpecCards([{ id: `cap-${Date.now()}`, type: 'text', span: 12, props: { label: `Transcript — via ${o.servedBy}`, text: String(o.text) || '(no speech detected)' } }]);
    } else if (typeof o.dataUrl === 'string' && String(o.dataUrl).startsWith('data:image')) {
      appendSpecCards([{ id: `cap-${Date.now()}`, type: 'image', span: 6, props: { label: id }, bindings: { value: { source: 'literal', value: o.dataUrl } } }]);
    } else if (o.spoken === true) {
      appendSpecCards([{ id: `cap-${Date.now()}`, type: 'badge', span: 6, props: { label: 'Text-to-speech (local)', value: 'spoken aloud' } }]);
    } else {
      appendSpecCards([{ id: `cap-${Date.now()}`, type: 'text', span: 12, props: { label: `${id} — result`, text: JSON.stringify(o, null, 1).slice(0, 1200) } }]);
    }
  }, [appendSpecCards]);

  /** Run ONE registered capability from a user chip — same path the agent uses (registry.invoke, validated). */
  const runCapabilityChip = useCallback(async (id: string) => {
    const cap = registry.get(id);
    if (!cap) { pushToast(`unknown capability ${id}`, 'warn'); return; }
    if (cap.tags.includes('ui-only')) { pushToast(`${id} runs inside its EagleKit studio — open it from the Tools search`, 'info'); return; }
    await ensureServerProbe(); // the server key may unlock needs-key chips — decide on probed truth
    const keys = currentKeys();
    const tier = tierOf(cap, keys);
    if (tier === 'needs-key') { setKeyPanel(true); pushToast(unlockFor(cap), 'warn'); return; }
    if (tier === 'gateway') { pushToast(`${id} needs the deployment gateway env — honestly unavailable here`, 'warn'); return; }
    const jobC = jobs.begin(`${id}`, 'capability');
    try {
      const props = Object.keys((cap.inputSchema.properties ?? {}) as Record<string, unknown>);
      const input: Record<string, unknown> = props.includes('fileRef') ? { fileRef: 'active' } : {};
      const r = await registry.invoke(id, input, { workspaceId: useEagle.getState().world.workspaceId, sessionId: useEagle.getState().world.sessionId, runId: crypto.randomUUID(), nodeId: 'chip', credentials: byokCredentials(routerConfig) });
      // OUTPUT VALIDATION IS THE TRUTH — an invalid output is never rendered or logged as a result
      const failed = r.validation.filter((v) => !v.valid);
      if (failed.length) {
        const why = failed.map((v) => v.validator).join(', ');
        jobs.fail(jobC, `output validation failed (${why})`);
        addLog(`⚠ ${id} — ran but OUTPUT VALIDATION failed (${why}) — result not credited`);
        pushToast(`${id}: output validation failed — not credited`, 'warn');
        return;
      }
      renderCapabilityOutput(id, r.output);
      jobs.done(jobC);
      addLog(`✓ ${id} — executed + validated`);
    } catch (e) {
      jobs.fail(jobC, (e as Error).message);
      if (/E_NEEDS_KEY/.test((e as Error).message)) { setKeyPanel(true); pushToast(`${id}: STT key missing — connect a Fireworks key (or this deployment must hold one)`, 'warn'); }
      else pushToast(`${id}: ${(e as Error).message.slice(0, 140)}`, 'warn');
    }
  }, [registry, currentKeys, renderCapabilityOutput, pushToast, addLog, ensureServerProbe]);

  /** Offer the DERIVED capability options for an ingested file — user picks, or asks the agent to run them. */
  const offerCapabilityChips = useCallback(async (kind: FileKind) => {
    await ensureServerProbe(); // probe once — the deployment's server key may flip needs-key chips to executable
    const suggestions = suggestCapabilities(registry, kind, currentKeys(), 6);
    if (!suggestions.length) return;
    const mark = (t: CapabilitySuggestion['tier']) => (t === 'local' ? '▶' : t === 'needs-key' ? '🔑' : t === 'gateway' ? '🛰' : '🧩');
    setSuggested(suggestions.map((s) => ({ label: `${mark(s.tier)} ${s.label}`, run: () => void runCapabilityChip(s.id) })));
    addLog(`options for this ${kind}: ${suggestions.length} capabilities — pick one below or ask the agent`);
  }, [registry, currentKeys, runCapabilityChip, addLog, ensureServerProbe]);

  /** Phase 6 — consent screen capture with a visible, honest indicator. */
  const toggleCapture = useCallback(async () => {
    if (captureStream) {
      captureStream.getTracks().forEach((t) => t.stop());
      setCaptureStream(null);
      setCapturing(false);
      addLog('screen capture stopped — nothing was recorded or uploaded');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setCaptureStream(stream);
      setCapturing(true);
      events.emit('screen.capture.accepted', evCtx(), { tracks: stream.getTracks().length }, 'user');
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setCaptureStream(null);
        setCapturing(false);
        addLog('screen capture ended (browser stop)');
      });
      addLog('✓ screen capture consented — live indicator visible, no recording, no storage');
    } catch (e) {
      addLog(`⚠ capture declined or unavailable: ${(e as Error).message}`);
    }
  }, [captureStream, addLog]);

  /** Table suggestion chips — real SQL on the local engine, results as cards. */
  const runTableSuggestion = useCallback(async (label: string, tc: { csvText: string; groupBy: string; valueColumn: string }) => {
    setMediaBusy(label);
    const jobS = jobs.begin(label, 'sql');
    try {
      let sql = '';
      let title = label;
      if (/^Top 10/i.test(label)) sql = `SELECT ${tc.groupBy} AS category, SUM(${tc.valueColumn}) AS value FROM t GROUP BY ${tc.groupBy} ORDER BY value DESC LIMIT 10`;
      else if (/^Count/i.test(label)) sql = `SELECT ${tc.groupBy} AS category, COUNT(*) AS value FROM t GROUP BY ${tc.groupBy} ORDER BY value DESC`;
      else sql = `SELECT ${tc.groupBy} AS category, MIN(${tc.valueColumn}) AS min_v, MAX(${tc.valueColumn}) AS max_v FROM t GROUP BY ${tc.groupBy} ORDER BY max_v DESC`;
      const { runSqlOnCsv } = await import('./lib/duckdb');
      const rows = await runSqlOnCsv(tc.csvText, sql);
      const cards: WorkspaceComponent[] = /Min and max/i.test(label)
        ? [{ id: `sugg-${Date.now()}`, type: 'table', span: 12, props: { label: title, maxRows: 10 }, bindings: { value: { source: 'literal', value: rows } } }]
        : [{ id: `sugg-${Date.now()}`, type: 'barchart', span: 12, props: { label: title, labelKey: 'category', valueKey: 'value' }, bindings: { value: { source: 'literal', value: rows } } }];
      appendSpecCards(cards);
      remember(useEagle.getState().world.sessionId, 'compose', `${label} — local SQL`);
      jobs.done(jobS, `${rows.length} rows`);
      addLog(`✓ ${label.toLowerCase()} — computed on the local DuckDB engine`);
    } catch (e) {
      jobs.fail(jobS, (e as Error).message);
      addLog(`⚠ suggestion failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendSpecCards, addLog]);

  /**
   * Central dispatch — the ONLY mutation path for workspace actions
   * (audit P0: one handler performs the complete execution + verification).
   */
  const dispatchWorkspaceAction = useCallback(async (action: WorkspaceAction): Promise<{ ok: boolean; summary: string }> => {
    if (action.type === 'input.update') userTouchedRef.current = true;
    const st = useEagle.getState();
    events.emit('ui.action.invoked', evCtx(), { type: action.type }, 'user');
    const reject = (summary: string) => { addLog(`⚠ ${summary}`); return { ok: false, summary }; };
    const accept = (summary: string) => ({ ok: true, summary });
    // Availability for node-level planning — derived from the SAME resolver the
    // composer uses (audit P0-05: the rule is enforced, not prompted).
    const unplannableNow = (): Set<string> => {
      const u = unplannableCapabilityIds(registry, currentKeys());
      u.add(CODE_CAP_ID);
      return u;
    };
    // Incremental plan gate: only errors that are NEW relative to the current
    // composition block a node op — pre-existing drift never freezes the kernel.
    const planGate = (next: ExecutionPlan): string[] => {
      const opts = { unavailableCapabilities: unplannableNow() };
      const baseline = new Set(validateComposition({ plan: st.plan!, workspace: st.workspaceSpec ?? { schema: 'eagle.workspace.v1', revision: 0, title: '', layout: { type: 'grid', columns: 12 }, components: [] } }, registry, opts).errors);
      return validateComposition({ plan: next, workspace: st.workspaceSpec ?? { schema: 'eagle.workspace.v1', revision: 0, title: '', layout: { type: 'grid', columns: 12 }, components: [] } }, registry, opts).errors.filter((e) => !baseline.has(e));
    };
    switch (action.type) {
      case 'input.update': {
        if (!st.plan) return reject('build a workspace first — nothing to update');
        if (!(action.key in st.inputs)) return reject(`unknown input '${action.key}' — ignored`);
        const def = st.plan.inputs[action.key];
        let value = action.value;
        if (def?.type === 'number') {
          value = Number(value);
          if (isNaN(value as number)) return reject(`'${action.key}' needs a number`);
          if (def.min !== undefined) value = Math.max(def.min, value as number);
          if (def.max !== undefined) value = Math.min(def.max, value as number);
        }
        const newInputs = { ...st.inputs, [action.key]: value };
        setInputs(newInputs);
        const run = await runAndCommit(st.plan, newInputs);
        // DAG invalidation trail — the event stream records WHY nodes recomputed
        events.emit('dataset.updated', evCtx(), { key: action.key }, 'kernel');
        return run ? accept(`input ${action.key} → ${String(value)} · recomputed and committed`) : reject(`input ${action.key} → stale run discarded (a newer run owns the workspace)`);
      }
      case 'component.add':
      case 'component.update':
      case 'component.remove':
      case 'binding.update': {
        const spec = st.workspaceSpec;
        if (!spec) return reject('no workspace to edit — build one first');
        // CANDIDATE-FIRST (audit P0-05): apply the op to a clone, validate the
        // RESULT, and only then install it. INCREMENTAL: only errors that are
        // new (the touched component, duplicates, dangling links) block the op.
        const touchedId = action.type === 'component.add' ? action.component.id : action.componentId;
        if (action.type !== 'component.add' && !spec.components.some((c) => c.id === touchedId)) return reject(`unknown component '${touchedId}'`);
        const next = structuredClone(spec);
        next.revision += 1;
        if (action.type === 'component.add') next.components.push(semanticLayout([structuredClone(action.component)])[0]);
        if (action.type === 'component.remove') next.components = next.components.filter((c) => c.id !== action.componentId);
        if (action.type === 'component.update') {
          const c = next.components.find((x) => x.id === action.componentId);
          if (c) c.props = { ...c.props, ...action.props };
        }
        if (action.type === 'binding.update') {
          const c = next.components.find((x) => x.id === action.componentId);
          if (c && c.bindings) c.bindings[action.field] = action.binding;
          else if (c) c.bindings = { [action.field]: action.binding };
        }
        const before = new Set(validateComponentSpec(spec, st.plan, COMPONENT_TYPES).errors);
        const after = validateComponentSpec(next, st.plan, COMPONENT_TYPES).errors.filter((e) => !before.has(e));
        for (const c of next.components) {
          const linked = c.props?.linkedTo as { componentId?: string } | undefined;
          if (linked?.componentId && !next.components.some((x) => x.id === linked.componentId)) after.push(`component ${c.id}: linkedTo references unknown component '${linked.componentId}'`);
        }
        if (after.length) { console.warn('[eagleforge] spec rejected:', after.join('; ')); return reject(`spec rejected: ${after.slice(0, 2).join('; ')}`); }
        setWorkspaceSpec(next);
        return accept(`${action.type} ${touchedId} applied at rev ${next.revision} (validated)`);
      }
      case 'node.add':
      case 'node.update':
      case 'node.remove': {
        const plan = st.plan;
        if (!plan) return reject('no plan to edit — build a workspace first');
        // CANDIDATE-FIRST: the modified graph is validated BEFORE installation.
        const next: ExecutionPlan = { ...structuredClone(plan), revision: plan.revision + 1 };
        if (action.type === 'node.add') {
          if (next.nodes.some((n) => n.id === action.node.id)) return reject(`node '${action.node.id}' already exists`);
          next.nodes.push(structuredClone(action.node));
        }
        if (action.type === 'node.update') {
          const i = next.nodes.findIndex((n) => n.id === action.nodeId);
          if (i === -1) return reject(`unknown node ${action.nodeId}`);
          next.nodes[i] = structuredClone(action.node);
        }
        if (action.type === 'node.remove') {
          next.nodes = next.nodes.filter((n) => n.id !== action.nodeId);
          for (const n of next.nodes) n.dependencies = n.dependencies.filter((d) => d !== action.nodeId);
        }
        const fresh = planGate(next);
        if (fresh.length) return reject(`plan rejected (${action.type}): ${fresh.slice(0, 2).join('; ')}`);
        const newInputs = { ...st.inputs };
        for (const [k, def] of Object.entries(next.inputs)) if (!(k in newInputs) && def.value !== undefined) newInputs[k] = def.value;
        setPlan(next);
        if (Object.keys(newInputs).length !== Object.keys(st.inputs).length) setInputs(newInputs);
        const run = await runAndCommit(next, newInputs);
        return run ? accept(`${action.type} applied — ${next.nodes.length} nodes recomputed and committed`) : reject(`${action.type} applied but the run was superseded — results shown are from the newer run`);
      }
      case 'constraint.add': {
        const spec = st.workspaceSpec;
        if (!spec) return reject('no workspace for a constraint — build one first');
        const next: WorkspaceSpec = { ...structuredClone(spec), revision: spec.revision + 1 };
        const ruleId = `rule-${crypto.randomUUID().slice(0, 6)}`;
        next.components.push({ id: ruleId, type: 'rulecheck', span: 4, props: { label: action.label }, bindings: { a: action.a, b: action.b } });
        const before = new Set(validateComponentSpec(spec, st.plan, COMPONENT_TYPES).errors);
        const after = validateComponentSpec(next, st.plan, COMPONENT_TYPES).errors.filter((e) => !before.has(e));
        if (after.length) return reject(`constraint rejected: ${after.slice(0, 2).join('; ')}`);
        setWorkspaceSpec(next);
        return accept(`constraint '${action.label}' added at rev ${next.revision}`);
      }
      case 'dataset.join': {
        // multi-dataset join (DATA-01) — node + input + card land together,
        // through the ONE dispatcher, then commit via the executor
        const plan = st.plan;
        const spec = st.workspaceSpec;
        if (!plan || !spec || plan.workspaceId !== 'analytics-studio') return reject('join needs an analytics workspace with a dataset');
        const nextPlan: ExecutionPlan = { ...structuredClone(plan), revision: plan.revision + 1 };
        if (nextPlan.nodes.some((n) => n.id === 'joinedTable')) return reject('a joined table already exists — remove node joinedTable first');
        // the join reads the ingested rows + the second dataset — both DECLARED inputs
        nextPlan.inputs = { ...nextPlan.inputs, rows: { type: 'array', value: st.inputs.rows ?? [] }, joinCsvB: { type: 'string', value: action.csvB } };
        nextPlan.nodes = [...nextPlan.nodes, {
          id: 'joinedTable',
          capabilityId: 'eagle.data.join.v1',
          dependencies: [],
          validators: [],
          input: {
            csvA: { source: 'input', ref: 'rows' },
            csvB: { source: 'input', ref: 'joinCsvB' },
            kind: { source: 'literal', value: action.kind },
          },
          timeoutMs: 15000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        }];
        const nextSpec: WorkspaceSpec = { ...structuredClone(spec), revision: spec.revision + 1 };
        nextSpec.components = [...nextSpec.components, {
          id: 'joinedTable',
          type: 'table',
          span: 12,
          props: { label: `Joined datasets (${action.kind}) — via local DuckDB`, maxRows: 12 },
          bindings: { value: { source: 'node', ref: 'node.joinedTable.output.rows' } },
        }];
        const fresh = validateComposition({ plan: nextPlan, workspace: nextSpec }, registry, { unavailableCapabilities: unplannableNow() }).errors
          .filter((e) => !validateComposition({ plan, workspace: spec }, registry, { unavailableCapabilities: unplannableNow() }).errors.includes(e));
        if (fresh.length) return reject(`join rejected: ${fresh.slice(0, 2).join('; ')}`);
        const newInputs = { ...st.inputs, joinCsvB: action.csvB };
        setPlan(nextPlan);
        setInputs(newInputs);
        setWorkspaceSpec(nextSpec);
        const run = await runAndCommit(nextPlan, newInputs);
        events.emit('dataset.updated', evCtx(), { key: 'joinCsvB' }, 'kernel');
        return run ? accept(`datasets joined (${action.kind}) — node joinedTable committed`) : reject('datasets joined but the run was superseded');
      }
    }
    return reject(`unhandled action ${(action as { type: string }).type}`);
  }, [addLog, setInputs, runAndCommit, setPlan, setWorkspaceSpec, setNodeStatus, setReceipt, commitSnapshot, registry, currentKeys]);

  /**
   * ActionRequest routing (Phase 2, UI-04/06): typed requests carry a
   * baseRevision — stale requests are rejected, never applied blindly.
   */
  const dispatchAction = useCallback(async (req: ActionRequest): Promise<{ ok: boolean; summary: string }> => {
    const curRev = useEagle.getState().workspaceSpec?.revision ?? revisionRef.current;
    if (req.baseRevision !== curRev) {
      events.emit('ui.action.invoked', evCtx(), { type: req.actionType, actionId: req.actionId, rejected: `stale baseRevision ${req.baseRevision} vs ${curRev}` }, 'user');
      addLog(`⚠ action ${req.actionId.slice(0, 8)} based on rev ${req.baseRevision} — workspace is at rev ${curRev} (rejected)`);
      return { ok: false, summary: `stale baseRevision ${req.baseRevision} — the workspace is at rev ${curRev}; call get_workspace_state and retry` };
    }
    events.emit('ui.action.invoked', evCtx(), { type: req.actionType, actionId: req.actionId }, 'user');
    switch (req.actionType) {
      case 'compute':
      case 'filter': {
        const key = String(req.arguments.key ?? '');
        if (key) return dispatchWorkspaceAction({ type: 'input.update', key, value: req.arguments.value });
        return composeWorkspace();
      }
      case 'open-panel':
        setArea('canvas');
        return { ok: true, summary: 'canvas opened' };
      case 'compose-workspace':
        // the REAL outcome — a missing dataset or a superseded build is never reported as success
        return composeWorkspace(String(req.arguments.objective ?? ''));
      case 'create-artifact': {
        // artifact from the committed snapshot only — never mid-run state
        const snap = useEagle.getState().snapshot;
        if (!snap) { addLog('⚠ nothing to artifact — no committed run yet'); return { ok: false, summary: 'nothing to artifact — no committed run yet' }; }
        const blob = { generatedBy: 'EagleForge', runId: snap.runId, revision: snap.revision, inputs: snap.inputs, outputs: snap.outputs, businessVerification: snap.businessVerification, at: new Date().toISOString() };
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(blob, null, 2)], { type: 'application/json' }));
        a.download = `eagle-artifact-${Date.now()}.json`;
        a.click();
        addLog('✓ artifact written from the committed snapshot');
        return { ok: true, summary: `artifact written from committed run ${snap.runId.slice(0, 8)} (${snap.businessVerification})` };
      }
      case 'execute-tool': {
        // Real outcome (audit P0-05): the action resolves when the capability
        // has actually run and validated — a rejection is never reported as success.
        const capId = String(req.arguments.capabilityId ?? '');
        if (!capId) { addLog('⚠ execute-tool needs arguments.capabilityId'); return { ok: false, summary: 'execute-tool needs arguments.capabilityId' }; }
        const guard = unknownCapabilitySummary(registry, capId);
        if (guard) return { ok: false, summary: guard };
        events.emit('tool.started', evCtx(), { capabilityId: capId }, 'user');
        try {
          const r = await registry.invoke(capId, (req.arguments.input ?? {}) as Record<string, unknown>, {
            workspaceId: req.workspaceId, sessionId: useEagle.getState().world.sessionId, runId: crypto.randomUUID(), nodeId: req.actionId,
            credentials: byokCredentials(routerConfig),
          });
          const valid = r.validation.every((v) => v.valid);
          (window as unknown as Record<string, unknown>).__eagleforgeLastToolResult = { capabilityId: capId, output: r.output, valid };
          if (valid) {
            events.emit('tool.completed', evCtx(), { capabilityId: capId }, 'kernel');
            addLog(`✓ tool ${capId} → ${JSON.stringify(r.output).slice(0, 120)}`);
            return { ok: true, summary: `${capId} executed + validated` };
          }
          // an INVALID output is a failure — never a completed event or a ✓ line (audit P0)
          const why = r.validation.filter((v) => !v.valid).map((v) => v.validator).join(', ');
          events.emit('tool.failed', evCtx(), { capabilityId: capId, error: `output validation failed (${why})` }, 'kernel');
          addLog(`⚠ tool ${capId} — output validation failed (${why}); result not credited`);
          return { ok: false, summary: `${capId} ran but output validation failed (${why}) — not credited` };
        } catch (e) {
          events.emit('tool.failed', evCtx(), { capabilityId: capId, error: (e as Error).message.slice(0, 80) }, 'kernel');
          addLog(`⚠ tool ${capId} failed: ${(e as Error).message}`);
          return { ok: false, summary: `${capId} failed: ${(e as Error).message}` };
        }
      }
      case 'request-approval':
        // the waiting-approval gate lands with the job state machine (Phase 5)
        addLog(`⏸ approval requested (${req.actionId.slice(0, 8)}) — recorded; gate ships with the queue phase`);
        return { ok: true, summary: 'approval request recorded' };
      default: {
        // typed workspace patches (component.* / node.* / binding.update /
        // constraint.add / dataset.join) → the ONE dispatcher, candidate-validated.
        // (Before this route existed these actions were silently dropped.)
        const wa = toWorkspaceAction(req);
        if (!wa) return { ok: false, summary: `unknown or malformed action ${String(req.actionType)} — see the dispatch_action contract` };
        return dispatchWorkspaceAction(wa);
      }
    }
  }, [addLog, dispatchWorkspaceAction, composeWorkspace, setArea, registry]);

  // The copilot — agent loop + layered memory + task tree (shell hook). Declared
  // AFTER dispatchAction/buildWorkspace: agentAct's dep array reads them here.
  const {
    agentStream, setAgentStream, agentMessages, pushMsg, agentBusy, agentThinking, taskTree, memTick,
    agentInput, setAgentInput, lastReasoning, setLastReasoning, threadEndRef, agentAbortRef, agentAct, agentNewChat,
  } = useAgentCopilot({
    objective, mediaFile, selection, ingestedKindsRef, currentKeys, ensureServerProbe,
    composeWorkspace, getBuildEpoch, dispatchAction, runCapabilityChip,
    runVoiceProfile, runLoudness, runContactSheet, runDescribeFrames,
    setKeyPanel, setSuggested, addLog,
  });
  // the replacement guard (invalidatePending, declared earlier) stops the loop through this holder
  agentAbortHolder.current = agentAbortRef;

  /** Contextual one-click actions per studio (deterministic — always available). */
  useEffect(() => {
    const ws = plan?.workspaceId;
    const next: Array<{ label: string; run: () => void }> = [];
    if (ws === 'audio-studio' && mediaFile) {
      next.push({ label: '🌈 Spectrogram (local FFT)', run: () => void runSpectrogram(mediaFile) });
      // visibility = a viable STT path MIGHT exist (fw-usable provider config OR the deployment serves);
      // the runtime 503 stays the honest gate and offers the key hub when it 503s.
      if (fwUsableProvider(routerConfig.provider) || currentKeys().hasFireworksKey) {
        next.push({ label: '✦ Transcribe (whisper-v3)', run: () => void runTranscribe(mediaFile) });
      } else {
        next.push({ label: '🔑 Connect a Fireworks key → enable Transcribe', run: () => setKeyPanel(true) }); // z.ai keys cannot reach the STT upstream
      }
      next.push({ label: '✂ Clip 0–2s → WAV', run: () => void runClip(mediaFile, 0, 2) });
    } else if (ws === 'video-inspector' && mediaFile) {
      next.push({ label: '🖼 Contact sheet (local)', run: () => void runContactSheet(mediaFile) });
    } else if (ws === 'image-studio' && lastImageFile.current) {
      next.push({ label: '⚖ Compare with another image', run: () => document.getElementById('compare-input')?.click() });
    } else if (ws === 'analytics-studio' || ws === 'pricing-studio') {
      next.push({ label: '📊 Recompose as a pie', run: () => void buildWorkspace(`${objective}, as a pie`) });
      next.push({ label: '⎘ Artifact from committed snapshot', run: () => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: useEagle.getState().world.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType: 'create-artifact', arguments: {} }) });
    }
    setSuggested((prev) => (prev.length ? prev : next)); // proposed actions win until consumed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan?.workspaceId, mediaFile, objective, dispatchAction, buildWorkspace, runSpectrogram, runTranscribe, runClip, runContactSheet, currentKeys]);

  const runJoin = useCallback(async (fileB: File) => {
    const text = await fileB.text();
    addLog(`join: registering ${fileB.name} (${Math.max(1, Math.round(text.length / 1024))}KB) through the dispatcher…`);
    dispatch({ type: 'dataset.join', csvB: text, kind: 'inner' });
  }, [addLog, dispatch]);

  // talk from anywhere: command-bar voice (same intents as Lens) — shell hook
  const { listening, interimText, startVoice, stopVoice } = useVoiceControl({ pushToast, buildWorkspace, setObjective });

  const onWorkspaceInput = useCallback((key: string, value: unknown) => {
    dispatch({ type: 'input.update', key, value }); // audit P0: ONE path for every input change
  }, [dispatch]);

  const runSearch = useCallback(async (query: string) => {
    addLog(`searching: "${query}"…`);
    mintWorkspace(); // the search results are their own workspace (+ chat)
    try {
      const st = useEagle.getState();
      const runId = crypto.randomUUID();
      const inputVersion = st.inputVersion;
      st.markRunning({
        workspaceId: 'doc-search', revision: revisionRef.current, inputVersion, runId,
        status: 'running', inputs: { query }, outputs: st.snapshot?.outputs ?? {},
        nodeStatuses: {}, executionVerified: false, businessVerification: 'unknown',
        validationResults: [], cachedNodes: [], startedAt: Date.now(),
      });
      const invoked = await registry.invoke('eagle.search.query.v1', { query, topK: 8 }, {
        workspaceId: 'doc-search', sessionId: 'doc-search', runId, nodeId: 'search',
        credentials: byokCredentials(routerConfig),
      });
      const rows = (invoked.output as { results: unknown[] }).results ?? [];
      lastNodeOutputs.current.set('search', { results: rows });
      revisionRef.current += 1;
      const spec: WorkspaceSpec = {
        schema: 'eagle.workspace.v1', revision: revisionRef.current, title: 'Document Search',
        layout: { type: 'grid', columns: 12 },
        components: [
          { id: 'q', type: 'searchinput', span: 12, props: { placeholder: 'Search indexed documents…' } },
          { id: 'trust', type: 'trustgauge', span: 12, props: { label: 'Trust' }, bindings: {} },
          { id: 'ev', type: 'evidence', span: 12, props: { label: `Results for "${query}"` }, bindings: { value: { source: 'node', ref: 'node.search.output.results' } } },
          { id: 'export', type: 'export', span: 12, props: { label: 'Export evidence (JSON)' } },
        ],
      };
      setPlan({ planId: crypto.randomUUID(), workspaceId: 'doc-search', revision: spec.revision, inputs: {}, nodes: [], createdAt: new Date().toISOString() });
      setWorkspaceSpec(spec);
      setInputs({});
      useEagle.getState().commitSnapshot({
        workspaceId: 'doc-search', revision: spec.revision, inputVersion: useEagle.getState().inputVersion, runId,
        status: 'completed', inputs: { query }, outputs: { search: { results: rows } },
        nodeStatuses: { search: 'succeeded' }, executionVerified: true, businessVerification: 'not-applicable',
        validationResults: invoked.validation, cachedNodes: [], startedAt: Date.now(), completedAt: Date.now(),
      });
      setReceipt({ ...(receipt as ExecutionReceipt), verified: true, businessVerified: true, businessVerification: 'not-applicable' });
      setArea('canvas');
      addLog(rows.length ? `✓ ${rows.length} evidence results` : '⚠ no results — index documents via the Eagle gateway (EAGLE_TOKEN env) or check gateway config');
    } catch (e) {
      addLog(`⚠ search failed: ${(e as Error).message}`);
    }
  }, [registry, addLog, setPlan, setWorkspaceSpec, setInputs, setArea, setReceipt, receipt, mintWorkspace]);

  // dispatcher registration (Lens + command bar + sliders route through here);
  // dispatchAction is exposed for kernel clients (MCP/tests) — the SAME gate
  useEffect(() => {
    setDispatcher(dispatchWorkspaceAction);
    const w = window as unknown as Record<string, unknown>;
    w.__eagleforge = {
      ...((w.__eagleforge as Record<string, unknown>) ?? {}),
      dispatchAction,
      dispatchOp: dispatchWorkspaceAction,
      // test/MCP affordance: the CURRENT committed component list — lets the
      // e2e (and future tooling) verify what the kernel actually holds.
      state: () => {
        const st = useEagle.getState();
        return { revision: st.workspaceSpec?.revision ?? 0, components: (st.workspaceSpec?.components ?? []).map((c) => ({ id: c.id, type: c.type })) };
      },
      // identity affordance (read-only): who owns the current conversation —
      // e2e proves switch isolation + cross-chat recall against these ids
      identity: () => {
        const st = useEagle.getState();
        return { workspaceId: st.world.workspaceId, sessionId: st.world.sessionId, artifacts: st.world.artifacts.map((a) => a.name), runId: st.snapshot?.runId ?? null, recipeId: activeRecipeRef.current?.id ?? null };
      },
    };
    return () => setDispatcher(null);
  }, [dispatchWorkspaceAction, setDispatcher, dispatchAction]);

  // voice→build: unmatched/build-intent transcripts compose a new workspace
  const buildRequestSeen = useRef<string | null>(null);
  useEffect(() => {
    if (buildRequest && buildRequest.id !== buildRequestSeen.current) {
      buildRequestSeen.current = buildRequest.id;
      setObjective(buildRequest.objective);
      addLog(`voice: "${buildRequest.objective}" — building…`);
      speak('Building your workspace.');
      void buildWorkspace(buildRequest.objective);
    }
  }, [buildRequest, buildWorkspace, addLog]);

  // ── drag & drop: files AND folders (recursive) ──
  const [dragOver, setDragOver] = useState(false);
  const dragDepth = useRef(0);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [lastBatch, setLastBatch] = useState<Array<{ id: string; title: string; kind: string }> | null>(null);
  const lastFilesRef = useRef<Array<{ file: File; kind: string }>>([]);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const collectFromEntry = (entry: FileSystemEntry | null, out: File[], depth = 0): Promise<void> =>
    new Promise((resolve) => {
      if (!entry || depth > 8) return resolve();
      if (entry.isFile) {
        (entry as FileSystemFileEntry).file(
          (f) => { out.push(f); resolve(); },
          () => resolve(),
        );
      } else if (entry.isDirectory) {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const all: FileSystemEntry[] = [];
        const readBatch = () => {
          reader.readEntries(async (batch) => {
            if (!batch.length) {
              for (const e of all) await collectFromEntry(e, out, depth + 1);
              resolve();
            } else {
              all.push(...batch);
              readBatch();
            }
          }, () => resolve());
        };
        readBatch();
      } else resolve();
    });

  /** Any tabular format (XLSX/XLS/ODS/JSON/NDJSON/YAML/TOML/XML) → CSV → ingest. */
  const importTable = useCallback(async (file: File, objectiveOverride?: string, keepRecipe = false) => {
    addLog(`ingesting table: ${file.name} (${Math.round(file.size / 1024)} KB)…`);
    try {
      const { output } = await registry.invoke('eagle.data.import_table.v1', { file }, {
        workspaceId: 'w', sessionId: 's', runId: crypto.randomUUID(), nodeId: 'table-import',
      });
      const { csv, profile } = output as { csv: string; profile: { rowCount: number } };
      if (!profile.rowCount) { addLog(`⚠ ${file.name}: no rows found`); return; }
      await ingest(file.name, csv, keepRecipe);
      return await buildWorkspace(objectiveOverride);
    } catch (e) {
      addLog(`⚠ ${file.name}: ${(e as Error).message}`);
      return null;
    }
  }, [registry, addLog, ingest, buildWorkspace]);

  const archiveDepth = useRef(0);
  const routeDroppedRef = useRef<(files: File[]) => Promise<void>>(async () => undefined);

  /**
   * Merge the PDFs of the last multi-file drop into ONE PDF (byte-level and
   * local — pages are copied, layout preserved) and open it as a single
   * Document Studio, so the analysis, the SQL search and the source viewer
   * all cover every page. Non-PDF documents of that drop keep their studios.
   */
  const mergeBatchPdfs = useCallback(async () => {
    const pdfs = lastBatchFilesRef.current.filter((f) => f.kind === 'pdf');
    if (pdfs.length < 2) return;
    invalidatePending();
    const jobM = jobs.begin(`Merge ${pdfs.length} PDFs`, 'document');
    addLog(`merging ${pdfs.length} PDFs locally — pages are copied, never re-rendered…`);
    try {
      const merged = await mergePdfs(pdfs.map((p) => p.file));
      jobs.done(jobM, `${merged.numPages} pages`);
      addLog(`✓ ${merged.file.name} — ${merged.numPages} pages from ${pdfs.length} files`);
      await buildDocumentStudio(merged.file, false);
    } catch (e) {
      jobs.fail(jobM, (e as Error).message);
      addLog(`⚠ PDF merge failed: ${(e as Error).message} — the separate studios are untouched`);
    }
  }, [addLog, buildDocumentStudio, invalidatePending]);

  const routeDropped = useCallback(async (incoming: File[]): Promise<void> => {
    const files = dedupeFiles(incoming); // dt.files AND webkitGetAsEntry double-collect
    const keepRecipe = !!queuedRecipeRef.current; // a recipe launch is waiting for this drop
    const brief = classifyDrop(files.map((f) => f.name));
    setDropBrief(brief); // instant — the UI knows before parsing starts
    // a stale objective (sample default or empty) must not drive the wrong composition
    const stale = !objective.trim() || objective.trim() === 'Build an enterprise pricing calculator with a minimum margin of 25%';
    // thread the EFFECTIVE objective into this drop's builds — the state update
    // alone is async, and a stale prompt must never leak into quote cards
    const effectiveObjective = stale && brief.suggestedObjective ? brief.suggestedObjective : objective;
    if (stale && brief.suggestedObjective) { setObjective(effectiveObjective); addLog(`objective: ${effectiveObjective}`); }
    const decided: Array<{ file: File; kind: FileKind }> = [];
    for (const f of files) decided.push({ file: f, kind: await detectKind(f) });

    const capFor = (kind: FileKind): number => {
      if (kind === 'zip' || kind === 'gz') return SIZE_CAPS.archiveBytes;
      if (isDocumentKind(kind)) return SIZE_CAPS.docBytes;
      return SIZE_CAPS.tableBytes;
    };
    const ok = decided.filter((d) => d.kind !== 'unsupported' && d.file.size <= capFor(d.kind));
    const skipped = decided.filter((d) => d.kind === 'unsupported' || d.file.size > capFor(d.kind));

    addLog(`drop received: ${files.length} item(s) → ${ok.length} supported${skipped.length ? ` · ${skipped.length} skipped` : ''}`);
    if (skipped.length) {
      const names = skipped.map((d) => d.file.name).slice(0, 5).join(', ');
      const reasons = skipped.map((d) => (d.file.size > capFor(d.kind) ? 'too large' : 'unsupported')).filter((r, i, a) => a.indexOf(r) === i).join('/');
      addLog(`⚠ skipped: ${names}${skipped.length > 5 ? '…' : ''} — ${reasons}; supported: ${SUPPORTED_SUMMARY}`);
    }
    if (!ok.length) { addLog('⚠ no supported files found — ' + SUPPORTED_SUMMARY); return; }

    const docs = ok.filter((d) => isDocumentKind(d.kind));
    const tables = ok.filter((d) => isTableKind(d.kind) && !['csv', 'tsv', 'xlsx'].includes(d.kind));
    const csvs = ok.filter((d) => d.kind === 'csv' || d.kind === 'tsv').sort((a, b) => b.file.size - a.file.size);
    const sheets = ok.filter((d) => d.kind === 'xlsx');
    const audios = ok.filter((d) => d.kind === 'audio');
    const videos = ok.filter((d) => d.kind === 'video');
    const images = ok.filter((d) => d.kind === 'image');
    const archives = ok.filter((d) => d.kind === 'zip' || d.kind === 'gz');
    const batch: Array<{ id: string; title: string; kind: string }> = [];
    lastFilesRef.current = ok.map((d) => ({ file: d.file, kind: d.kind }));
    ingestedKindsRef.current = ok.map((d) => d.kind); // FEAS-02 — the packet's availability matrix follows the drop
    setBatchProgress({ done: 0, total: ok.length });
    const track = (sessionId: string | null | undefined, title: string, kind: string) => {
      if (sessionId) batch.push({ id: sessionId, title, kind });
      setBatchProgress((p) => (p ? { ...p, done: Math.min(p.total, p.done + 1) } : p));
    };

    for (const d of docs) track(await buildDocumentStudio(d.file, keepRecipe), `Document Studio · ${d.file.name}`, 'document');
    for (const d of tables) track(await importTable(d.file, effectiveObjective, keepRecipe), `Analytics Studio · ${d.file.name}`, 'table');
    for (const a of archives) {
      if (archiveDepth.current >= SIZE_CAPS.zipDepth) { addLog(`⚠ ${a.file.name}: nested archives deeper than ${SIZE_CAPS.zipDepth} levels skipped`); continue; }
      try {
        archiveDepth.current += 1;
        const inner = a.kind === 'zip' ? await filesFromZip(a.file) : [await fileFromGz(a.file, a.file.name)];
        addLog(`📦 ${a.file.name}: ${inner.length} file(s) inside — routing…`);
        await routeDroppedRef.current(inner);
      } catch (e) {
        addLog(`⚠ ${a.file.name}: ${(e as Error).message}`);
      } finally {
        archiveDepth.current -= 1;
      }
    }
    if (csvs.length) {
      for (const d of csvs) {
        await ingest(d.file.name, await d.file.text(), keepRecipe);
        track(await buildWorkspace(effectiveObjective), `Analytics Studio · ${d.file.name}`, 'table');
      }
      if (csvs.length > 1) addLog(`ℹ ${csvs.length} CSVs ingested — multi-dataset joins land next sprint`);
    }
    for (const d of sheets) track(await importTable(d.file, effectiveObjective, keepRecipe), `Analytics Studio · ${d.file.name}`, 'table');
    for (const d of audios) track(await buildMedia(d.file, 'audio', keepRecipe), `Audio Studio · ${d.file.name}`, 'audio');
    for (const v of videos) track(await buildMedia(v.file, 'video', keepRecipe), `Video Inspector · ${v.file.name}`, 'video');
    for (const img of images) track(await buildImageStudio(img.file, keepRecipe), `Image Studio · ${img.file.name}`, 'image');
    if (batch.length > 1) {
      lastBatchFilesRef.current = lastFilesRef.current; // the options bar acts on THIS drop's files, never a later one
      setLastBatch(batch);
      setViewingId(batch[batch.length - 1].id);
      addLog(`📦 ${batch.length} workspaces built from this drop — use the bar above the canvas to switch`);
    }
    setBatchProgress(null);
    // offer the DERIVED capability options for what was ingested — user selects, or the agent runs them
    offerCapabilityChips(ok[0].kind);
    // the drop a recipe launch was waiting for — its new workspace keeps the recipe context
    if (keepRecipe && queuedRecipeRef.current) {
      applyRecipe(queuedRecipeRef.current);
      queuedRecipeRef.current = null;
    }
    // the drop brief is EVIDENCE of the instant classification — it persists
    // until the next drop replaces it (clearing it here raced every consumer,
    // including tests, and hid the intent the moment parsing finished)
  }, [addLog, ingest, buildWorkspace, buildMedia, buildImageStudio, buildDocumentStudio, importTable, buildCombinedStudio, offerCapabilityChips, applyRecipe]);
  routeDroppedRef.current = routeDropped;

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    dragDepth.current = 0;
    const dt = e.dataTransfer;
    const files: File[] = [...dt.files];
    const entries: FileSystemEntry[] = [];
    for (const item of Array.from(dt.items ?? [])) {
      if (typeof (item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry !== 'function') continue;
      const entry = (item as DataTransferItem & { webkitGetAsEntry: () => FileSystemEntry | null }).webkitGetAsEntry();
      if (entry) entries.push(entry);
    }
    if (entries.length) {
      for (const entry of entries) await collectFromEntry(entry, files);
    }
    await routeDropped(files);
  }, [routeDropped]);

  // Kit Library row → a kittool card through the ONE dispatcher (component.add,
  // the same kernel-gated road the agent uses — KIT-EMB-02's contract).
  const addKitToolCard = useCallback((toolId: string, title: string) => {
    void dispatchWorkspaceAction({
      type: 'component.add',
      component: { id: `kit-${crypto.randomUUID().slice(0, 8)}`, type: 'kittool', span: 4, props: { toolId, label: title } },
    });
    setKitPanel(false);
    pushToast(`${title} added as a kit card`, 'ok');
  }, [dispatchWorkspaceAction, pushToast]);

  // previous committed snapshot — powers the renderer's delta chips
  const lastSnapshotRef = useRef<ExecutionSnapshot | null>(null);
  const prevOutputsRef = useRef<Map<string, unknown>>(new Map());
  useEffect(() => {
    if (lastSnapshotRef.current && lastSnapshotRef.current !== snapshot) {
      prevOutputsRef.current = new Map(Object.entries(lastSnapshotRef.current.outputs ?? {}));
    }
    lastSnapshotRef.current = snapshot;
  }, [snapshot]);

  const renderContext = useMemo(() => {
    const nodes = receipt?.nodes ?? [];
    const checks = nodes.flatMap((n) => n.validation);
    return ({
    inputs,
    // committed snapshot only — the renderer never sees mid-run outputs
    nodeOutputs: new Map(Object.entries(snapshot?.outputs ?? {})),
    prevNodeOutputs: prevOutputsRef.current,
    nodeStatuses: snapshot?.nodeStatuses ?? nodeStatuses,
    receipt,
    badge: verificationBadge(snapshot),
    verification: {
      execution: snapshot ? (snapshot.executionVerified ? 1 : 0) : null,
      business: snapshot ? (snapshot.businessVerification === 'passed' ? 1 : snapshot.businessVerification === 'failed' ? 0 : null) : null,
      validators: checks.length ? checks.filter((v) => v.valid).length / checks.length : null,
      cache: nodes.length ? nodes.filter((n) => n.cached).length / nodes.length : null,
    },
    onInput: (key: string, value: unknown) => dispatch({ type: 'input.update', key, value }),
    onSearch: runSearch,
    onExport: () => addLog('exported verified scenario'),
    selection,
    onSelect,
    onCardAction: (actionType: ActionType, args: Record<string, unknown>) => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: useEagle.getState().world.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType, arguments: args }),
    onUseFile: (file: File) => void routeDropped([file]),
    });
  }, [snapshot, inputs, nodeStatuses, receipt, dispatch, runSearch, addLog, selection, onSelect, dispatchAction, routeDropped]);

  const badge = verificationBadge(snapshot);

  // ── dynamic-home computeds (deterministic; Apply/Later keeps the human in charge) ──
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 5 ? 'Late night —' : h < 12 ? 'Good morning —' : h < 18 ? 'Good afternoon —' : 'Good evening —';
  })();

  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const dismissSuggestion = (id: string) => setDismissed((prev) => new Set(prev).add(id));
  const suggestions = (() => {
    const out: Array<{ id: string; text: string; apply: () => void }> = [];
    const hasData = (world?.artifacts?.length ?? 0) > 0;
    if (!hasData) {
      out.push({ id: 'sample', text: 'No dataset yet — load the sample pricing data to see a verified workspace in seconds.', apply: () => void loadFixture() });
    }
    if (modelStatus === 'unavailable') {
      out.push({ id: 'model', text: 'Running in deterministic mode — open-weight composition unlocks with a Fireworks API key on the server.', apply: () => addLog('Fireworks key is set server-side (FIREWORKS_API_KEY on the VPS) — nothing to configure in the browser.') });
    }
    const docSession = sessions.find((x) => x.title === 'Document Studio');
    if (docSession) {
      out.push({ id: 'docsearch', text: 'Your last document is SQL-searchable — restore it and query its pages (text ILIKE).', apply: () => void restoreSession(docSession.id) });
    }
    return out.filter((sg) => !dismissed.has(sg.id)).slice(0, 2);
  })();

  const heatmapArr = heatmap.arr;
  const heatmapLabels = heatmap.labels;

  // ── Business recipes: readiness is DERIVED per render from the real inputs + the live registry ──
  const recipeTier = useCallback((id: string): CapabilityTier => {
    const cap = registry.get(id);
    if (!cap) return 'absent';
    const tier = tierOf(cap, currentKeys());
    return tier === 'local' || tier === 'needs-key' || tier === 'gateway' || tier === 'ui-only' ? tier : 'absent';
  }, [registry, currentKeys]);
  const recipeContext = useMemo(() => ({
    hasTable: pricingRows.length > 0 && !!pricingCsvText,
    columns: Object.keys(pricingRows[0] ?? {}),
    kinds: [...new Set<FileKind>([
      ...lastFilesRef.current.map((f) => f.kind as FileKind),
      ...(mediaFile && !lastFilesRef.current.some((f) => f.file === mediaFile) ? [mediaFile.type.startsWith('video') ? 'video' as FileKind : 'audio' as FileKind] : []),
    ])],
    capabilityTier: recipeTier,
  }), [pricingRows, pricingCsvText, mediaFile, recipeTier, lastBatch]);
  const RECIPE_LEVEL_ORDER: Record<string, number> = { now: 0, guided: 1, 'needs-input': 2, preview: 3 };
  const recipeRows = useMemo(() => {
    const q = recipeQuery.trim().toLowerCase();
    const recommended = new Set(rankBusinessRecipes(BUSINESS_RECIPES, { objective: recipeQuery || objective, kinds: recipeContext.kinds }).candidates.map((c) => c.recipe.id));
    return BUSINESS_RECIPES
      .map((r) => ({ r, rd: readinessFor(r, recipeContext), rec: recommended.has(r.id) }))
      .filter(({ r }) => recipeFamily === 'All families' || r.family === recipeFamily)
      .filter(({ r }) => !q || `${r.id} ${r.title} ${r.tagline} ${r.family} ${r.triggers.join(' ')}`.toLowerCase().includes(q))
      // runnable first; inside a level the intent-ranked ones lead, then family + title
      .sort((a, b) => RECIPE_LEVEL_ORDER[a.rd.level] - RECIPE_LEVEL_ORDER[b.rd.level] || Number(b.rec) - Number(a.rec) || a.r.family.localeCompare(b.r.family) || a.r.title.localeCompare(b.r.title));
  }, [recipeQuery, recipeFamily, recipeContext, objective]);
  const pendingRecipe = pendingRecipeId ? recipeById(pendingRecipeId) : null;
  const pendingReadiness = pendingRecipe ? readinessFor(pendingRecipe, recipeContext) : null;
  const currentSource = (() => {
    if (!pendingRecipe) return { ok: false, label: '' };
    if (isTabularRecipe(pendingRecipe)) return recipeContext.hasTable ? { ok: true, label: world.artifacts[0]?.name ?? 'the ingested table' } : { ok: false, label: '' };
    if (pendingRecipe.baseTemplateId === 'document-intelligence') {
      const d = lastFilesRef.current.find((f) => isDocumentKind(f.kind as FileKind));
      return d ? { ok: true, label: d.file.name } : { ok: false, label: '' };
    }
    if (pendingRecipe.baseTemplateId === 'media-lab') {
      const f = lastImageFile.current ?? mediaFile;
      return f ? { ok: true, label: f.name } : { ok: false, label: '' };
    }
    return lastFilesRef.current.length ? { ok: true, label: `${lastFilesRef.current.length} file(s) in memory` } : { ok: false, label: '' };
  })();
  const currentIsSample = world.artifacts[0]?.name === PRICING_FIXTURE_NAME || world.artifacts[0]?.name === SALES_SAMPLE_NAME;
  const sampleAllowed = !!pendingRecipe && isTabularRecipe(pendingRecipe) && !(recipeContext.hasTable && !currentIsSample); // never over a REAL table
  const recipeTone = (level: string) => level === 'now' ? 'bg-ok/10 text-ok' : level === 'guided' ? 'bg-accent/10 text-accent' : level === 'needs-input' ? 'bg-warn/10 text-warn' : 'bg-[var(--chip)] text-muted';

  return (
    <div
      className={`mx-auto flex h-screen flex-col p-4 gap-4 ${layoutMode === 'workstation' ? 'max-w-none' : 'max-w-7xl'}`}
      onPaste={(e) => {
        const pasted = Array.from(e.clipboardData?.files ?? []);
        if (pasted.length) { e.preventDefault(); void routeDropped(pasted); }
      }}
      onDragEnter={(e) => { e.preventDefault(); dragDepth.current++; setDragOver(true); }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => { if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragOver(false); } }}
      onDrop={(e) => void onDrop(e as unknown as React.DragEvent)}
    >
      {dragOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--accent)]/10 backdrop-blur-sm">
          <div className="eagle-card-strong p-8 text-center">
            <div className="text-2xl font-semibold" style={{ color: 'var(--accent)' }}>Drop to build</div>
            <div className="mt-1 text-sm text-muted">CSV · XLSX/XLS · PDF · DOCX · PPTX · JSON/YAML · ZIP · media — folders welcome</div>
          </div>
        </div>
      )}

      {/* the studio bar — flat, hairlined, full width (Final Pack header) */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-[var(--hairline)] bg-[var(--bg)] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex shrink-0 items-center" style={{ color: 'var(--accent)' }} aria-hidden><IconBrand size={22} /></span>
          <span className="hidden text-[13px] font-semibold tracking-[0.18em] text-ink sm:inline">EAGLEFORGE</span>
          <span className="eagle-eyebrow hidden md:inline">Fireworks buildathon</span>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <span className={`eagle-chip ${badge.tone === 'ok' ? 'bg-ok/10 text-ok' : badge.tone === 'warn' ? 'bg-warn/10 text-warn' : badge.tone === 'danger' ? 'bg-danger/10 text-danger' : 'text-muted'}`}>
            {badge.label}
          </span>
          <label
            title="Add files — routed exactly like a drop, from any view"
            className="eagle-btn eagle-btn-ghost px-2.5 py-1 text-xs sm:px-3"
          >
            <span className="sm:hidden">＋</span>
            <span className="hidden sm:inline">＋ Add files</span>
            <input
              id="global-file-input"
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])];
                e.target.value = '';
                void routeDropped(picked);
              }}
            />
          </label>
          <button
            onClick={() => setKeyPanel((v) => !v)}
            title="Model Access hub — bring your own key (Fireworks · Nexus · Z.ai). A key you add is used for YOUR calls (BYOK-first: router, speech-to-text, executor nodes); the deployment's own key only serves when nobody brought one. Keys are held in this browser and sent only to the hardened proxy — never stored server-side."
            data-key-source={routerConfig.fireworksKey ? 'byok' : serverModel ? 'server' : 'none'}
            className={`eagle-chip ${modelStatus === 'available' ? 'bg-ok/10 text-ok' : modelStatus === 'unavailable' ? 'bg-warn/10 text-warn' : 'hover:text-ink'}`}
          >
            <span className="sm:hidden">✦ AI</span>
            <span className="hidden sm:inline">✦ AI · {modelStatus === 'available'
              ? (modelSettingsUi.mode === 'pinned' ? `${shortModel(modelSettingsUi.pinnedModel)} · ${modelSettingsUi.activeSlot}` : `auto · ${modelSettingsUi.activeSlot}`)
              : modelStatus === 'unavailable' ? 'deterministic fallback' : 'off — add a key'}
              {/* WHOSE key serves — named, never guessed: a browser key is used for your calls; the env key is only the fallback */}
              {modelStatus === 'available' && (routerConfig.fireworksKey
                ? <span data-testid="ai-key-source"> · your key</span>
                : serverModel ? <span data-testid="ai-key-source"> · server key</span> : null)}
            </span>
          </button>
          <button
            onClick={() => setKitPanel((v) => !v)}
            title="Kit Library — browse all 845 EagleKit tools and add any as a live kit card"
            className="eagle-chip max-md:hidden hover:text-ink"
          >
            ◈ <span className="hidden lg:inline">Kit Library</span>
          </button>
          <select
            aria-label="Palette"
            title="Palette — Carbon & Copper (dark) and Studio Ivory (light) are the defaults; the other sets come from the Final Pack"
            className="eagle-input hidden max-w-[11.5rem] md:inline"
            value={palette}
            onChange={(e) => setPalette(e.target.value as Palette)}
          >
            {PALETTE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            className="eagle-chip max-md:hidden hover:text-ink"
            title="Cycle theme: auto (follows system) → dark → light"
            onClick={() => setTheme((t) => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : 'auto'))}
          >
            {theme === 'auto' ? 'Theme · auto' : theme === 'dark' ? 'Theme · dark' : 'Theme · light'}
          </button>
          <button
            className="eagle-chip relative md:hidden"
            title="More: theme, palette, Kit Library"
            aria-expanded={headerMenu}
            onClick={() => setHeaderMenu((v) => !v)}
          >
            ⋯
            {headerMenu && (
              <span className="eagle-card absolute right-0 top-9 z-50 flex w-60 flex-col gap-1 p-2 text-left">
                <button className="eagle-row cursor-pointer text-[13px]" onClick={() => setTheme((t) => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : 'auto'))}>
                  <span aria-hidden>◐</span> Theme · {theme}
                </button>
                <label className="eagle-row text-[13px]">Palette
                  <select aria-label="Palette" className="eagle-input ml-auto" value={palette} onChange={(e) => setPalette(e.target.value as Palette)}>
                    {PALETTE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
                <button className="eagle-row cursor-pointer text-[13px]" onClick={() => { setKitPanel(true); setHeaderMenu(false); }}>
                  <span aria-hidden>◈</span> Kit Library
                </button>
                <span className="eagle-row text-[11px] text-muted">Local-first · nothing leaves this browser</span>
              </span>
            )}
          </button>
        </div>
      </header>

{keyPanel && (
        <ModelAccessHub
          apiBase={routerConfig.apiBase}
          buildSha={__EAGLEFORGE_BUILD__}
          onClose={() => setKeyPanel(false)}
          onApply={(slot: ProviderSlot, key: string | undefined, ms: ModelSettings) => {
            setByokKey(key);
            routerConfig.provider = slot;
            routerConfig.modelOverride = ms.mode === 'pinned' ? ms.pinnedModel : undefined;
            setModelSettingsUi(ms);
            setModelStatus(key ? 'available' : 'unknown');
            addLog(`model access: ${ms.mode === 'pinned' ? `${ms.pinnedModel} (pinned)` : 'auto routing'} via ${slot}${key ? '' : ' — server fallback'}`);
          }}
        />
      )}
      {kitPanel && (
        <KitLibrary onClose={() => setKitPanel(false)} onAddTool={addKitToolCard} />
      )}

      <div className="flex flex-1 gap-4 min-h-0">
        {/* the rail — flat on the page ground, under the bar */}
        <nav className="sticky top-14 flex h-fit w-14 shrink-0 flex-col items-center gap-1 py-4" aria-label="Areas">
          {AREAS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setArea(id)} title={label} aria-label={label} aria-current={area === id ? 'page' : undefined}
              className={`flex h-11 w-11 items-center justify-center rounded-md transition-colors ${area === id ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-muted hover:bg-[var(--row-bg)] hover:text-ink-2'}`}>
              <Icon size={18} />
            </button>
          ))}
        </nav>

        <main className="flex-1 overflow-auto pb-2">
          {area === 'home' && (
            <div className="mx-auto mt-4 max-w-6xl space-y-4">
              <div className="eagle-hero eagle-settle p-8">
                <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(300px,420px)]">
                <div className="min-w-0">
                <div className="eagle-eyebrow">{greeting} — EagleForge, the model-optional AI workspace</div>
                <h1 className="font-display mt-3 text-4xl leading-[1.06] text-ink xl:text-5xl">Describe it. Drop your data.<br />Get a working app.</h1>
                <p className="mt-2 max-w-[62ch] text-sm text-muted">Parsed and executed locally. With a model connected, only a bounded context — schema, aggregates, excerpts — goes to it. Works with or without a model key.</p>
                <textarea
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  className="eagle-panel mt-4 h-24 w-full max-w-[65ch] resize-y p-3 text-sm outline-none"
                  placeholder="Ask, speak or add context…"
                />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button onClick={() => void buildWorkspace()} disabled={busy} className="eagle-btn eagle-btn-primary px-5">
                    <IconBolt size={14} /> {busy ? 'Working…' : 'Build workspace'}
                  </button>
                  <button onClick={() => void loadFixture()} disabled={busy} className="eagle-btn eagle-btn-ghost">
                    <IconGrid size={14} /> Try sample data
                  </button>
                  <label className="eagle-btn eagle-btn-ghost cursor-pointer">
                    <IconUpload size={14} /> Browse files
                    <input
                      id="file-input"
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const picked = [...(e.target.files ?? [])];
                        e.target.value = '';
                        void routeDropped(picked);
                      }}
                    />
                  </label>
                  <button onClick={() => setArea('lens')} className="eagle-btn eagle-btn-ghost">
                    <IconMic size={14} /> Speak it
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="eagle-chip bg-[var(--chip)] text-ink-2">1 · Plan</span>
                  <span className="text-muted">→</span>
                  <span className="eagle-chip bg-[var(--chip)] text-ink-2">2 · Execute locally</span>
                  <span className="text-muted">→</span>
                  <span className="eagle-chip bg-[var(--chip)] text-ink-2">3 · Verify</span>
                  <span className="ml-auto text-[11px] text-muted">open-weight models · local-first · bounded context</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-muted">Try:</span>
                  {RECIPES.map((r) => (
                    <button key={r.label} onClick={() => { setObjective(r.objective); if (r.sample === 'pricing') void loadFixture(); else if (r.sample === 'generic') void ingest(SALES_SAMPLE_NAME, SALES_SAMPLE_CSV); }}
                      className="eagle-chip bg-[var(--chip)] text-ink-2 hover:text-ink"
                      title="Fills the objective — sample recipe">
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="@container mt-4" data-testid="template-launchers">
                  <div className="eagle-eyebrow mb-2">Business recipes &amp; studio templates — one click, the same kernel</div>
                  <div className="grid grid-cols-1 gap-2 @lg:grid-cols-2">
                    <button data-testid="template-business-recipes" onClick={() => setRecipesOpen(true)} disabled={busy}
                      className="eagle-panel eagle-panel-hover p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 @lg:col-span-2"
                      title={`${RECIPE_COUNT} business recipes — declarative launches over the five studios; readiness is derived from your data and the live registry`}>
                      <div className="text-sm font-semibold text-ink">Business recipes — {RECIPE_COUNT} across {RECIPE_FAMILIES.length} families</div>
                      <div className="mt-1 line-clamp-2 text-xs text-muted">Invoice reconciliation · KPI explorer · contract comparison · pipeline analytics · dataset explorer… each opens a real studio with the objective set and the steps guided.</div>
                      <div className="eagle-mono mt-2 text-[10px] text-muted">readiness derived from your data + the registry · never loads a sample over your files</div>
                    </button>
                    {(Object.values(TEMPLATES) as WorkspaceTemplate[]).filter((t) => t.id !== 'combined-workstation').map((t) => (
                      <button key={t.id} data-testid={`template-${t.id}`} onClick={() => void launchTemplate(t.id)} disabled={busy}
                        className="eagle-panel eagle-panel-hover p-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
                        title={`${t.tagline} ${t.limitations.join(' ')}`}>
                        <div className="text-sm font-semibold text-ink">{t.title}</div>
                        <div className="mt-1 line-clamp-2 text-xs text-muted">{t.tagline}</div>
                        <div className="eagle-mono mt-2 text-[10px] text-muted">v{t.version} · {t.sample ? 'sample data' : 'pick a file'}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['25+ formats in', 'DAG runs in your browser', 'Model-optional — works keyless', 'Verified receipts · honest exports'].map((t) => (
                    <span key={t} className="eagle-chip bg-[var(--chip)] text-muted">{t}</span>
                  ))}
                </div>
                </div>
                <div className="hidden min-w-0 xl:block">
                  <div className="relative h-60 overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--well)]">
                    {SHOTS.map((sh, i) => (
                      <img key={sh.src} src={`${import.meta.env.BASE_URL}shots/${sh.src}`} alt={sh.caption}
                        className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-700 ${i === shotIdx ? 'opacity-100' : 'opacity-0'}`} />
                    ))}
                  </div>
                  <div className="mt-2 text-center text-[11px] text-muted">{SHOTS[shotIdx].caption}</div>
                </div>
                </div>
              </div>

              {recipesOpen && (
                <div className="eagle-card eagle-settle p-4" data-testid="recipe-gallery">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="eagle-label">Business recipes — {recipeRows.length} of {RECIPE_COUNT}</div>
                    <input data-testid="recipe-search" aria-label="Search recipes" value={recipeQuery} onChange={(e) => setRecipeQuery(e.target.value)}
                      placeholder="Search — invoice, kpi, contract, churn, pipeline…"
                      className="eagle-row min-w-[12rem] flex-1 bg-transparent text-xs text-ink-2 outline-none placeholder:text-muted" />
                    <select data-testid="recipe-family" aria-label="Recipe family" value={recipeFamily} onChange={(e) => setRecipeFamily(e.target.value)}
                      className="eagle-row bg-transparent text-xs text-ink-2 outline-none">
                      {['All families', ...RECIPE_FAMILIES].map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <button className="eagle-collapse" title="Close the gallery" onClick={() => setRecipesOpen(false)}>✕</button>
                  </div>
                  <div className="mt-1 text-[11px] text-muted">Runs now · Guided (opens the studio with this objective — specialized steps guided) · Needs input · Preview only. Ranked for: “{recipeQuery || objective}”</div>
                  <div className="mt-3 grid grid-cols-1 gap-1.5 md:grid-cols-2" data-testid="recipe-list">
                    {recipeRows.map(({ r, rd, rec }) => (
                      <button key={r.id} data-testid={`recipe-${r.id}`} data-level={rd.level} onClick={() => setPendingRecipeId(r.id)}
                        className="eagle-panel eagle-panel-hover p-3 text-left" title={r.tagline}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-ink">{r.title}{rec && <span className="ml-1.5 text-[10px] font-normal text-[var(--accent)]">· recommended</span>}</div>
                          <span className={`eagle-chip shrink-0 ${recipeTone(rd.level)}`}>{rd.label}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted">{r.family} · on {TEMPLATES[r.baseTemplateId].title}</div>
                        <div className="mt-1 line-clamp-2 text-xs text-ink-2">{r.tagline}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {pendingRecipe && pendingReadiness && (
                <div className="eagle-card-strong eagle-settle p-5" data-testid="recipe-launch">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="eagle-label">{pendingRecipe.family} · on {TEMPLATES[pendingRecipe.baseTemplateId].title} · {pendingRecipe.id}</div>
                      <div className="font-display mt-1 text-xl text-ink">{pendingRecipe.title}</div>
                      <div className="mt-1 text-sm text-muted">{pendingRecipe.tagline}</div>
                    </div>
                    <button className="eagle-collapse" title="Close" onClick={() => setPendingRecipeId(null)}>✕</button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className={`eagle-chip ${recipeTone(pendingReadiness.level)}`}>{pendingReadiness.label}</span>
                    <span className="eagle-chip bg-[var(--chip)] text-muted">needs: {pendingRecipe.inputRequirements}</span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-ink-2" data-testid="recipe-launch-detail">
                    {pendingReadiness.detail.map((d, i) => <li key={i}>· {d}</li>)}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {currentSource.ok && pendingReadiness.level !== 'preview' && (
                      <button data-testid="recipe-launch-current" className="eagle-btn eagle-btn-primary px-4 py-1.5 text-xs" onClick={() => void launchRecipe(pendingRecipe, 'current')}>
                        Use what is here — {currentSource.label}
                      </button>
                    )}
                    {sampleAllowed && (
                      <button data-testid="recipe-launch-sample" className="eagle-btn eagle-btn-ghost px-3 py-1.5 text-xs" title="Synthetic sample (sales by region) — labeled as synthetic; only offered when no real table is loaded"
                        onClick={() => void launchRecipe(pendingRecipe, 'sample')}>Try with sample data</button>
                    )}
                    {pendingReadiness.level !== 'preview' && (
                      <button data-testid="recipe-launch-browse" className="eagle-btn eagle-btn-ghost px-3 py-1.5 text-xs" onClick={() => void launchRecipe(pendingRecipe, 'browse')}>Browse files…</button>
                    )}
                  </div>
                  <div className="mt-2 text-[11px] text-muted">Never loads a sample over your data. Verify: {pendingRecipe.verification}</div>
                </div>
              )}

              {modelStatus !== 'available' && !connectCardDismissed && (
                <div className="eagle-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-ink">✦ Connect a model — unlock AI composition</div>
                      <div className="mt-1 text-xs text-muted">Deterministic mode already works. Add a key and the model composes bespoke workspaces from your objective.</div>
                    </div>
                    <button className="eagle-collapse" title="Dismiss" onClick={() => { localStorage.setItem('eagleforge.hubcard', '1'); setConnectCardDismissed(true); }}>✕</button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="eagle-chip bg-[var(--chip)] text-ink-2">1 · Pick a provider — Fireworks · Nexus · Z.ai</span>
                    <span className="text-muted">→</span>
                    <span className="eagle-chip bg-[var(--chip)] text-ink-2">2 · Paste your key — held in this browser, used only via the proxy</span>
                    <span className="text-muted">→</span>
                    <span className="eagle-chip bg-[var(--chip)] text-ink-2">3 · Pick a model from the live catalog</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button onClick={() => setKeyPanel(true)} className="eagle-btn eagle-btn-primary px-4 py-1.5 text-xs">Open Model Access →</button>
                    <button onClick={() => setKeyHelpOpen((v) => !v)} className="eagle-btn eagle-btn-ghost px-3 py-1.5 text-xs">How do I get a key?</button>
                    {keyHelpOpen && (
                      <div className="mt-2 w-full space-y-1 text-[11px] text-muted">
                        <div>· Fireworks — <span className="eagle-mono">console.fireworks.ai → API keys</span> · key looks like <span className="eagle-mono">fw_…</span></div>
                        <div>· Z.ai — <span className="eagle-mono">z.ai → Coding Plan (or API) → keys</span> · key looks like <span className="eagle-mono">id.secret</span></div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {sessions.length > 0 && (
                <div className="eagle-hero eagle-settle-2 p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="eagle-label">Continue</div>
                      <div className="mt-1 text-lg font-semibold">{sessions[0].title}</div>
                      <div className="mt-0.5 text-[11px] text-white/50">saved {new Date(sessions[0].savedAt).toLocaleString()} · restore brings back the committed snapshot</div>
                    </div>
                    <button className="eagle-btn eagle-btn-primary px-4" onClick={() => void restoreSession(sessions[0].id)}>Restore workspace</button>
                  </div>
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="eagle-card eagle-settle-2 p-4">
                  <div className="eagle-label">Suggested next</div>
                  {suggestions.map((sg) => (
                    <div key={sg.id} className="eagle-panel mt-2 flex items-center justify-between gap-3 p-3">
                      <div className="text-sm text-ink-2">{sg.text}</div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button className="eagle-btn eagle-btn-primary px-3 py-1 text-xs" onClick={sg.apply}>Apply</button>
                        <button className="eagle-btn eagle-btn-ghost px-2 py-1 text-xs" onClick={() => dismissSuggestion(sg.id)}>Later</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {sessions.length > 0 && (
                <div className="eagle-card eagle-settle-2 p-5">
                  <div className="flex items-center justify-between">
                    <div className="eagle-label">Recent sessions</div>
                    <span className="text-[11px] text-muted">saved on this device</span>
                  </div>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {sessions.slice(0, 8).map((s) => (
                      <div key={s.id} className="eagle-panel eagle-panel-hover flex w-44 shrink-0 flex-col justify-between p-3">
                        <button className="text-left" onClick={() => void restoreSession(s.id)}>
                          <div className="flex items-center gap-2 text-sm font-medium text-ink">
                            {s.businessVerified ? <IconCheck size={13} className="text-ok" /> : <span className="h-3 w-3 rounded-full bg-warn" />}
                            <span className="truncate">{s.title}</span>
                          </div>
                          <div className="mt-1 text-[11px] text-muted">{new Date(s.savedAt).toLocaleTimeString()}</div>
                        </button>
                        <button className="self-end text-[11px] text-muted hover:text-ink-2" onClick={() => void removeSession(s.id)}>remove</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="eagle-card eagle-settle-2 p-4">
                  <div className="eagle-label">Builds</div>
                  <div className="eagle-num mt-1 text-4xl text-ink">{sessions.length}</div>
                </div>
                <div className="eagle-card eagle-settle-2 p-4" style={{ background: 'var(--tint-data)' }}>
                  <div className="eagle-label">Verified</div>
                  <div className="eagle-num mt-1 text-4xl text-ink">{sessions.filter((sx) => sx.businessVerified).length}</div>
                </div>
                <div className="eagle-card eagle-settle-2 p-4" style={{ background: 'var(--tint-ai)' }}>
                  <div className="eagle-label">Memories</div>
                  <div className="eagle-num mt-1 text-4xl text-ink">{memoryBlock(world.sessionId, 99).length}</div>
                </div>
                <div className="eagle-card eagle-settle-2 p-4" style={{ background: 'var(--tint-coral)' }}>
                  <div className="eagle-label">Artifacts</div>
                  <div className="eagle-num mt-1 text-4xl text-ink">{world.artifacts.length}</div>
                </div>
              </div>

              <div className="eagle-card eagle-settle-3 p-5" style={{ background: 'var(--tint-money)' }}>
                <div className="eagle-label">Today</div>
                <div className="font-display mt-1 text-xl leading-snug text-ink">“{objective.trim() || 'Describe an objective — EagleForge turns it into a verified workspace.'}”</div>
                <div className="eagle-label mt-2">your words, set in type — the workspace remembers</div>
              </div>

              <div className="eagle-card eagle-settle-3 p-4">
                <div className="eagle-label">Activity — runs per day, last 8 weeks</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {heatmapArr.map((count, i) => (
                    <div
                      key={i}
                      title={heatmapLabels[i]}
                      className={`h-6 w-6 rounded-lg ${count ? '' : 'opacity-35'}`}
                      style={{ background: count ? `color-mix(in srgb, var(--accent) ${Math.round(Math.min(1, 0.3 + count * 0.28) * 100)}%, transparent)` : 'var(--row-bg)' }}
                    />
                  ))}
                </div>
                <div className="eagle-label mt-3">Log</div>
                <div className="eagle-mono mt-2 space-y-1 text-[11px] text-muted">
                  {log.length === 0 ? (
                    <div className="flex items-center gap-1.5">drop files or folders anywhere — every step reports here <span className="inline-block h-3 w-1.5 animate-pulse bg-ok" /></div>
                  ) : log.slice(0, 8).map((l, i) => <div key={i}>{l}</div>)}
                </div>
              </div>

              {firstRun && (
                <div className="eagle-card eagle-settle-3 flex items-start justify-between p-4">
                  <div>
                    <div className="eagle-label">First time here</div>
                    <p className="mt-1 max-w-[60ch] text-xs leading-relaxed text-muted">
                      Every workspace EagleForge builds is real: plans execute in your browser, numbers come from your data,
                      and nothing ships without a validator. Sessions save locally — files are parsed here; only a bounded context reaches a connected model.
                    </p>
                  </div>
                  <button className="eagle-btn eagle-btn-ghost px-2 py-0.5" onClick={() => { localStorage.setItem('eagleforge.seen', '1'); setFirstRun(false); }}>Got it</button>
                </div>
              )}
            </div>
          )}

          {area === 'canvas' && (
            <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
            {workspaceSpec ? (
              <>
                {/* layout modes — one spec, three presentations; state survives switches (UI-01/02) */}
                <div className="mb-3 flex items-center gap-2" data-testid="mode-switcher">
                  <span className="eagle-label">Layout</span>
                  <div className="flex gap-1">
                    {(['liquid', 'workstation', 'focus'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setLayoutMode(m)}
                        title={`${m} layout — same workspace, state preserved`}
                        className={`eagle-chip capitalize ${layoutMode === m ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink'}`}
                      >{m}</button>
                    ))}
                  </div>
                </div>
                {batchProgress && (
                  <div className="eagle-card mb-3 flex items-center gap-3 px-4 py-2">
                    <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-[var(--accent)]" />
                    <span className="text-sm text-ink-2">building workspace {batchProgress.done + 1} of {batchProgress.total}…</span>
                  </div>
                )}
                {lastBatch && lastBatch.length > 1 && (
                  <div className={`eagle-batchbar eagle-panel mb-3 px-3 py-2 ${batchProgress ? 'eagle-busy' : ''}`}>
                    <div className="eagle-label">Built from this drop — {lastBatch.length} studios · viewing {viewingId === lastBatch[lastBatch.length - 1].id ? 'latest' : 'earlier'}</div>
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                      {lastBatch.map((b) => (
                        <button
                          key={b.id}
                          onClick={() => { setViewingId(b.id); void restoreSession(b.id); }}
                          className={`eagle-chip shrink-0 ${viewingId === b.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink'}`}
                          title={`Restore ${b.title}`}
                        >
                          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: b.kind === 'document' ? 'var(--accent)' : b.kind === 'table' ? 'var(--chart-secondary)' : b.kind === 'audio' ? 'var(--ok)' : b.kind === 'video' ? 'var(--danger)' : 'var(--warn)' }} />
                          {b.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {lastBatch && lastBatch.length > 1 && (() => {
                  const batchPdfs = lastBatchFilesRef.current.filter((f) => f.kind === 'pdf').length;
                  return (
                    <div data-testid="doc-options" className="eagle-panel mb-3 flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="eagle-label">This drop · {lastBatch.length} workspaces</span>
                      <span className="text-[11px] text-muted">switch between them above, or</span>
                      {batchPdfs >= 2 && (
                        <button onClick={() => void mergeBatchPdfs()} disabled={!!batchProgress} className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs disabled:opacity-40" title={`Copy all ${batchPdfs} PDFs into one PDF — locally, layout preserved — and open it as a single Document Studio`}>
                          <IconMerge size={14} className="mr-1 inline" />Merge {batchPdfs} PDFs into one
                        </button>
                      )}
                      <button onClick={() => void buildCombinedStudio(lastBatchFilesRef.current)} disabled={!!batchProgress} className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs disabled:opacity-40" title="Merge this drop into one linked workstation">
                        <IconGrid size={14} className="mr-1 inline" />Combine into one workstation
                      </button>
                    </div>
                  );
                })()}
                {(plan?.workspaceId === 'audio-studio' || plan?.workspaceId === 'video-inspector') && mediaFile && (
                  <div className="eagle-card eagle-settle mb-3 p-4" style={{ background: 'var(--tint-media)' }}>
                    <div className="eagle-label">✦ What can I do with this {plan?.workspaceId === 'audio-studio' ? 'audio' : 'video'}?</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(plan?.workspaceId === 'audio-studio'
                        ? [
                            { label: '🎙 Voice profile — pitch & delivery (local DSP)', run: () => void runVoiceProfile(mediaFile) },
                            { label: '📊 Loudness per second', run: () => void runLoudness(mediaFile) },
                            { label: '🌈 Spectrogram (local FFT)', run: () => void runSpectrogram(mediaFile) },
                            ...(fwUsableProvider(routerConfig.provider) || currentKeys().hasFireworksKey
                              ? [{ label: '✦ Transcribe (whisper-v3)', run: () => void runTranscribe(mediaFile) }]
                              : [{ label: '🔑 Connect a Fireworks key → enable Transcribe', run: () => setKeyPanel(true) }]),
                          ]
                        : [
                            { label: '🖼 Contact sheet — sampled frames (local)', run: () => void runContactSheet(mediaFile) },
                            { label: '✦ Describe key frames (vision)', run: () => void runDescribeFrames(mediaFile) },
                          ]
                      ).map((c) => (
                        <button key={c.label} disabled={!!mediaBusy} onClick={c.run} className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs disabled:opacity-40">{c.label}</button>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="eagle-label">Clip editor</span>
                      <input id="clip-start" type="number" min={0} step={0.5} defaultValue={0} aria-label="clip start seconds" className="eagle-row w-16 bg-transparent text-xs text-ink-2 outline-none px-2 py-1" />
                      <input id="clip-end" type="number" min={0} step={0.5} defaultValue={2} aria-label="clip end seconds" className="eagle-row w-16 bg-transparent text-xs text-ink-2 outline-none px-2 py-1" />
                      <button
                        disabled={!!mediaBusy}
                        onClick={() => {
                          const s = Number((document.getElementById('clip-start') as HTMLInputElement | null)?.value ?? 0);
                          const en = Number((document.getElementById('clip-end') as HTMLInputElement | null)?.value ?? 2);
                          void runClip(mediaFile, s, en);
                        }}
                        className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs disabled:opacity-40"
                      >✂ Export clip (WAV)</button>
                    </div>
                    {mediaBusy && <div className="mt-2 text-xs text-muted">running {mediaBusy}…</div>}
                    <div className="mt-2 text-[11px] text-muted">Every option runs locally in this browser — results land as cards in the workspace.</div>
                  </div>
                )}
                {plan?.workspaceId === 'analytics-studio' && tableCtx && (
                  <div className="eagle-card eagle-settle mb-3 p-4" style={{ background: 'var(--tint-data)' }}>
                    <div className="eagle-label">✦ What can I do with this data? — {tableCtx.groupBy} × {tableCtx.valueColumn}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        `Top 10 ${tableCtx.valueColumn} by ${tableCtx.groupBy}`,
                        `Count records per ${tableCtx.groupBy}`,
                        `Min and max ${tableCtx.valueColumn} by ${tableCtx.groupBy}`,
                      ].map((label) => (
                        <button
                          key={label}
                          disabled={!!mediaBusy}
                          onClick={() => void runTableSuggestion(label, tableCtx)}
                          className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs disabled:opacity-40"
                        >
                          {label}
                        </button>
                      ))}
                      <label className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs cursor-pointer">
                        ⚭ Join with another CSV
                        <input
                          id="join-input"
                          type="file"
                          accept=".csv,text/csv"
                          className="hidden"
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) void runJoin(f); e.target.value = ''; }}
                        />
                      </label>
                    </div>
                    <div className="mt-2 text-[11px] text-muted">Chips run real SQL on the local DuckDB engine — results land as cards.</div>
                  </div>
                )}
                {dropBrief && (
                  <div className="eagle-card eagle-settle mb-3 p-5">
                    <div className="eagle-label">Drop brief — instant classification ({dropBrief.total} file{dropBrief.total === 1 ? '' : 's'})</div>
                    <p className="mt-1 text-sm text-ink">{dropBrief.intent}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {dropBrief.families.map((f) => (
                        <span key={f.family} className="eagle-chip bg-[var(--chip)] text-ink-2">
                          {f.family} × {f.count}{f.parseable ? '' : ' · detected'}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        className="eagle-chip bg-[var(--accent-soft)] text-[var(--accent)] hover:text-ink"
                        title="Set this as the objective"
                        onClick={() => setObjective(dropBrief.suggestedObjective)}
                      >
                        ✎ {dropBrief.suggestedObjective}
                      </button>
                      {dropBrief.plannedActions.map((a) => (
                        <span key={a} className="eagle-chip bg-[var(--chip)] text-muted">{a}</span>
                      ))}
                    </div>
                  </div>
                )}
                {plan?.workspaceId === 'image-studio' && modelStatus === 'available' && (
                  <div className="eagle-card mb-3 flex flex-wrap items-center gap-3 px-4 py-2">
                    <button
                      className="eagle-btn eagle-btn-primary px-3 py-1 text-xs"
                      disabled={visionBusy || !lastImageFile.current}
                      onClick={() => void runVisionDescribe()}
                    >
                      ✦ {visionBusy ? 'Looking…' : 'Describe with AI'}
                    </button>
                    {visionBullets && (visionBullets.length
                      ? <ul className="min-w-0 flex-1 text-xs text-ink-2">{visionBullets.map((b, i) => <li key={i}>• {b}</li>)}</ul>
                      : <span className="text-xs text-muted">vision unavailable for this image</span>)}
                  </div>
                )}
                {plan?.workspaceId === 'image-studio' && (
                  <div className="eagle-card mb-3 flex flex-wrap items-center gap-3 px-4 py-2">
                    <label className="eagle-btn eagle-btn-ghost px-3 py-1 text-xs cursor-pointer">
                      ⚖ Compare with another image
                      <input
                        id="compare-input"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) void runImageCompare(f); e.target.value = ''; }}
                      />
                    </label>
                    <span className="text-[11px] text-muted">side-by-side + byte stats, fully local — observable properties only</span>
                  </div>
                )}
                {activeRecipe && (
                  <div className="eagle-card eagle-settle mb-3 p-4" data-testid="recipe-banner" style={{ background: 'var(--tint-ai)' }}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="eagle-label">Recipe — {activeRecipe.family} · {activeRecipe.id}</div>
                        <div className="mt-1 text-sm font-semibold text-ink">{activeRecipe.title} <span className="font-normal text-muted">· on {TEMPLATES[activeRecipe.baseTemplateId].title}</span></div>
                        <div className="mt-0.5 text-xs text-muted">{activeRecipe.tagline}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {recipeOnSample && (
                          <span className="eagle-chip bg-warn/10 text-warn" data-testid="recipe-sample-note" title="This workspace runs over the synthetic sales fixture — not your data. Drop your own table and relaunch the recipe to run it for real.">
                            sample data — synthetic
                          </span>
                        )}
                        <button className="eagle-collapse" title="Dismiss the recipe banner (the workspace stays)" onClick={() => { activeRecipeRef.current = null; setActiveRecipe(null); }}>✕</button>
                      </div>
                    </div>
                    <ol className="mt-2 grid gap-1 text-xs text-ink-2 sm:grid-cols-2" data-testid="recipe-steps">
                      {activeRecipe.steps.map((s, i) => (
                        <li key={i} className="flex gap-2"><span className="eagle-mono shrink-0 text-muted">0{i + 1}</span><span>{s}</span></li>
                      ))}
                    </ol>
                    <div className="mt-2 flex flex-wrap items-center gap-2" data-testid="recipe-followups">
                      <span className="eagle-label">Next — ask the agent</span>
                      {activeRecipe.followUps.map((f) => (
                        <button key={f} className="eagle-chip bg-[var(--chip)] text-ink-2 hover:text-ink" title="Sent to the copilot as an intent — resolved to real tools through the kernel, never a canned answer" onClick={() => void agentAct(f)}>{f}</button>
                      ))}
                    </div>
                    <div className="mt-2 text-[11px] text-muted">Verify: {activeRecipe.verification} · {activeRecipe.limitations[0]}</div>
                  </div>
                )}
                {plan?.workspaceId === 'document-studio' && docSource && docSource.workspaceId === world.workspaceId && (
                  <DocumentSourceViewer
                    file={docSource.file} kind={docSource.kind} height={docViewH}
                    onHeightChange={(h) => { setDocViewH(h); try { localStorage.setItem('eagleforge.docViewH', String(h)); } catch { /* preference only */ } }}
                    onHeightReset={() => { setDocViewH(560); try { localStorage.setItem('eagleforge.docViewH', '560'); } catch { /* preference only */ } }}
                  />
                )}
                <WorkspaceRenderer spec={workspaceSpec} ctx={renderContext} mode={layoutMode} />
              </>
              ) : (
              <div className="eagle-card eagle-settle mt-10 p-8"><div className="text-sm font-medium text-ink-2">Canvas is empty</div><p className="mt-1 max-w-[60ch] text-xs text-muted">Head to Home, describe an objective and drop a dataset — the workspace composes here, bound to verified computation.</p></div>
              )}
            </div>
            {layoutMode !== 'focus' && (
              <button
                onClick={() => setCopilotOpen((v) => !v)}
                aria-expanded={copilotOpen}
                title="Agent copilot — reasoning, tasks, jobs, events"
                className={copilotFabCls}
              >
                ✦ Copilot
              </button>
            )}
            {copilotOpen && (
              <button
                aria-label="Close copilot"
                className={copilotBackdropCls}
                onClick={() => setCopilotOpen(false)}
              />
            )}
            </div>
          )}

          {area === 'lens' && (
            <>
              <div className={`eagle-card mb-3 flex items-center gap-3 px-4 py-2 ${capturing ? 'border-danger/40' : ''}`}>
                <button onClick={() => void toggleCapture()} className={`eagle-btn ${capturing ? 'eagle-btn-primary' : 'eagle-btn-ghost'} px-3 py-1 text-xs`}>
                  {capturing ? '⏺ Stop screen capture' : '⏺ Capture screen (consent)'}
                </button>
                {capturing && <span className="eagle-chip animate-pulse bg-danger/15 text-danger">● screen capture LIVE — visible indicator · no recording · no storage</span>}
                {!capturing && <span className="text-[11px] text-muted">consent-based capture — the indicator stays visible for the entire session</span>}
              </div>
              <LensPanel />
            </>
          )}

          {area === 'control' && (
            <div className="eagle-card mt-4 p-6">
              <div className="font-semibold text-ink">Eagle Control — execution trace</div>
              {!snapshot ? <div className="mt-2 text-xs text-muted">no runs yet — build a workspace from Home</div> : (
                <div className="mt-3 space-y-1 font-mono text-xs">
                  <div className={snapshot.businessVerification === 'failed' ? 'text-warn' : snapshot.businessVerification === 'passed' ? 'text-ok' : 'text-muted'}>
                    business constraints: {snapshot.businessVerification.toUpperCase()}
                  </div>
                  <div className={snapshot.executionVerified ? 'text-ok' : 'text-warn'}>
                    {/* matrix label — identical to the header badge (kernel contract #4: one verification vocabulary) */}
                    execution: {badge.label}{snapshot.executionVerified ? '' : ' · nodes incomplete'} · run {snapshot.runId.slice(0, 8)} · inputVersion {snapshot.inputVersion}
                  </div>
                  {receipt?.nodes.map((n) => (
                    <div key={n.nodeId} className="flex items-center gap-2">
                      <span className={n.status === 'succeeded' ? 'text-ok' : 'text-warn'}>{n.status === 'succeeded' ? '✓' : '⚠'}</span>
                      <span className="text-ink-2">{n.nodeId}</span>
                      <span className="text-muted">{n.durationMs}ms{n.cached ? ' (cached)' : ''}</span>
                      {n.validation.map((v) => <span key={v.validator} className="text-muted">[{v.validator}: {v.valid ? 'ok' : 'FAIL'}]</span>)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {area === 'vault' && (
            <div className="eagle-card mt-4 p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold text-ink">Eagle Vault — artifacts & memory</div>
                <div className="flex gap-1">
                  <button onClick={() => setVaultTab('artifacts')} className={`eagle-chip ${vaultTab === 'artifacts' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink'}`}>Artifacts</button>
                  <button onClick={() => setVaultTab('lab')} className={`eagle-chip ${vaultTab === 'lab' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink'}`}>Quality Lab</button>
                </div>
              </div>
              {vaultTab === 'lab' ? (
                <div className="mt-3"><QualityLab buildSha={__EAGLEFORGE_BUILD__} /></div>
              ) : world.artifacts.length === 0 ? (
                <div className="mt-2 text-xs text-muted">no artifacts yet — drop a file from Home</div>
              ) : (
                <div className="mt-3 space-y-1 text-xs">
                  {world.artifacts.map((a) => <div key={a.id}>▤ {a.name} <span className="text-muted">({a.kind}{a.byteSize ? `, ${a.byteSize}B` : ''})</span></div>)}
                </div>
              )}
              <div className="eagle-panel mt-4 p-4" style={{ background: 'var(--tint-ai)' }}>
                <div className="eagle-label">What this workspace remembers — session memory</div>
                <div className="mt-2 space-y-1.5">
                  {memoryTick >= 0 && memoryBlock(world.sessionId, 8).length === 0 ? (
                    <div className="text-xs text-muted">nothing yet — compositions, adjustments and fallbacks are remembered here</div>
                  ) : memoryTick >= 0 && memoryBlock(world.sessionId, 8).map((m) => (
                    <div key={m.at} className="eagle-row">
                      <span className="eagle-row-icon" aria-hidden>{m.kind === 'compose' ? '✦' : m.kind === 'fallback' ? '⚠' : m.kind === 'vision' ? '◉' : '·'}</span>
                      <span className="min-w-0 flex-1 truncate text-xs text-ink-2">{m.text}</span>
                      <span className="eagle-row-value eagle-mono">{new Date(m.at).toLocaleTimeString()}</span>
                      <button
                        title="Forget this memory (MEMORY-02 — revocable)"
                        className="shrink-0 text-[10px] text-muted hover:text-danger"
                        onClick={() => { forget(world.sessionId, m.at); setMemoryTick((t) => t + 1); }}
                      >✕</button>
                    </div>
                  ))}
                </div>
                {memoryTick >= 0 && memoryBlock(world.sessionId, 8).length > 0 && (
                  <button
                    className="eagle-btn eagle-btn-ghost px-2 py-0.5 text-[10px] mt-2"
                    onClick={() => { for (const m of memoryBlock(world.sessionId, 99)) forget(world.sessionId, m.at); setMemoryTick((t) => t + 1); }}
                  >Forget all — revoke this session's memory</button>
                )}
                </div>
            </div>
          )}
        </main>
        {area === 'canvas' && (
              <aside className={copilotAsideCls} style={{ width: copilotW }}>
                {/* the rule between the stage and the copilot — drag it (or focus it and use the arrows); the width persists */}
                <SplitHandle
                  orientation="vertical" invert value={copilotW} min={280} max={720} step={16}
                  onChange={setCopilotW} onCommit={(w) => { try { localStorage.setItem('eagleforge.copilotW', String(w)); } catch { /* preference only */ } }}
                  label="Resize the copilot" data-testid="copilot-resize"
                  className={`inset-y-0 -left-1 ${layoutMode === 'workstation' ? 'hidden lg:block' : 'hidden xl:block'}`}
                />
                <div className={copilotInnerCls}>
                  {/* ── header — controls only; diagnostics never lead ── */}
                  <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[var(--hairline)] px-3 py-2">
                    {/* Copilot at rest, Agent at work — the heading names the state honestly */}
                    <span data-testid="copilot-heading" className="inline-flex items-center gap-1.5 font-display text-[17px] leading-none text-ink">
                      {agentBusy ? 'Agent' : 'Copilot'}
                      {agentBusy && <span aria-hidden className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />}
                    </span>
                    <div className="flex items-center gap-1">
                      {agentBusy && (
                        <button data-testid="agent-stop" title="Stop the agent loop — it reports what completed" className="eagle-btn eagle-btn-danger px-2 py-1 text-[11px]" onClick={() => { const c = agentAbortRef.current; if (c) c.abort(); }}>■ stop</button>
                      )}
                      <button data-testid="agent-new-chat" title="+ New chat — a fresh conversation in this workspace: history and task tree start over, verified facts and tables stay" className="eagle-btn eagle-btn-ghost px-2 py-1 text-[11px]" onClick={agentNewChat}>＋ New chat</button>
                      <button data-testid="agent-trace-toggle" title="Diagnostics — run flow, jobs, kernel events, memory, model reasoning and the execution trace" aria-expanded={traceOpen} className={`eagle-btn eagle-btn-ghost px-2 py-1 text-[11px] ${traceOpen ? 'border-[var(--accent)] text-accent' : ''}`} onClick={() => setTraceOpen((v) => { const next = !v; try { localStorage.setItem('eagleforge.trace', next ? 'open' : 'closed'); } catch { /* preference only */ } return next; })}>{traceOpen ? 'hide trace' : 'trace'}</button>
                      <button className={copilotCloseCls} aria-label="Close copilot" onClick={() => setCopilotOpen(false)}>✕</button>
                    </div>
                  </div>
                  {/* run flow — real kernel events, one quiet line */}
                  <div data-testid="flow-checklist" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--hairline)] px-4 py-2 text-[11px]">
                    {(() => {
                      const types = new Set(eventList.map((e) => e.type));
                      const steps: Array<{ label: string; state: 'done' | 'live' | 'idle' }> = [
                        { label: 'Sources profiled', state: types.has('file.profiled') || types.has('dataset.loaded') ? 'done' : 'idle' },
                        { label: 'Studio committed', state: types.has('workspace.committed') ? 'done' : 'idle' },
                      ];
                      if (agentStream) steps.push({ label: agentStream.phase === 'repairing' ? 'Repairing plan' : agentStream.phase === 'composing' ? 'Model upgrade' : 'Reasoning', state: 'live' });
                      return steps.map((s) => (
                        <span key={s.label} className="inline-flex items-center gap-1.5">
                          <span aria-hidden className={`${s.state === 'done' ? 'text-ok' : s.state === 'live' ? 'animate-pulse text-warn' : 'text-muted'}`}>{s.state === 'done' ? '✓' : s.state === 'live' ? '⟳' : '○'}</span>
                          <span className={s.state === 'idle' ? 'text-muted' : 'text-ink-2'}>{s.label}</span>
                        </span>
                      ));
                    })()}
                  </div>
                  {/* ── the conversation (or, on demand, the trace) ── */}
                  <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
                    {agentMessages.length === 0 ? (
                      <div className="eagle-settle py-6 text-center">
                        <div className="font-display text-[22px] leading-tight text-ink">Ask about this workspace</div>
                        <p className="mx-auto mt-1.5 max-w-[30ch] text-xs leading-relaxed text-muted">Answers come from the committed snapshot and real tools — nothing is invented. These two answer without a model:</p>
                        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                          {['What can you do with this?', 'What did you do'].map((q) => (
                            <button key={q} className="eagle-chip px-2.5 py-1.5 text-xs text-ink-2 hover:border-[var(--accent)] hover:text-ink" onClick={() => void agentAct(q)}>{q}</button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div data-testid="copilot-thread" className="space-y-2.5" aria-live="polite">
                        {agentMessages.slice(-40).map((m) => (
                          m.role === 'you' ? (
                            <div key={m.id} className="flex justify-end">
                              <span className="eagle-chip max-w-[85%] whitespace-pre-wrap break-words rounded-lg border-transparent bg-[var(--accent-soft)] px-3 py-2 text-[13px] leading-relaxed text-ink">{m.text}</span>
                            </div>
                          ) : m.role === 'tool' ? (
                            <div key={m.id} className="eagle-mono flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                              <span aria-hidden className="shrink-0">›</span>
                              <span className="min-w-0 break-words">{m.text}</span>
                            </div>
                          ) : (
                            <div key={m.id} className="max-w-[92%] whitespace-pre-wrap break-words rounded-lg border border-[var(--hairline)] bg-[var(--bg)] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">{m.text}</div>
                          )
                        ))}
                      </div>
                    )}
                    {taskTree.length > 0 && (
                      <div className="mt-3" data-testid="task-tree">
                        <div className="eagle-label mb-1.5">Task tree</div>
                        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                          {taskTree.slice(0, 8).map((task) => (
                            <div key={task.id} className="flex items-center gap-2 py-1.5 text-[12px]" title={task.note ? `${task.title} — ${task.note}` : task.title}>
                              <span aria-hidden className={`shrink-0 ${task.status === 'done' ? 'text-ok' : task.status === 'failed' ? 'text-danger' : task.status === 'running' ? 'animate-pulse text-warn' : task.status === 'blocked' ? 'text-muted' : 'text-accent'}`}>
                                {task.status === 'done' ? '✓' : task.status === 'failed' ? '✗' : task.status === 'running' ? '⟳' : task.status === 'blocked' ? '⊘' : '○'}
                              </span>
                              <span className={`min-w-0 flex-1 truncate ${task.status === 'done' ? 'text-muted' : task.status === 'failed' ? 'text-danger/80 line-through' : 'text-ink-2'}`}>{task.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {agentStream && (
                      <div className="eagle-settle mt-3 rounded-lg border border-[var(--hairline)] px-3 py-2" style={{ background: 'var(--tint-ai)' }}>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span aria-hidden className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                          <span className="eagle-label">{agentStream.phase === 'thinking' ? 'thinking…' : agentStream.phase === 'composing' ? 'composing…' : agentStream.phase === 'repairing' ? 'repairing…' : 'recomposed ✓'}</span>
                          <span className="eagle-mono truncate text-muted">{agentStream.model}</span>
                        </div>
                        {agentStream.intent && <div className="font-display mt-1 text-[14px] leading-snug text-ink">{agentStream.intent}</div>}
                        {agentStream.sketch && <div className="mt-1 text-[11px] leading-relaxed text-ink-2">{agentStream.sketch}</div>}
                      </div>
                    )}
                    {agentBusy && (
                      // The thinking stream: the model's REAL reasoning tokens, live (SSE).
                      // Answer tokens are withheld — the reply lands whole when the turn ends.
                      <div data-testid="agent-thinking" data-phase={agentThinking?.phase ?? 'thinking'} className="eagle-settle mt-2 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2" role="status" aria-label="The agent is working">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="eagle-typing" aria-hidden><span /><span /><span /></span>
                          <span className="eagle-label">{agentThinking?.phase === 'writing' ? 'writing the answer…' : agentThinking?.phase === 'working' ? 'running tools…' : 'thinking…'}</span>
                          <span className="eagle-mono ml-auto text-muted">{agentThinking?.phase === 'writing' ? 'lands whole' : 'live'}</span>
                        </div>
                        {agentThinking?.text && (
                          <div className="mt-1.5 flex max-h-28 flex-col justify-end overflow-hidden" style={{ maskImage: 'linear-gradient(to bottom, transparent, black 24%)', WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 24%)' }}>
                            <div className="eagle-mono whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted">{agentThinking.text}</div>
                          </div>
                        )}
                      </div>
                    )}
                    <div ref={threadEndRef} />
                    {traceOpen && (
                      <div data-testid="agent-trace" className="mt-4 space-y-4 border-t border-[var(--hairline)] pt-3">
                        <section>
                          <div className="eagle-label mb-1.5">Jobs</div>
                          <div className="space-y-1">
                            {jobsList.length === 0 ? (
                              <div className="text-[11px] text-muted">nothing running — every pipeline reports here</div>
                            ) : jobsList.slice(0, 5).map((j) => (
                              <div key={j.id} className="eagle-row px-2 py-1">
                                <span aria-hidden className={`shrink-0 ${j.status === 'done' ? 'text-ok' : j.status === 'failed' ? 'text-danger' : j.status === 'superseded' || j.status === 'cancelled' ? 'text-muted' : 'animate-pulse text-warn'}`}>{j.status === 'done' ? '✓' : j.status === 'failed' ? '✗' : j.status === 'superseded' ? '⦸' : j.status === 'cancelled' ? '⊘' : '◉'}</span>
                                <span className="min-w-0 flex-1 truncate text-[11px] text-ink-2">{j.label}{j.status === 'superseded' ? ' — superseded' : ''}</span>
                                <span className="eagle-mono shrink-0 text-muted">{j.ms != null ? `${j.ms}ms` : j.status === 'failed' ? 'failed' : j.status === 'superseded' ? 'superseded' : j.status === 'cancelled' ? 'cancelled' : 'running'}</span>
                              </div>
                            ))}
                          </div>
                        </section>
                        <section>
                          <div className="eagle-label mb-1.5">Events</div>
                          <div className="space-y-1">
                            {eventList.length === 0 ? (
                              <div className="text-[11px] text-muted">no events yet — builds and actions report here</div>
                            ) : eventList.slice(0, 8).map((e) => (
                              <div key={e.id} className="eagle-row px-2 py-1" title={`${e.type} · corr ${e.correlationId.slice(0, 8)} · inputVersion ${e.inputVersion} · rev ${e.workspaceRevision}`}>
                                <span aria-hidden className={`shrink-0 ${e.origin === 'user' ? 'text-accent' : 'text-ok'}`}>{e.origin === 'user' ? '◇' : '◆'}</span>
                                <span className="eagle-mono min-w-0 flex-1 truncate text-[11px] text-ink-2">{e.type}</span>
                                <span className="eagle-mono shrink-0 text-muted">{new Date(e.timestamp).toLocaleTimeString()}</span>
                              </div>
                            ))}
                          </div>
                        </section>
                        <section data-testid="memory-panel" data-tick={memTick}>
                          <div className="eagle-label mb-1.5">Memory — this session</div>
                          {memoryBlock(world.sessionId, 3).length === 0 ? (
                            <div className="text-[11px] text-muted">nothing yet</div>
                          ) : memoryBlock(world.sessionId, 3).map((m, i) => (
                            <div key={i} className="truncate text-[11px] text-ink-2">· {m.text}</div>
                          ))}
                          {(listFacts(world.workspaceId).length > 0 || listPlaybooks().length > 0) && (
                            <div className="mt-1 text-[10px] text-muted">{listFacts(world.workspaceId).length} durable facts · {listPlaybooks().length} playbooks (survive reloads)</div>
                          )}
                        </section>
                        <section>
                          <div className="eagle-label mb-1.5">Model reasoning</div>
                          {agentStream || lastReasoning ? (
                            <div className="rounded-lg border border-[var(--hairline)] p-3" style={{ background: 'var(--tint-ai)' }}>
                              <div className="eagle-label">✦ {agentStream ? `${agentStream.phase} — ` : 'Reasoning — '}{(agentStream ?? lastReasoning)?.model}</div>
                              <div className="font-display mt-1 text-[14px] leading-snug text-ink">{(agentStream ?? lastReasoning)?.intent}</div>
                              <div className="mt-1 text-[11px] text-muted">{(agentStream ?? lastReasoning)?.dataFit}</div>
                              {(agentStream ?? lastReasoning)?.sketch && <div className="mt-1 text-[11px] text-ink-2">{(agentStream ?? lastReasoning)?.sketch}</div>}
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {((agentStream ?? lastReasoning)?.tools ?? []).slice(0, 6).map((t, i) => (
                                  <span key={t} className={`eagle-chip text-[10px] ${agentStream ? 'eagle-theater-chip' : ''}`} style={agentStream ? { animationDelay: `${i * 70}ms` } : undefined}>{t}</span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="text-[11px] text-muted">no model reasoning yet — Stage B runs when a model is reachable</div>
                          )}
                        </section>
                        <section>
                          <div className="eagle-label mb-1.5">Execution trace</div>
                          {!snapshot ? (
                            <div className="text-[11px] text-muted">no runs yet — build a workspace from Home</div>
                          ) : (
                            <div className="space-y-1 font-mono text-[10px] leading-relaxed">
                              <div className={snapshot.businessVerification === 'failed' ? 'text-warn' : snapshot.businessVerification === 'passed' ? 'text-ok' : 'text-muted'}>
                                business constraints: {snapshot.businessVerification.toUpperCase()}
                              </div>
                              <div className={snapshot.executionVerified ? 'text-ok' : 'text-warn'}>
                                {/* the matrix is the single source of truth — same label as the header badge, never a parallel "VERIFIED" */}
                                execution: {badge.label}{snapshot.executionVerified ? '' : ' · nodes incomplete'} · run {snapshot.runId.slice(0, 8)} · inputVersion {snapshot.inputVersion}
                              </div>
                              {receipt && receipt.modelCalls.length > 0 && (
                                <div className="text-muted">
                                  composed by {shortModel(receipt.modelCalls[0].model)}{receipt.modelCalls[0].latencyMs ? ` · ${receipt.modelCalls[0].latencyMs}ms` : ''}{routerConfig.provider !== 'server' ? ` · via ${routerConfig.provider}` : ''}
                                </div>
                              )}
                              {(plan?.nodes ?? []).map((n) => {
                                const done = receipt?.nodes.find((x) => x.nodeId === n.id);
                                const live = nodeStatuses[n.id];
                                const status = done?.status ?? live ?? 'pending';
                                const icon = status === 'succeeded' ? '✓' : status === 'running' ? '◉' : status === 'failed' ? '✗' : '○';
                                const tone = status === 'succeeded' ? 'text-ok' : status === 'running' ? 'animate-pulse text-warn' : status === 'failed' ? 'text-danger' : 'text-muted';
                                return (
                                  <div key={n.id} className="eagle-row min-w-0 px-2 py-1.5">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <span aria-hidden className={`shrink-0 ${tone}`}>{icon}</span>
                                      <span className="truncate text-ink-2">{n.id}</span>
                                      <span className="shrink-0 text-muted">{done ? `${done.durationMs}ms${done.cached ? ' ·c' : ''}` : status === 'running' ? 'running…' : ''}</span>
                                    </div>
                                    {done && done.validation.some((v) => !v.valid) && (
                                      <div className="pl-4 text-danger">{done.validation.filter((v) => !v.valid).map((v) => `${v.validator}: FAIL`).join(' · ')}</div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                        <div className="flex flex-wrap gap-1">
                          <span className="eagle-chip">{world.artifacts.length} sources</span>
                          <span className="eagle-chip" title="Kernel run state — jobs report above">
                            {jobsList.filter((j) => j.status === 'running').length} running · {jobsList.filter((j) => j.status === 'done').length} done{jobsList.some((j) => j.status === 'failed') ? ` · ${jobsList.filter((j) => j.status === 'failed').length} failed` : ''}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  {suggested.length > 0 && (
                    <div data-testid="suggested-actions" className="flex max-h-28 shrink-0 flex-wrap gap-1.5 overflow-y-auto border-t border-[var(--hairline)] px-4 py-2.5">
                      {suggested.map((s) => (
                        <button key={s.label} onClick={s.run} title={s.label} className="eagle-chip max-w-full truncate px-2 py-1 text-left text-[11px] text-ink-2 hover:border-[var(--accent)] hover:text-ink">{s.label}</button>
                      ))}
                    </div>
                  )}
                  <form
                    className="eagle-composer mx-3 mb-2 mt-2 flex shrink-0 items-end gap-2 pl-3.5 pr-1.5"
                    onSubmit={(e) => { e.preventDefault(); const t = agentInput.trim(); if (!t) return; setAgentInput(''); void agentAct(t); }}
                  >
                    <textarea
                      value={agentInput}
                      onChange={(e) => setAgentInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const t = agentInput.trim(); if (!t) return; setAgentInput(''); void agentAct(t); } }}
                      rows={1}
                      aria-label="Message the copilot"
                      placeholder={plan?.workspaceId === 'audio-studio' ? "ask about this audio — 'profile the voice'…"
                        : plan?.workspaceId === 'video-inspector' ? "ask about this video — 'contact sheet'…"
                        : plan?.workspaceId === 'document-studio' ? "ask about this document…"
                        : "Tell the agent — 'make it a pie'…"}
                      className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[13px] leading-relaxed text-ink outline-none placeholder:text-muted"
                    />
                    <button type="submit" disabled={!agentInput.trim() || agentBusy} title={agentBusy ? 'The agent is working — ■ stop above to interrupt' : 'Send'} className="eagle-btn eagle-btn-primary mb-1.5 h-8 w-8 shrink-0 rounded-md p-0 text-[13px] disabled:opacity-40">↗</button>
                  </form>
                  <div className="flex shrink-0 items-center gap-2 px-4 pb-2.5 text-[10px] text-muted">
                    <span className="eagle-mono min-w-0 truncate">{agentStream?.model ?? lastReasoning?.model ?? (modelStatus === 'available' ? `model connected · ${routerConfig.provider === 'server' ? 'deployment key' : routerConfig.provider}` : 'deterministic — no model')}</span>
                    <span className="eagle-mono ml-auto shrink-0 truncate" data-testid="agent-owner" title="Who owns this conversation — chat id · workspace id · last published run (a reply or tool only ever lands in the chat + workspace it was asked in)">
                      chat {world.sessionId.slice(0, 6)} · ws {world.workspaceId.slice(0, 6)}{snapshot ? ` · run ${snapshot.runId.slice(0, 6)}` : ''}
                    </span>
                  </div>
                </div>
              </aside>
        )}
      </div>

      <footer className={`eagle-dock mx-auto mb-4 mt-3 flex w-[min(56rem,calc(100%-2rem))] items-center gap-3 px-4 py-2.5 ${area === 'home' ? 'hidden' : ''}`}>
        <button
          onClick={() => (listening ? stopVoice() : startVoice())}
          title={listening ? 'Stop listening' : 'Talk — speak your objective'}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${listening ? 'animate-pulse bg-danger/15 text-danger' : 'bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)]/20'}`}>
          <IconMic size={16} />
        </button>
        <input
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !busy) void buildWorkspace(); }}
          className="flex-1 bg-transparent text-sm text-ink-2 outline-none"
          placeholder={listening ? (interimText ? `“${interimText}”` : 'Listening…') : 'Ask, speak or add context… (Enter to build)'}
        />
        <button onClick={() => void buildWorkspace()} disabled={busy} className="eagle-btn eagle-btn-primary disabled:opacity-40">
          <IconBolt size={14} /> Build
        </button>
      </footer>
    </div>
  );
}
