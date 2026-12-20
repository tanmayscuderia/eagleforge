/**
 * EagleForge — guarded state kernel.
 *
 * The snapshot is the single authoritative execution state. commitSnapshot()
 * enforces CAS guards (inputVersion / revision / runId) — stale callbacks can
 * never publish. markRunning() is run-scoped: it may only refresh a snapshot
 * that belongs to the same run. dispatchWorkspaceAction routes typed patches
 * to the registered dispatcher (App kernel).
 */
import { create } from 'zustand';
import type {
  ExecutionPlan, ExecutionReceipt, ExecutionSnapshot, NodeStatus,
  WorkspaceAction, WorldState, WorkspaceSpec,
} from '@eagle/contracts';
import { CapabilityRegistry } from '@eagle/capability-registry';
import { emptyWorld } from '@eagle/context-fabric';
import { PlanExecutor } from '@eagle/dag-adapter';

export type Area = 'home' | 'canvas' | 'lens' | 'control' | 'vault' | 'lab';

// ─── Identity (audit P1 — stable chat + workspace ids) ──────────────────────
// `world.sessionId` is the CHAT id and `world.workspaceId` the WORKSPACE id.
// Both are PERSISTED in localStorage so a plain reload keeps them: facts
// (keyed by workspace), threads + task trees (keyed by chat) and the DuckDB
// table scope all resolve again. They used to be fresh UUIDs per page load,
// which orphaned every durable record. A new dataset / studio mints a NEW
// workspace (+ chat); "+ New chat" rotates only the chat — the workspace's
// verified facts and tables stay reachable. No authentication is implied:
// this is a local browser profile.
export const IDENTITY_KEYS = { chat: 'eagleforge.chatId', workspace: 'eagleforge.workspaceId' } as const;
const canStore = (): boolean => typeof localStorage !== 'undefined';
function rotateId(key: string): string {
  const id = crypto.randomUUID();
  try { if (canStore()) localStorage.setItem(key, id); } catch { /* private mode — the id stays in-page */ }
  return id;
}
function stableId(key: string): string {
  if (!canStore()) return crypto.randomUUID();
  try {
    const existing = localStorage.getItem(key);
    return existing || rotateId(key);
  } catch { return crypto.randomUUID(); }
}
function persistId(key: string, value: string): void {
  try { if (canStore()) localStorage.setItem(key, value); } catch { /* ignore */ }
}

const sharedRegistry = new CapabilityRegistry();
const sharedExecutor = new PlanExecutor(sharedRegistry);

interface EagleState {
  area: Area;
  world: WorldState;
  registry: CapabilityRegistry;
  executor: PlanExecutor;
  plan: ExecutionPlan | null;
  workspaceSpec: WorkspaceSpec | null;
  receipt: ExecutionReceipt | null;
  modelStatus: 'unknown' | 'available' | 'unavailable';
  nodeStatuses: Record<string, NodeStatus>;
  snapshot: ExecutionSnapshot | null;
  inputVersion: number;
  recomputeTick: number;
  inputs: Record<string, unknown>;
  buildRequest: { objective: string; id: string } | null;
  pricingRows: Array<Record<string, unknown>>;
  pricingCsvText: string;
  dispatcher: ((action: WorkspaceAction) => void) | null;

  setArea: (a: Area) => void;
  setWorld: (patch: Partial<WorldState>) => void;
  /** Fresh CHAT inside the same workspace — history + task tree start over; verified facts and tables stay. */
  newChat: () => void;
  /** Fresh WORKSPACE (and chat) — the old workspace's facts, threads and tables become unreachable. */
  newWorkspace: () => void;
  setPlan: (p: ExecutionPlan | null) => void;
  setWorkspaceSpec: (s: WorkspaceSpec | null) => void;
  setReceipt: (r: ExecutionReceipt | null) => void;
  setModelStatus: (s: 'unknown' | 'available' | 'unavailable') => void;
  setNodeStatus: (id: string, s: NodeStatus) => void;
  setInputs: (i: Record<string, unknown>) => void;
  commitSnapshot: (snap: ExecutionSnapshot, guard?: { inputVersion: number; revision: number; runId: string }) => boolean;
  markRunning: (snap: ExecutionSnapshot) => void;
  /**
   * The run that currently owns the publish right (set when a snapshot
   * publishes). Run ORDER is tracked in `runSeq`: a run that announced itself
   * EARLIER can never publish over a NEWER run's snapshot at the same input
   * version — an obsolete callback is rejected even when its self-consistent
   * guard would pass. Unannounced runs (restore, studios) are treated as the
   * newest when they commit — latest legitimate workspace wins.
   */
  activeRunId: string | null;
  runSeq: Record<string, number>;
  /**
   * ATOMIC candidate commit (audit P0-01): plan + workspace spec + inputs +
   * snapshot + receipt + node statuses land in ONE store update, or nothing
   * does. CAS inside the store: rejects when the live inputVersion is no
   * longer `expectedInputVersion` (something touched the workspace after the
   * candidate was computed) or when a different run owns the publish right.
   */
  commitCandidateWorkspace: (payload: {
    plan: ExecutionPlan;
    spec: WorkspaceSpec;
    inputs: Record<string, unknown>;
    snapshot: ExecutionSnapshot;
    receipt: ExecutionReceipt;
    nodeStatuses: Record<string, NodeStatus>;
    expectedInputVersion: number;
    /** The run the candidate was computed against (Stage A's run) — if a
     * different run has published since, the candidate is stale. */
    expectedSnapshotRunId?: string | null;
  }) => boolean;
  setDispatcher: (d: ((action: WorkspaceAction) => void) | null) => void;
  dispatch: (action: WorkspaceAction) => void;
  requestRecompute: () => void;
  requestBuild: (objective: string) => void;
  setPricingRows: (rows: Array<Record<string, unknown>>) => void;
  setPricingCsvText: (t: string) => void;
}

export const useEagle = create<EagleState>((set, get) => ({
  area: 'home',
  world: emptyWorld(stableId(IDENTITY_KEYS.chat), stableId(IDENTITY_KEYS.workspace)),
  registry: sharedRegistry,
  executor: sharedExecutor,
  plan: null,
  workspaceSpec: null,
  receipt: null,
  modelStatus: 'unknown',
  nodeStatuses: {},
  snapshot: null,
  inputVersion: 0,
  inputs: {},
  recomputeTick: 0,
  buildRequest: null,
  pricingRows: [],
  pricingCsvText: '',
  dispatcher: null,
  activeRunId: null,
  runSeq: {},

  setArea: (area) => set({ area }),
  // identity patches persist immediately — a restore (setWorld(s.world))
  // re-adopts that session's chat + workspace as the current ones
  setWorld: (patch) => {
    if (patch.sessionId) persistId(IDENTITY_KEYS.chat, patch.sessionId);
    if (patch.workspaceId) persistId(IDENTITY_KEYS.workspace, patch.workspaceId);
    set((st) => ({ world: { ...st.world, ...patch, revision: st.world.revision + 1 } }));
  },
  newChat: () => set((st) => ({ world: { ...st.world, sessionId: rotateId(IDENTITY_KEYS.chat), revision: st.world.revision + 1 } })),
  newWorkspace: () => set({ world: emptyWorld(rotateId(IDENTITY_KEYS.chat), rotateId(IDENTITY_KEYS.workspace)) }),
  setPlan: (plan) => set({ plan }),
  setWorkspaceSpec: (workspaceSpec) => set({ workspaceSpec }),
  setReceipt: (receipt) => set({ receipt }),
  setModelStatus: (modelStatus) => set({ modelStatus }),
  setNodeStatus: (id, status) => set((st) => ({ nodeStatuses: { ...st.nodeStatuses, [id]: status } })),
  setInputs: (inputs) => set((st) => ({ inputs, inputVersion: st.inputVersion + 1 })),
  requestRecompute: () => set((st) => ({ recomputeTick: st.recomputeTick + 1 })),
  requestBuild: (objective) => set({ buildRequest: { objective, id: crypto.randomUUID() } }),
  setPricingRows: (pricingRows) => set({ pricingRows }),
  setPricingCsvText: (pricingCsvText) => set({ pricingCsvText }),
  setDispatcher: (dispatcher) => set({ dispatcher }),
  dispatch: (action) => {
    const d = get().dispatcher;
    if (d) d(action);
    else console.warn('[eagleforge] no dispatcher registered — action ignored:', action.type);
  },

  /**
   * CAS commit — returns true if published.
   * Guard rejects: older inputVersion · different revision · different runId.
   * Status-only 'running' snapshots may only refresh their own run.
   * Run ownership (audit P0-02): a 'running' snapshot claims the publish right
   * for its run; a FINAL snapshot from a different run at the same input
   * version is rejected — an obsolete run can never clobber a newer one, even
   * when its self-consistent guard would pass.
   */
  commitSnapshot: (snap, guard) => {
    const cur = get().snapshot;
    if (guard) {
      if (guard.inputVersion !== snap.inputVersion) return false;
      if (guard.revision !== snap.revision) return false;
      if (guard.runId !== snap.runId) return false;
    }
    // authoritative gate: the snapshot may only publish at the CURRENT input version
    if (get().inputVersion !== snap.inputVersion) return false;
    // run-ownership gate (audit P0-02): order runs by first publication. A run
    // that announced itself BEFORE the run currently on screen can never
    // clobber it at the same input version — stale callbacks die here.
    const st = get();
    const seqs = { ...st.runSeq };
    const nextSeq = (id: string): number => (seqs[id] ??= (Object.values(seqs).reduce((m, n) => Math.max(m, n), 0) + 1));
    if (cur && cur.runId !== snap.runId && cur.inputVersion === snap.inputVersion) {
      const curSeq = nextSeq(cur.runId);
      const snapSeq = nextSeq(snap.runId);
      if (curSeq > snapSeq) return false;
    }
    nextSeq(snap.runId);
    // prune: only recent runs matter for ordering
    const ids = Object.keys(seqs);
    if (ids.length > 64) for (const id of ids.slice(0, ids.length - 64)) delete seqs[id];
    set({ snapshot: snap, activeRunId: snap.runId, runSeq: seqs });
    return true;
  },

  /** Run-scoped progress refresh — never overwrites another run's snapshot. */
  markRunning: (snap) => {
    const cur = get().snapshot;
    if (cur && cur.runId === snap.runId) {
      // same-run progress refresh — keeps committed outputs, updates statuses
      set({ snapshot: { ...snap, outputs: cur.outputs } });
    }
    // different run → ignored (new runs announce via commitSnapshot guard)
  },

  commitCandidateWorkspace: (p) => {
    const st = get();
    // CAS inside the store (single synchronous update — no interleaving):
    // the workspace must be exactly as it was when the candidate was computed.
    if (st.inputVersion !== p.expectedInputVersion) return false;
    if (p.expectedSnapshotRunId !== undefined && (st.snapshot?.runId ?? null) !== p.expectedSnapshotRunId) return false;
    // a run that announced itself AFTER the candidate's base run owns the publish right
    const cur = st.snapshot;
    if (cur && cur.runId !== p.snapshot.runId && cur.inputVersion === p.expectedInputVersion && (st.runSeq[cur.runId] ?? 0) > (st.runSeq[p.snapshot.runId] ?? 0) && cur.status === 'running') return false;
    const inputVersion = st.inputVersion + 1; // the candidate's inputs are a new input version
    const snapshot: ExecutionSnapshot = { ...p.snapshot, inputVersion };
    set({
      plan: p.plan,
      workspaceSpec: p.spec,
      inputs: p.inputs,
      inputVersion,
      snapshot,
      activeRunId: snapshot.runId,
      runSeq: { ...st.runSeq, [snapshot.runId]: (Object.values(st.runSeq).reduce((m, n) => Math.max(m, n), 0) + 1) },
      receipt: p.receipt,
      nodeStatuses: p.nodeStatuses,
    });
    return true;
  },
}));

let byokKey: string | undefined;
/** BYOK: set from lib/secureKey (session/encrypted storage) — never persisted elsewhere. */
export function setByokKey(key?: string): void { byokKey = key; }
export interface RouterConfig {
  apiBase: string;
  provider: 'fireworks' | 'nexus' | 'zai-coding' | 'zai-api' | 'server';
  modelOverride?: string;
  readonly fireworksKey: string | undefined;
}

export const routerConfig = {
  apiBase: (import.meta.env.VITE_API_BASE as string | undefined) ?? '/eagleforge/api',
  provider: 'fireworks' as 'fireworks' | 'nexus' | 'zai-coding' | 'zai-api' | 'server',
  modelOverride: undefined as string | undefined,
  get fireworksKey() { return byokKey; },
};
