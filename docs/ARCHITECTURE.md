# Eagle Live — Architecture

**The core idea in one line:** the model never executes anything. It thinks in
typed plans; deterministic tools execute; independent validators verify; the
workspace renders results bound to real computation.

## Data flow

```
User intent / files / voice        ← untrusted DATA, never instructions
        │
        ▼
CONTEXT FABRIC (packages/context-fabric)
  WorldState: intent, artifacts (+content hashes), observations,
  permissions, active runs
        │  context compiler → BOUNDED request
        ▼
MODEL (packages/intelligence-router → apps/api → Fireworks)
  lanes: fast (GLM Flash) · orchestration (DeepSeek V4.1) ·
  verification/escalation (GLM 5.3 / Nexus auto)
        │  emits TYPED PLAN (JSON, schema-checked, capability ids only)
        ▼
CAPABILITY REGISTRY (packages/capability-registry)
  manifests · retrieval (artifact-compat + lexical rank) · lazy execute
        │
        ▼
EAGLE DAG (packages/dag-adapter)
  topo order · cycle detection · typed bindings · parallel-ready ·
  content-addressed cache · bounded retries · cancellation ·
  parameter invalidation
        │ per node
        ▼
VALIDATORS — deterministic first (schema, numeric, rule),
model-verify only as supplement. Failed → bounded repair, never silent pass.
        │ pass
        ▼
WORKSPACE RENDERER (apps/web/src/workspace/renderer.tsx)
  eagle.workspace.v1 · components bind to node outputs & user inputs ·
  sliders recompute LOCALLY (no model call) · VERIFIED/PROVISIONAL labels
        │
        ▼
EXECUTION RECEIPT — per-node status/duration/cache/validators + model calls.
Feeds Eagle Control, export provenance, Eagle Lab training data.
```

## The six layers

### 1. Context Fabric — the world model
Structured `WorldState` (see `packages/contracts`): intent + constraints,
artifacts with content hashes, observations (file/voice/screen/tool-result),
permissions, active runs. The **context compiler** distills it into a bounded
model request: goal + ≤3 artifact schemas + 6–12 relevant capabilities — never
unbounded history. File profiling (CSV parse, column types, row counts) is
**deterministic — no model is needed to understand a file**.

### 2. Intelligence Router — which model thinks
Deterministic policies per task type: low-complexity semantic decisions →
`glm-5p3-flash`; planning/composition/SQL → DeepSeek V4.1 Flash; high
complexity, repairs and semantic verification → escalation lane. `auto`
(Nexus Auto) is an opt-in mode. Keys live server-side (`apps/api`); user BYOK
keys ride as provider headers. The served model is recorded on every call.
See [MODEL-ROUTING.md](MODEL-ROUTING.md).

### 3. Capability Registry — how Eagle knows every tool
Each tool is a **manifest**: id, version, description, JSON input/output
schemas, accepts/produces artifact types, execution target, determinism,
effects, timeout, lazy `execute`, optional validator. Retrieval filters by
artifact compatibility and ranks lexically (semantic + historical-success
weights arrive with Eagle Lab). Adapters: built-ins (CSV/aggregate/compute/
JellyKit image), Mortar + Perspective + z3 via the Eagle engine gateway (MCP).
See [CAPABILITY-REGISTRY.md](CAPABILITY-REGISTRY.md).

### 4. Eagle DAG — the execution engine
Plans become graphs: topological execution, cycle detection, typed binding
resolution, content-addressed caching (capability version + normalized input),
bounded retries, cancellation, and **parameter invalidation** — changing the
discount slider re-runs only affected nodes + transitive dependents, at
browser speed, with zero model calls. Explicit node statuses
(`pending/ready/running/awaiting_approval/validating/succeeded/failed/cancelled/stale`)
and revision checks prevent stale results overwriting newer work.
See [DAG-EXECUTION.md](DAG-EXECUTION.md).

### 5. Workspace Renderer — the visible product
`eagle.workspace.v1` specs are declarative: the model emits component
declarations + bindings, **never executable JavaScript**. Components (metric,
slider, select, table, barchart, rulecheck, badge, text, dagview, export)
bind to DAG outputs and user inputs. Every workspace is labeled VERIFIED or
PROVISIONAL from real validator outcomes. See [WORKSPACE-RENDERER.md](WORKSPACE-RENDERER.md).

### 6. Receipts & Eagle Control
Every run yields a receipt: per-node status/duration/cache-hit/validators,
model calls, verified flag. It powers the Control panel trace, export
provenance, and (later) Eagle Lab training-data export.

## Honest states — the design principle
- Model unreachable → **deterministic mode**: parsing, planning-fallback,
  execution, workspace and export stay real; the UI labels it.
- Remote capability without gateway credentials → registered but
  `E_UNAVAILABLE`; never a fake success.
- Lab shows "awaiting benchmark" until numbers are measured. **Numbers are
  never fabricated.**
- `verified` is true only when every validator actually ran and passed.

## Deployment shape
Browser-first and local-first: parsing, analytics, recompute and validation
run on the user's device. The VPS hosts the static app, the inference proxy
(`apps/api`, holds keys), and the existing Eagle engine gateway (MCP). See
[DEPLOYMENT.md](DEPLOYMENT.md).
