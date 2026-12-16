# Eagle DAG — Execution Runtime

(`packages/dag-adapter`) The model's plan becomes an explicit graph — never a
loose series of chat messages.

## Plan shape

```ts
interface ExecutionPlan {
  planId; workspaceId; revision;
  nodes: ExecutionNode[];   // capabilityId + typed InputBindings + deps
  inputs: Record<name, {type, value, min, max, label}>;  // workspace-bound
}
```

Bindings: `{source:'node', ref:'node.<id>.output.<path>'}` ·
`{source:'input', ref:'<inputName>'}` · `{source:'literal', value}`.

## Runtime guarantees

- **Topological execution** with cycle detection (`E_PLAN_CYCLE` refuses).
- **Typed binding resolution** across node outputs and user inputs.
- **Content-addressed caching** — key = capability version + normalized input
  + params; unchanged inputs are cache hits (shown in Control + receipts).
- **Bounded retries** per node (`retryLimit`), each attempt re-validated.
- **Timeout + cancellation** via AbortSignal.
- **Parameter invalidation** — `invalidatedBy(plan, 'discount')` returns the
  node + transitive dependents; sliders re-run only those, locally,
  at browser speed, with **no model call**.
- **Revision checks** — stale results never overwrite newer workspace work.

## Node statuses

`pending → ready → running → validating → succeeded | failed | cancelled`
(+ `awaiting_approval`, `stale`) — the Control panel renders the live trace.

## ExecutionResult + Receipts

Every node yields `{status, output, artifacts, durationMs, cached?, error?,
validation[]}`. A run yields a **receipt**: nodes, model calls, validators
run, and a `verified` flag that is true only when every executed node passed
its validators. Receipts are export provenance and, later, Eagle Lab training
data.

## Repair policy (in flight)

On failure: classify → re-check contract + inputs → deterministic fallback →
narrow model repair request (`repair` task, escalation lane) → re-validate →
re-run node + downstream. **Max 2 model-assisted attempts**, then user
clarification. The goal is controlled recovery, not infinite loops.

## Parallel candidate execution (design)

For ambiguous joins/decisions, multiple validated candidates execute and are
evaluated on referential coverage, duplicates, nulls, schema fit and
numerical consistency — the best *verified* result wins, not the most
confident model.
