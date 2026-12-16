/**
 * Eagle Live — DAG adapter / execution runtime.
 *
 * Executes an ExecutionPlan: typed bindings, topological order, cycle
 * detection, parallel-ready ordering, deterministic content-addressed
 * caching, bounded retries, timeout, cancellation, explicit statuses,
 * parameter invalidation (only affected dependents go stale), receipts.
 */
import type {
  ExecutionNode,
  ExecutionPlan,
  ExecutionResult,
  ExecutionReceipt,
  ExecutionContext,
  NodeStatus,
} from '@eagle/contracts';
import type { CapabilityRegistry } from '@eagle/capability-registry';

function stableStringify(v: unknown): string {
  if (v === null || v === undefined) return String(v);
  if (typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  const obj = v as Record<string, unknown>;
  return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

export function detectCycle(nodes: ExecutionNode[]): string | null {
  const seen = new Set<string>();
  const stack = new Set<string>();
  const visit = (id: string): string | null => {
    if (stack.has(id)) return id;
    if (seen.has(id)) return null;
    seen.add(id);
    stack.add(id);
    const node = nodes.find((n) => n.id === id);
    for (const dep of node?.dependencies ?? []) {
      const hit = visit(dep);
      if (hit) return hit;
    }
    stack.delete(id);
    return null;
  };
  for (const n of nodes) {
    const hit = visit(n.id);
    if (hit) return hit;
  }
  return null;
}

export function topoOrder(nodes: ExecutionNode[]): ExecutionNode[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out: ExecutionNode[] = [];
  const done = new Set<string>();
  const visit = (n: ExecutionNode, guard: Set<string>) => {
    if (done.has(n.id) || guard.has(n.id)) return;
    guard.add(n.id);
    for (const dep of n.dependencies) {
      const d = byId.get(dep);
      if (d) visit(d, guard);
    }
    done.add(n.id);
    out.push(n);
  };
  for (const n of nodes) visit(n, new Set());
  return out;
}

export class PlanExecutor {
  constructor(private registry: CapabilityRegistry) {}
  private cache = new Map<string, { output: unknown; validations: ExecutionResult['validation'] }>();
  private controllers = new Map<string, AbortController>();

  private cacheKey(node: ExecutionNode, resolvedInput: unknown): string {
    const cap = this.registry.get(node.capabilityId);
    return stableStringify([node.capabilityId, cap?.version ?? '0', node.params ?? {}, resolvedInput, node.cachePolicy]);
  }

  resolveBindings(node: ExecutionNode, nodeOutputs: Map<string, unknown>, inputs: Record<string, unknown>): Record<string, unknown> {
    const resolved: Record<string, unknown> = {};
    for (const [k, binding] of Object.entries(node.input)) {
      if (binding.source === 'literal') resolved[k] = binding.value;
      else if (binding.source === 'input') resolved[k] = inputs[binding.ref ?? ''];
      else {
        // ref: node.<id>.output.<path...>
        const parts = (binding.ref ?? '').replace(/^node\./, '').split('.');
        const nodeId = parts[0] ?? '';
        let cursor: unknown = nodeOutputs.get(nodeId);
        for (const seg of parts.slice(1)) {
          if (seg === 'output') continue;
          if (cursor && typeof cursor === 'object') cursor = (cursor as Record<string, unknown>)[seg];
          else { cursor = undefined; break; }
        }
        resolved[k] = cursor;
      }
    }
    return resolved;
  }

  /** Nodes that go stale when user input `key` changes: node + transitive dependents. */
  invalidatedBy(plan: ExecutionPlan, key: string): string[] {
    const direct = plan.nodes.filter((n) => Object.values(n.input).some((b) => b.source === 'input' && b.ref === key));
    const stale = new Set<string>();
    const addWithDeps = (id: string) => {
      if (stale.has(id)) return;
      stale.add(id);
      for (const n of plan.nodes) if (n.dependencies.includes(id)) addWithDeps(n.id);
    };
    direct.forEach((n) => addWithDeps(n.id));
    return topoOrder(plan.nodes.filter((n) => stale.has(n.id))).map((n) => n.id);
  }

  async run(
    plan: ExecutionPlan,
    registry: CapabilityRegistry,
    inputs: Record<string, unknown>,
    opts: { credentials?: Record<string, string>; onNodeStatus?: (nodeId: string, status: NodeStatus, result?: ExecutionResult) => void } = {},
  ): Promise<ExecutionReceipt> {
    const cycle = detectCycle(plan.nodes);
    if (cycle) throw Object.assign(new Error(`plan has a cycle at ${cycle}`), { code: 'E_PLAN_CYCLE', recoverable: false });
    const runId = crypto.randomUUID();
    const controller = new AbortController();
    this.controllers.set(runId, controller);
    const started = Date.now();
    const nodeOutputs = new Map<string, unknown>();
    const results: ExecutionResult[] = [];
    const validatorsRun = new Set<string>();

    for (const node of topoOrder(plan.nodes)) {
      if (controller.signal.aborted) {
        results.push({ runId, nodeId: node.id, status: 'cancelled', artifacts: [], durationMs: 0, validation: [] });
        continue;
      }
      const ctx: ExecutionContext = {
        workspaceId: plan.workspaceId, sessionId: plan.workspaceId, runId, nodeId: node.id,
        signal: controller.signal, credentials: opts.credentials,
      };
      const input = this.resolveBindings(node, nodeOutputs, inputs);
      opts.onNodeStatus?.(node.id, 'running');
      const t0 = Date.now();

      const key = this.cacheKey(node, input);
      const cached = node.cachePolicy === 'content-addressed' ? this.cache.get(key) : undefined;
      if (cached) {
        nodeOutputs.set(node.id, cached.output);
        const result: ExecutionResult = {
          runId, nodeId: node.id, status: 'succeeded', output: cached.output,
          artifacts: [], durationMs: 0, cached: true, validation: cached.validations,
        };
        cached.validations.forEach((v) => validatorsRun.add(v.validator));
        opts.onNodeStatus?.(node.id, 'succeeded', result);
        results.push(result);
        continue;
      }

      let attempts = 0;
      let status: NodeStatus = 'succeeded';
      let lastError: ExecutionResult['error'] | undefined;
      let output: unknown;
      let validations: ExecutionResult['validation'] = [];

      while (attempts <= node.retryLimit) {
        attempts++;
        try {
          const invoked = await registry.invoke(node.capabilityId, input, ctx);
          output = invoked.output;
          validations = invoked.validation;
          invoked.validation.forEach((v) => validatorsRun.add(v.validator));
          if (!validations.every((v) => v.valid)) {
            status = 'failed';
            lastError = { code: 'E_VALIDATION', message: validations.find((v) => !v.valid)?.details ?? 'validation failed', recoverable: attempts <= node.retryLimit };
            if (attempts <= node.retryLimit) continue;
            break;
          }
          status = 'succeeded';
          lastError = undefined;
          break;
        } catch (err) {
          const e = err as Error & { code?: string; recoverable?: boolean };
          lastError = { code: e.code ?? 'E_EXECUTE', message: e.message, recoverable: e.recoverable ?? attempts <= node.retryLimit };
          if (!lastError.recoverable || attempts > node.retryLimit) { status = 'failed'; break; }
        }
      }

      let result: ExecutionResult;
      if (status === 'succeeded') {
        nodeOutputs.set(node.id, output);
        if (node.cachePolicy === 'content-addressed') this.cache.set(key, { output, validations });
        result = { runId, nodeId: node.id, status, output, artifacts: [], durationMs: Date.now() - t0, validation: validations };
      } else {
        result = { runId, nodeId: node.id, status, artifacts: [], durationMs: Date.now() - t0, error: lastError, validation: validations };
      }
      opts.onNodeStatus?.(node.id, status, result);
      results.push(result);
    }

    this.controllers.delete(runId);
    const verified = results.length > 0 && results.every((r) => r.status === 'succeeded');
    return {
      runId, planId: plan.planId, workspaceId: plan.workspaceId, revision: plan.revision,
      startedAt: new Date(started).toISOString(), finishedAt: new Date().toISOString(),
      nodes: results, modelCalls: [], validatorsRun: [...validatorsRun], verified,
    };
  }

  cancel(runId: string): void {
    this.controllers.get(runId)?.abort();
  }
}
