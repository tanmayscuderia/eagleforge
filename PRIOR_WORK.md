# PRIOR_WORK.md — what existed before the buildathon

EagleForge is the integration layer of a pre-existing, private ecosystem.
Everything below predates the Fireworks Ultra-fast Buildathon; this submission
is the newly-built integration + product shell that binds them.

| Prior asset | Pre-existing role | Used in EagleForge as |
|---|---|---|
| **Eagle engine (LayerClaw, private)** | capability manifests, typed-plan compiler, runtime (budgets/artifacts/policy), z3 + OR-Tools capability fleet, 14 Mortar document ops, Perspective viz — all served over MCP by `eagle-gateway` on our VPS | remote capability execution target (`eagle.documents.*`, `eagle.perspective.*`, `eagle.verify.*` via the registry's `mcp` execution target) |
| **ats-infrastructure (private)** | hardened VPS deployment: Supabase, Qdrant, nginx, oauth2 gate, evals (250-pass gate), deploy recipes | hosting for apps/api + the workspace frontend |
| **EagleKit / OpenJellyKit (MIT fork)** | 800+ offline-first browser tools, per-tool `meta.ts`/`logic.ts` contract, auto-registry | model for the capability-manifest adapter pattern; `jellykit.image.compress.v1` local image capability |
| **Eagle Forma (private)** | Rust/WASM rendering engine + MCP tools + model-router service skeleton | router service lineage; forma-eval pattern informs Eagle Lab |
| **nexus-model-routing skill** | pre-built Fireworks/Nexus endpoint + model-ID + BYOK knowledge | router configuration |

Newly created during the buildathon: this repository — typed contracts, capability
registry + retrieval, context fabric, snapshot-committing DAG adapter (topo/cycle/
cache/retries/invalidate), intelligence router with open-weight lanes, an 18-component
workspace renderer, the EagleForge Liquid Glass UI (Home/Canvas/Lens/Control/Vault/Lab),
DuckDB-WASM SQL capability, media capabilities (audio/video), a document-search workflow,
a hardened inference proxy (allowlists/budgets/CORS), IndexedDB session persistence, a
deterministic golden test suite and CI.
