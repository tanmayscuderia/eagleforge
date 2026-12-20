# EagleForge — Architecture (v3, liquid)

**One-line principle:** workspaces form like a liquid — stage A commits a
deterministic studio in ~150-260ms, stage B lets the model recompose it in
the background. The model never executes anything: it reads a ground-truth
packet (full tool inventory, aggregate-only data profile, session memory,
EagleKit catalog), composes typed plans + workspace specs, and a bounded
repair round fixes its own validation errors. Deterministic tools execute
locally; independent validators verify; every run commits an atomic
snapshot. See [TOOL-CALLING.md](TOOL-CALLING.md) and
[LIQUID-ARCHITECTURE.md](LIQUID-ARCHITECTURE.md).

## Data flow (v2)

```
Intent · files · voice · screen        ← untrusted DATA, never instructions
        │
        ▼
CONTEXT FABRIC (packages/context-fabric)
  WorldState → ContextPacket v2: full tool inventory (26 executors + 845
  EagleKit catalog entries, retrieval-picked + honestly marked), aggregate-
  only data profile (k-anonymity ≥5 rows, zero sample values), session
  memory, families → bounded model request
        │
        ▼
INTELLIGENCE ROUTER (packages/intelligence-router → apps/api proxy)
  lanes: fast (GLM Flash) · orchestration (DeepSeek V4.1) · escalation ·
  user (pinned via the Model Access hub) · open-weight-only policy enforced
  server-side (model allowlist) · BYOK slots: Fireworks · Nexus · Z.ai Coding/API
        │  validated composition {plan, workspace}
        ▼
CAPABILITY REGISTRY (packages/capability-registry)
  26 capabilities · retrieval · schema-checked invocation · format detection
        │
        ▼
EAGLE DAG (packages/dag-adapter)
  topo · cycle detect · content-addressed cache · retries · timeouts ·
  dependency-failure propagation · parameter invalidation
        │ per-node status streams; OUTPUTS ACCUMULATE IN STAGING
        ▼
EXECUTION SNAPSHOT (atomic commit)  ← single authoritative state
  staging outputs + inputs + business verification → commitSnapshot()
  CAS-gated on inputVersion: stale runs can never publish
        │
        ▼
WORKSPACE RENDERER (apps/web) — 30 components bound to committed outputs
        │  trust rings · serif stattile hero (delta + sparkline) · pivot
        │  (Eagle perspective module) · heatmap/timeline/progress/quote
        │  · agent copilot panel: reasoning stream + memory + area-aware
        │  chat + jobs queue (every pipeline reports live status)
        │
        ▼
RECEIPT — executionVerified ⊕ businessVerification ⊕ per-node validation
```

## The snapshot protocol (Stage 1)

The renderer **never** reads in-flight DAG outputs. The executor accumulates
node outputs in a staging map; statuses stream as progress only. After all
nodes finish:

1. Business rules (workspace `rulecheck` components) evaluate against
   **staging** outputs.
2. A complete `ExecutionSnapshot` assembles: outputs, inputs, node statuses,
   `executionVerified`, `businessVerification`
   (`passed | failed | unknown | not-applicable`), validators, cached nodes.
3. The snapshot commits **only if `inputVersion` is still current** — a slider
   moved mid-run means the run is stale and is discarded, not rendered.
4. All components re-render from the committed snapshot. Rapid input changes
   therefore can never mix outputs across runs (race regression test:
   `pricing.golden.test.ts`).

## Layers

1. **Context Fabric** — world model + bounded compiler (see
   [CONTEXT-FABRIC.md](CONTEXT-FABRIC.md)).
2. **Intelligence Router** — lanes, open-weight allowlist, BYOK slots with
   per-plan endpoints and catalog fallback (see [MODEL-ROUTING.md](MODEL-ROUTING.md)).
3. **Capability Registry** — 16 manifests in the package + app-level
   registrations (the packet's 26 tools), lazy execution, retrieval (see
   [CAPABILITY-REGISTRY.md](CAPABILITY-REGISTRY.md)).
4. **Eagle DAG** — see [DAG-EXECUTION.md](DAG-EXECUTION.md).
5. **Workspace Renderer** — 30 components, incl. the `kittool` embed card (see
   [WORKSPACE-RENDERER.md](WORKSPACE-RENDERER.md)).
6. **Persistence** — sessions auto-save to IndexedDB after every verified run
   (world + spec + inputs + receipt + node outputs); Recent sessions restore
   fully without a model call. OPFS for artifacts is the next storage tier.
7. **Quality Ledger** — every push produces runner-produced evidence
   (quality/latest.json, coverage matrix, per-test records with the tested
   commit); see [QUALITY-LEDGER.md](QUALITY-LEDGER.md).

## Ownership — agent turns (Dec 20)

The copilot is the one writer that acts *over time* (model call → tool →
repair round), so every turn carries an immutable **owner token**: the chat
id, workspace id and build epoch it started in, plus its run id.

- A workspace replacement (build, media, document, combined, restore) bumps
  the build epoch and stops the live turn; a tool that returns late
  re-checks its owner and does not execute (AGENT-E2E-008).
- A reply lands only in its owner's transcript; a superseded run publishes
  nothing — run order is tracked in the store.
- `world.sessionId` is the CHAT and `world.workspaceId` the WORKSPACE; both
  are persisted. **+ New chat** rotates only the chat id — the workspace's
  verified facts stay; a new dataset or studio rotates both, and the old
  workspace's facts, tables and approvals are unreachable (AGENT-E2E-005,
  IDENT-UNIT-01/02).
- A code approval is bound to ONE immutable proposal — exact payload preview,
  a fingerprint over code + tables, its owner; an old button can never
  approve a newer payload (`lib/codeApproval.ts` — AGENT-E2E-006,
  APPR-UNIT-01…03).
- A tool call's `validation` array is the truth: an invalid output is not
  rendered, not remembered, not logged as a result — in the loop, in
  `execute-tool` and in the capability chips (AGENT-E2E-007).
- `compose_workspace` returns a discriminated outcome (`no-dataset` / `stale`
  / `reattach` / committed) and routes image, document and mixed drops
  through their real builders (AGENT-E2E-009).
- DuckDB tables are registered per workspace; SQL naming a foreign table is
  refused before the engine (`E_SQL_SCOPE` — SCOPE-UNIT-01…03).

## Declarative layers — no execution logic

- **Templates** (`apps/web/src/templates/registry.ts`) — five manifests over
  the native builders, ranked by intent + ingested kinds + shape.
- **Business recipes** (`templates/businessRecipes.ts` + generated
  `businessRecipes.data.ts`) — 60 launchers over those builders; readiness is
  DERIVED from the live registry + the workspace's real inputs, never read
  off the descriptor ([BUSINESS-RECIPES.md](BUSINESS-RECIPES.md)).
- **Stage B candidate** — the model's composition is a candidate: executed
  against run-local staging, business-checked against its own spec, and
  committed as ONE atomic store update (`commitCandidateWorkspace`) only if
  the workspace is still exactly as it was.

## Honest states

- Model unreachable → **deterministic mode** (labeled: the AI pill reads
  `deterministic fallback`) — parsing, planning fallback, execution,
  workspace and export stay real; receipts record what actually served.
- Chat-only BYOK plans (Z.ai Coding) → catalog served from the known GLM
  set after a 1-token key verification (labeled in the response).
- Remote capability without gateway env → registered, `E_UNAVAILABLE`.
- Business constraint unsatisfied → amber **NOT SATISFIED**, never green.
- Lab → "awaiting benchmark" until measured.
