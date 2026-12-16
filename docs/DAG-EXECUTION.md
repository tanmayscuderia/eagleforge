# Eagle DAG — Execution Runtime + Snapshot Protocol

The model's plan becomes an explicit graph. The executor runs it and commits
exactly one authoritative snapshot per successful run.

## Snapshot protocol (Stage 1)

1. Capture `inputVersion` at run start — the run belongs to THIS input state.
2. Node outputs accumulate in a **staging map** (function-local).
3. Status-only progress events update the UI (shimmer + node statuses);
   committed outputs remain visible — values never flicker mid-run.
4. After execution: business rules evaluate against **staging** outputs.
5. **CAS commit**: the snapshot publishes only if `inputVersion` is still
   current. Otherwise the run logs `stale run discarded` and its outputs are
   dropped — mixing runs is structurally impossible (race regression test:
   concurrent 12%/20% runs resolve to their own inputs).
6. The receipt persists with the snapshot (execution ⊕ business verification).
7. **Every studio uses this path** — pricing, analytics, document, audio,
   video, image and search all `markRunning` → execute → `commitSnapshot`.
   Studios that skip the kernel render "NO RUNS" with empty outputs (a bug the
   quality harness caught; fixed).
8. **SQL serialization** — DuckDB connections share the catalog; the shared
   `t` alias is mutex-protected so overlapping analytics queries can never
   read another dataset's rows.

## Runtime guarantees

Topological execution · cycle detection (`E_PLAN_CYCLE`) · typed bindings ·
content-addressed caching (capability version + normalized input) · bounded
retries · timeout + cancellation (AbortSignal) · dependency-failure
propagation · parameter invalidation (`invalidatedBy(inputKey)`).

## Node statuses

`pending → ready → running → validating → succeeded | failed | cancelled`
(+ `awaiting_approval`, `stale`) — live in the Canvas trace rail and `dagview`.

## Receipt + verification levels

| Level | Meaning |
|---|---|
| `verified` (execution) | every executed node succeeded |
| `businessVerification` | workspace rule constraints: passed / failed / unknown / not-applicable |

A green execution with a failed business constraint renders amber — never
misleading green.

## Repair policy

On failure: classify → contract/inputs re-check → deterministic fallback →
narrow model repair (`repair` task, escalation lane) → re-validate → re-run
the node + downstream. **Max 2 model-assisted attempts**, then user
clarification. (Model-assisted repair lands with Fireworks key mode.)
