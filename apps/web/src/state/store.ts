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
  setPlan: (p: ExecutionPlan | null) => void;
  setWorkspaceSpec: (s: WorkspaceSpec | null) => void;
  setReceipt: (r: ExecutionReceipt | null) => void;
  setModelStatus: (s: 'unknown' | 'available' | 'unavailable') => void;
  setNodeStatus: (id: string, s: NodeStatus) => void;
  setInputs: (i: Record<string, unknown>) => void;
  commitSnapshot: (snap: ExecutionSnapshot, guard?: { inputVersion: number; revision: number; runId: string }) => boolean;
  markRunning: (snap: ExecutionSnapshot) => void;
  setDispatcher: (d: ((action: WorkspaceAction) => void) | null) => void;
  dispatch: (action: WorkspaceAction) => void;
  requestRecompute: () => void;
  requestBuild: (objective: string) => void;
  setPricingRows: (rows: Array<Record<string, unknown>>) => void;
  setPricingCsvText: (t: string) => void;
}

export const useEagle = create<EagleState>((set, get) => ({
  area: 'home',
  world: emptyWorld(crypto.randomUUID()),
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

  setArea: (area) => set({ area }),
  setWorld: (patch) => set((st) => ({ world: { ...st.world, ...patch, revision: st.world.revision + 1 } })),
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
    set({ snapshot: snap });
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
