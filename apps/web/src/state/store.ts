/**
 * EagleForge — app state (zustand).
 * World state + registry + executor + plan + node statuses + receipts.
 */
import { create } from 'zustand';
import type { ExecutionPlan, ExecutionReceipt, ExecutionSnapshot, NodeStatus, WorldState, WorkspaceSpec } from '@eagle/contracts';
import { CapabilityRegistry } from '@eagle/capability-registry';
import { emptyWorld } from '@eagle/context-fabric';

const sharedRegistry = new CapabilityRegistry();
const sharedExecutor = new PlanExecutor(sharedRegistry);
import { PlanExecutor } from '@eagle/dag-adapter';

export type Area = 'home' | 'canvas' | 'lens' | 'control' | 'vault' | 'lab';

interface EagleState {
  area: Area;
  world: WorldState;
  registry: CapabilityRegistry;
  executor: PlanExecutor;
  plan: ExecutionPlan | null;
  nodeStatuses: Record<string, NodeStatus>;
  receipt: ExecutionReceipt | null;
  workspaceSpec: WorkspaceSpec | null;
  inputs: Record<string, unknown>;
  /** Model availability — honest states only. */
  modelStatus: 'unknown' | 'available' | 'unavailable';
  pricingRows: Array<Record<string, unknown>>;
  pricingCsvText: string;
  recomputeTick: number;
  inputVersion: number;
  snapshot: ExecutionSnapshot | null;
  buildRequest: { objective: string; id: string } | null;
  setArea: (a: Area) => void;
  setWorld: (patch: Partial<WorldState>) => void;
  setPlan: (p: ExecutionPlan | null) => void;
  setNodeStatus: (id: string, s: NodeStatus) => void;
  setReceipt: (r: ExecutionReceipt | null) => void;
  setWorkspaceSpec: (s: WorkspaceSpec | null) => void;
  setInputs: (i: Record<string, unknown>) => void;
  setModelStatus: (s: EagleState['modelStatus']) => void;
  setPricingRows: (rows: Array<Record<string, unknown>>) => void;
  setPricingCsvText: (t: string) => void;
  requestRecompute: () => void;
  commitSnapshot: (snap: ExecutionSnapshot) => void;
  requestBuild: (objective: string) => void;
}

export const useEagle = create<EagleState>((set) => ({
  area: 'home',
  world: emptyWorld(crypto.randomUUID()),
  registry: sharedRegistry,
  executor: sharedExecutor,
  plan: null,
  nodeStatuses: {},
  receipt: null,
  workspaceSpec: null,
  inputs: {},
  modelStatus: 'unknown',
  pricingRows: [],
  pricingCsvText: '',
  recomputeTick: 0,
  inputVersion: 0,
  snapshot: null,
  buildRequest: null,
  setArea: (area) => set({ area }),
  setWorld: (patch) => set((s) => ({ world: { ...s.world, ...patch, revision: s.world.revision + 1 } })),
  setPlan: (plan) => set({ plan }),
  setNodeStatus: (id, status) => set((s) => ({ nodeStatuses: { ...s.nodeStatuses, [id]: status } })),
  setReceipt: (receipt) => set({ receipt }),
  setWorkspaceSpec: (workspaceSpec) => set({ workspaceSpec }),
  setInputs: (inputs) => set((st) => ({ inputs, inputVersion: st.inputVersion + 1 })),
  setModelStatus: (modelStatus) => set({ modelStatus }),
  setPricingRows: (pricingRows) => set({ pricingRows }),
  setPricingCsvText: (pricingCsvText) => set({ pricingCsvText }),
  requestRecompute: () => set((st) => ({ recomputeTick: st.recomputeTick + 1 })),
  commitSnapshot: (snapshot) => set({ snapshot }),
  requestBuild: (objective) => set({ buildRequest: { objective, id: crypto.randomUUID() } }),
}));

/** Router config — browser only knows the api base; keys live server-side. */
export const routerConfig = {
  apiBase: (import.meta.env.VITE_API_BASE as string | undefined) ?? '/eagleforge/api',
};
