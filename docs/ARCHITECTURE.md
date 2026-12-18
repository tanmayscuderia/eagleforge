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
WORKSPACE RENDERER (apps/web) — 27 components bound to committed outputs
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
3. **Capability Registry** — 16 capabilities, lazy execution, retrieval (see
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

## Honest states

- Model unreachable → **deterministic mode** (labeled: the AI pill reads
  `deterministic fallback`) — parsing, planning fallback, execution,
  workspace and export stay real; receipts record what actually served.
- Chat-only BYOK plans (Z.ai Coding) → catalog served from the known GLM
  set after a 1-token key verification (labeled in the response).
- Remote capability without gateway env → registered, `E_UNAVAILABLE`.
- Business constraint unsatisfied → amber **NOT SATISFIED**, never green.
- Lab → "awaiting benchmark" until measured.
