/**
 * EagleForge — shared typed contracts.
 * eagle.workspace.v1 · capability manifests · DAG execution · receipts.
 *
 * These types are the single source of truth between the model, the
 * capability registry, the DAG executor, the workspace renderer and the
 * validators. Everything that crosses a boundary is one of these shapes.
 */

// ─── Capabilities ────────────────────────────────────────────────────────────

export type ExecutionTarget = 'browser-worker' | 'browser-main' | 'desktop' | 'server' | 'mcp';

export type EffectLevel = 'none' | 'local-write' | 'external-write';

export interface CapabilityManifest {
  /** Stable id, e.g. `eagle.data.query.v1` or `jellykit.image.compress.v1`. */
  id: string;
  version: string;
  description: string;
  category: 'data' | 'documents' | 'images' | 'media' | 'code' | 'viz' | 'remote';
  tags: string[];
  /** JSON Schema (draft 2020-12 subset) for input/output validation. */
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  /** Artifact types this capability accepts / produces, e.g. `table`, `csv`, `image/*`. */
  accepts: string[];
  produces: string[];
  executionTarget: ExecutionTarget;
  deterministic: boolean;
  cacheable: boolean;
  effects: EffectLevel;
  timeoutMs: number;
  /**
   * Key class required for execution — the action-space compiler derives
   * availability from this (never from hand-written prose). Absent = local.
   *   model-key     — any provider key reaches the upstream (copilot, vision)
   *   fireworks-key — only a Fireworks-usable key reaches the upstream (STT)
   *   gateway       — the deployment's Eagle engine env (server/mcp targets)
   */
  requires?: 'model-key' | 'fireworks-key' | 'gateway';
  /**
   * EagleKit app page for this tool — same-origin, build-time allowlisted
   * (category directory + slug). The kit embed driver opens it; never a
   * model-supplied URL. Absent = not an EagleKit tool.
   */
  kitEmbed?: { category: string; slug: string };
  /** Lazy loader — the registry never imports tool code at startup. */
  execute(input: unknown, ctx: ExecutionContext): Promise<unknown>;
  validate?(output: unknown): Promise<ValidationResult>;
}

export interface ExecutionContext {
  workspaceId: string;
  sessionId: string;
  runId: string;
  nodeId: string;
  /** Abort signal for cancellation. */
  signal?: AbortSignal;
  /** Keys/secrets — never logged, never sent to a model. */
  credentials?: Record<string, string>;
}

export interface ValidationResult {
  valid: boolean;
  validator: string;
  details?: string;
}

// ─── DAG execution ───────────────────────────────────────────────────────────

export type NodeStatus =
  | 'pending'
  | 'ready'
  | 'running'
  | 'awaiting_approval'
  | 'validating'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'stale';

export type CachePolicy = 'none' | 'content-addressed';

export interface InputBinding {
  /** Where the value comes from: a graph node output or a user input. */
  source: 'node' | 'input' | 'literal';
  /** `node.<id>.output.<path>` or `inputs.<key>` (not used by literal). */
  ref?: string;
  /** When source === 'literal', the value itself. */
  value?: unknown;
}

export interface ExecutionNode {
  id: string;
  capabilityId: string;
  input: Record<string, InputBinding>;
  dependencies: string[];
  validators: string[];
  timeoutMs: number;
  retryLimit: number;
  cachePolicy: CachePolicy;
  approvalRequired: boolean;
  /** Free-form params the node's capability understands. */
  params?: Record<string, unknown>;
}

export interface ExecutionPlan {
  planId: string;
  workspaceId: string;
  revision: number;
  nodes: ExecutionNode[];
  /** User-adjustable inputs the workspace binds to. */
  inputs: Record<string, PlanInput>;
  /**
   * Multi-level planning (PLAN-02): ordered milestone groups over node ids.
   * Each milestone is a checkpoint — the executor halts honestly at the first
   * failed milestone instead of burning the rest of the run.
   */
  milestones?: PlanMilestone[];
  /** Parts of the objective that are NOT executable here, with the honest reason. */
  deferred?: DeferredStep[];
  createdAt: string;
}

/** One checkpointed level of a multi-level plan — a named, verifiable phase. */
export interface PlanMilestone {
  id: string;
  title: string;
  /** Human-checkable criterion; shown in progress UI and receipts. */
  successCriterion: string;
  /** Node ids in this milestone — disjoint, union ⊆ plan node ids, deps stay ≤ milestone. */
  nodeIds: string[];
}

/** A step the planner HONESTLY refuses: why, and what the nearest alternative is. */
export interface DeferredStep {
  ask: string;
  reason: string;
  alternative?: string;
}

/** Per-milestone terminal state on the receipt (checkpoint evidence). */
export interface MilestoneStatus {
  id: string;
  title: string;
  status: 'done' | 'halted' | 'skipped';
  nodeIds: string[];
  error?: string;
}

export interface PlanInput {
  /** 'array'/'object' = dataset inputs (rows, tables) — declared so bindings resolve; never slider-rendered. */
  type: 'number' | 'string' | 'boolean' | 'array' | 'object';
  value: unknown;
  min?: number;
  max?: number;
  label?: string;
}

export interface ExecutionResult {
  runId: string;
  nodeId: string;
  status: NodeStatus;
  output?: unknown;
  artifacts: ArtifactRef[];
  durationMs: number;
  cached?: boolean;
  error?: { code: string; message: string; recoverable: boolean };
  validation: ValidationResult[];
}

export interface ExecutionReceipt {
  runId: string;
  planId: string;
  workspaceId: string;
  revision: number;
  startedAt: string;
  finishedAt: string;
  nodes: ExecutionResult[];
  /** Model usage attributable to this run (planning + repairs). */
  modelCalls: Array<{ purpose: string; model: string; inputTokens?: number; outputTokens?: number; latencyMs?: number }>;
  validatorsRun: string[];
  /** Execution-level: every node succeeded. */
  verified: boolean;
  /** Checkpoint evidence for milestone plans (PLAN-02) — one entry per milestone. */
  milestones?: MilestoneStatus[];
  /** Business-level: workspace rule constraints satisfied. */
  businessVerified?: boolean;
  /** Detailed business state for badges and export gating. */
  businessVerification?: 'passed' | 'failed' | 'unknown' | 'not-applicable';
}

/**
 * Single authoritative execution state. The renderer reads ONLY committed
 * snapshots — never partial, in-flight DAG outputs (audit: mixed-run race).
 */
export interface ExecutionSnapshot {
  workspaceId: string;
  revision: number;
  inputVersion: number;
  runId: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  nodeStatuses: Record<string, NodeStatus>;
  executionVerified: boolean;
  businessVerification: 'passed' | 'failed' | 'unknown' | 'not-applicable';
  validationResults: ValidationResult[];
  cachedNodes: string[];
  /** Table catalog at commit time (datasets + derived). */
  tables?: string[];
  startedAt: number;
  completedAt?: number;
}

// ─── Workspace (eagle.workspace.v1) ─────────────────────────────────────────

export interface WorkspaceSpec {
  schema: 'eagle.workspace.v1';
  revision: number;
  title: string;
  layout: { type: 'grid'; columns: number };
  components: WorkspaceComponent[];
}

/**
 * The single source of truth for the component vocabulary — the renderer
 * registry, validators, compose prompts and the MCP server all read this
 * array (a drift-guard unit test pins them together).
 */
export const WORKSPACE_COMPONENT_TYPES = [
  'metric',
  'trustgauge',
  'slider',
  'select',
  'table',
  'barchart',
  'line',
  'pie',
  'rulecheck',
  'badge',
  'text',
  'dagview',
  'export',
  'card',
  'list',
  'searchinput',
  'evidence',
  'waveform',
  'videoinspector',
  'image',
  'audio',
  'stattile',
  'heatmap',
  'timeline',
  'progress',
  'quote',
  'medialist',
  'perspective',
  'spectrogram',
  'kittool',
] as const;

export type WorkspaceComponentType = (typeof WORKSPACE_COMPONENT_TYPES)[number];

export interface WorkspaceComponent {
  id: string;
  type: WorkspaceComponentType;
  span: number;
  props: Record<string, unknown>;
  /** Bindings resolve against node outputs and user inputs. */
  bindings?: Record<string, { source: 'node' | 'input' | 'literal'; ref?: string; value?: unknown }>;
  actions?: { change?: string; click?: string };
  /**
   * Kernel-safe one-click actions rendered on the card (model-proposed,
   * dispatcher-gated): { label, actionType, arguments }.
   */
  buttons?: Array<{ label: string; actionType: ActionType; arguments?: Record<string, unknown> }>;
}

// ─── World state / context fabric ────────────────────────────────────────────

export interface Observation {
  id: string;
  at: string;
  kind: 'file' | 'voice' | 'screen' | 'tool-result' | 'user';
  summary: string;
  payload?: unknown;
}

export interface ArtifactRef {
  id: string;
  kind: string;
  name: string;
  contentHash?: string;
  byteSize?: number;
  uri?: string;
  meta?: Record<string, unknown>;
}

export interface WorldState {
  workspaceId: string;
  sessionId: string;
  revision: number;
  intent: { goal: string; constraints: Record<string, unknown>; successCriteria: string[] };
  environment: { platform: 'browser' | 'desktop' | 'remote'; locale: string };
  observations: Observation[];
  artifacts: ArtifactRef[];
  availableCapabilities: string[];
  /** Active model-access selection (BYOK hub) — destination metadata only. */
  model?: { slot: string; mode: 'auto' | 'pinned'; model?: string };
  activeRuns: Array<{ runId: string; planId: string }>;
  permissions: string[];
  workspaceSpec?: WorkspaceSpec;
  userPreferences: Record<string, unknown>;
}

/** The context compiler distills world state into a bounded model request. */
export interface CompiledContext {
  system: string;
  goal: string;
  relevantArtifacts: ArtifactRef[];
  relevantCapabilities: string[];
  tokenBudgetHint: number;
}

// ─── Model routing ───────────────────────────────────────────────────────────

export type TaskType =
  | 'classify'
  | 'extract'
  | 'plan'
  | 'compose_ui'
  | 'generate_sql'
  | 'repair'
  | 'verify_semantic'
  | 'describe'
  | 'edit_ui'
  | 'describe_image';

export interface ModelRequest {
  taskType: TaskType;
  complexity: 'low' | 'medium' | 'high';
  requiresVision: boolean;
  requiresTools: boolean;
  inputTokenBudget: number;
  outputTokenBudget: number;
  latencyBudgetMs?: number;
  sessionId: string;
}

export interface RouteDecision {
  model: string;
  lane: 'fast' | 'verification' | 'user';
  reason: string;
}

/** Envelope returned by every model-assisted call, with the served model recorded. */
export interface ModelOutcome<T = unknown> {
  data: T;
  servedModel: string;
  servedProvider?: string;
  latencyMs: number;
  usage?: { inputTokens: number; outputTokens: number };
  /** Normalized function/tool calls when the model chose to act (Phase: agentic loop). */
  /** `id` is the upstream tool_call id — REQUIRED for protocol-correct turn-2 replay. */
  toolCalls?: Array<{ id?: string; name: string; arguments: string }>;
}


// ─── Workspace actions (typed patches — spec §8) ────────────────────────────

export interface WorkspaceBinding {
  source: 'node' | 'input' | 'literal';
  ref?: string;
  value?: unknown;
}

export type WorkspaceAction =
  | { type: 'input.update'; key: string; value: unknown }
  | { type: 'node.add'; node: ExecutionNode }
  | { type: 'node.update'; nodeId: string; node: ExecutionNode }
  | { type: 'node.remove'; nodeId: string }
  | { type: 'component.add'; component: WorkspaceComponent }
  | { type: 'component.remove'; componentId: string }
  | { type: 'component.update'; componentId: string; props: Record<string, unknown> }
  | { type: 'binding.update'; componentId: string; field: string; binding: WorkspaceBinding }
  | { type: 'constraint.add'; label: string; a: WorkspaceBinding; b: WorkspaceBinding }
  | { type: 'dataset.join'; csvB: string; kind: 'inner' | 'left' };

export interface WorkspacePatch {
  /** Revision this patch was computed against — stale patches are rejected. */
  baseRevision: number;
  actions: WorkspaceAction[];
}

// ─── Verification badge matrix (audit P0 — single source of truth) ─────────

export interface BadgeState {
  label: 'VERIFIED' | 'CONSTRAINT FAILED' | 'UNVERIFIED' | 'EXECUTED' | 'COMPUTING' | 'EXECUTION FAILED' | 'NO RUNS';
  tone: 'ok' | 'warn' | 'danger' | 'muted' | 'accent';
  /** True only when execution completed AND business rules passed (if any). */
  exportAllowed: boolean;
}

export function verificationBadge(
  snap: {
    status: ExecutionSnapshot['status'];
    executionVerified?: boolean;
    businessVerification: ExecutionSnapshot['businessVerification'];
  } | null,
): BadgeState {
  if (!snap) return { label: 'NO RUNS', tone: 'muted', exportAllowed: false };
  if (snap.status === 'running') return { label: 'COMPUTING', tone: 'accent', exportAllowed: false };
  if (snap.status === 'failed') return { label: 'EXECUTION FAILED', tone: 'danger', exportAllowed: false };
  switch (snap.businessVerification) {
    case 'passed': return { label: 'VERIFIED', tone: 'ok', exportAllowed: true };
    case 'failed': return { label: 'CONSTRAINT FAILED', tone: 'warn', exportAllowed: false };
    case 'unknown': return { label: 'UNVERIFIED', tone: 'warn', exportAllowed: false };
    default: return { label: 'EXECUTED', tone: 'muted', exportAllowed: true };
  }
}

// ─── Lightweight schema validation (no ajv dependency in v1) ────────────────

export function validateAgainstSchema(value: unknown, schema: Record<string, unknown>, validator = 'json-schema'): ValidationResult {
  const r = validateNode(value, schema, '');
  return { valid: r.ok, validator, details: r.details };
}

/**
 * Recursive, dependency-free JSON-schema subset: type · required · properties
 * (nested objects/arrays) · items · enum · finite numbers. A NaN/Infinity
 * "number" is NOT a valid number (audit P0-05 — shallow validation let
 * non-finite results pass as verified).
 */
function validateNode(value: unknown, schema: Record<string, unknown>, path: string): { ok: boolean; details?: string } {
  const at = (k: string) => (path ? `${path}.${k}` : k);
  const type = schema['type'];
  if (type) {
    const types = Array.isArray(type) ? (type as string[]) : [type as string];
    const matches = (t: string): boolean => {
      if (t === 'object') return typeof value === 'object' && value !== null && !Array.isArray(value);
      if (t === 'array') return Array.isArray(value);
      if (t === 'string') return typeof value === 'string';
      if (t === 'boolean') return typeof value === 'boolean';
      if (t === 'number') return typeof value === 'number' && Number.isFinite(value);
      if (t === 'integer') return typeof value === 'number' && Number.isInteger(value);
      if (t === 'null') return value === null;
      return true; // unknown keyword — not enforced
    };
    if (!types.some((t) => matches(t))) {
      return { ok: false, details: `${path || 'value'}: expected ${types.join('|')}` };
    }
  }
  const enumValues = schema['enum'] as unknown[] | undefined;
  if (enumValues && !enumValues.some((e) => e === value)) return { ok: false, details: `${path || 'value'}: must be one of ${enumValues.map(String).join('|')}` };
  if (type === 'object' && value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const required = schema['required'] as string[] | undefined;
    if (required) {
      const missing = required.filter((k) => !(k in obj));
      if (missing.length) return { ok: false, details: `missing: ${missing.join(', ')}` };
    }
    const props = schema['properties'] as Record<string, Record<string, unknown>> | undefined;
    if (props) {
      for (const [k, ps] of Object.entries(props)) {
        if (obj[k] === undefined || obj[k] === null) continue;
        const r = validateNode(obj[k], ps, at(k));
        if (!r.ok) return r;
      }
    }
  }
  if (type === 'array' && Array.isArray(value)) {
    const items = schema['items'] as Record<string, unknown> | undefined;
    if (items) {
      for (let i = 0; i < value.length; i++) {
        if (value[i] === undefined || value[i] === null) continue;
        const r = validateNode(value[i], items, `${path || 'value'}[${i}]`);
        if (!r.ok) return r;
      }
    }
  }
  return { ok: true };
}

// ─── DARK EAGLE: typed events, actions, component specs ─────────────────────

export type EagleEventType =
  | 'file.added'
  | 'file.profiled'
  | 'file.extracted'
  | 'dataset.loaded'
  | 'dataset.selected'
  | 'dataset.updated'
  | 'media.playback.changed'
  | 'media.segment.selected'
  | 'voice.transcript.final'
  | 'screen.capture.accepted'
  | 'user.intent.submitted'
  | 'ui.action.invoked'
  | 'ui.selection.changed'
  | 'model.plan.proposed'
  | 'model.plan.rejected'
  | 'model.skipped'
  | 'tool.started'
  | 'tool.completed'
  | 'tool.failed'
  | 'job.progress'
  | 'job.completed'
  | 'validation.completed'
  | 'workspace.committed'
  | 'memory.retrieved'
  | 'integration.updated'
  | 'artifact.created';

export type EventOrigin = 'user' | 'kernel' | 'worker' | 'connector';

export interface EagleEvent {
  id: string;
  type: EagleEventType;
  timestamp: string;
  workspaceId: string;
  sessionId: string;
  correlationId: string;
  inputVersion: number;
  workspaceRevision: number;
  origin: EventOrigin;
  payload?: Record<string, unknown>;
  parentEventId?: string;
}

export type ActionType =
  | 'compute'
  | 'filter'
  | 'open-panel'
  | 'execute-tool'
  | 'compose-workspace'
  | 'request-approval'
  | 'create-artifact'
  // typed workspace patches — routed to the ONE dispatcher (dispatchWorkspaceAction)
  | 'component.add'
  | 'component.update'
  | 'component.remove'
  | 'binding.update'
  | 'node.add'
  | 'node.update'
  | 'node.remove'
  | 'constraint.add'
  | 'dataset.join';

export interface ActionRequest {
  actionId: string;
  workspaceId: string;
  sourceComponentId?: string;
  baseRevision: number;
  actionType: ActionType;
  arguments: Record<string, unknown>;
}

export type LayoutRegion = 'main' | 'left' | 'right' | 'bottom';
export type PreferredSize = 'compact' | 'medium' | 'hero';

export interface ComponentLayoutSpec {
  region: LayoutRegion;
  priority: number;
  minWidth: number;
  preferredSize: PreferredSize;
  dockable: boolean;
  resizable: boolean;
}

export interface ComponentActionSpec {
  actionType: ActionType;
  label: string;
  args?: Record<string, unknown>;
}

export interface ComponentVisibility {
  when: string;
  operator: 'exists' | 'equals';
  value?: unknown;
}

/**
 * The declarative component contract: the model composes these; the
 * registry decides which renderer serves them. No arbitrary JS, no unsafe
 * HTML, no unvalidated expressions.
 */
export interface LiquidComponentSpec {
  id: string;
  type: string;
  schemaVersion: string;
  title: string;
  layout: ComponentLayoutSpec;
  props: Record<string, unknown>;
  bindings: Record<string, { source: 'node' | 'input' | 'literal'; ref?: string; value?: unknown }>;
  actions: ComponentActionSpec[];
  visibility?: ComponentVisibility;
  evidenceRefs?: string[];
}

// ─── Phase 1/2 contract completion: selection + component-spec validation ───

/** One cross-component selection — the旗舰 demo's connective tissue. */
export interface WorkspaceSelection {
  componentId: string;
  /** Row key / label of the selected datum inside the component. */
  key?: string;
  value?: unknown;
  at: string;
}

/**
 * Component-registry validation (Phase 1 contract): types must be renderer
 * known, spans within the 12-col grid, bindings resolvable against the plan.
 * `plan` may be null for spec-only checks (stage-A specs bind derived inputs).
 */
export function validateComponentSpec(
  spec: { components: Array<{ id: string; type: string; span: number; bindings?: Record<string, { source: string; ref?: string }> }> },
  plan?: { nodes: Array<{ id: string }>; inputs: Record<string, unknown> } | null,
  allowedTypes?: Iterable<string>,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const ALLOWED = new Set<string>(allowedTypes ?? WORKSPACE_COMPONENT_TYPES);
  const nodeIds = new Set((plan?.nodes ?? []).map((n) => n.id));
  const inputKeys = new Set(Object.keys(plan?.inputs ?? {}));
  const ids = new Set<string>();
  for (const c of spec.components) {
    if (ids.has(c.id)) errors.push(`duplicate component id: ${c.id}`);
    ids.add(c.id);
    if (!ALLOWED.has(c.type)) errors.push(`component ${c.id}: unknown type '${c.type}'`);
    const span = Math.round(c.span ?? 12);
    if (!(span >= 1 && span <= 12)) errors.push(`component ${c.id}: span ${c.span} outside 1..12`);
    for (const [field, b] of Object.entries(c.bindings ?? {})) {
      if (b.source === 'node') {
        const target = (b.ref ?? '').replace(/^node\./, '').split('.')[0];
        if (!target || !nodeIds.has(target)) errors.push(`component ${c.id}: binding '${field}' references unknown node '${target}'`);
      } else if (b.source === 'input' && plan) {
        if (!(b.ref && inputKeys.has(b.ref))) errors.push(`component ${c.id}: binding '${field}' references unknown input '${b.ref}'`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
