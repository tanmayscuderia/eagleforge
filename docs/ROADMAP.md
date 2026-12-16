# Roadmap — sprint status

## ✅ Shipped (v0.1 vertical slice)
- Typed contracts: capability manifests, DAG nodes/plans, receipts, eagle.workspace.v1
- Capability registry: 5 local capabilities + 3 Eagle-engine remote caps (honest E_UNAVAILABLE), retrieval
- Context fabric: WorldState + bounded context compiler (untrusted-data doctrine)
- Intelligence router: fast/verification lanes, GLM-first + DeepSeek orchestration, BYOK headers
- DAG adapter: topo/cycle/cache/retry/cancel/parameter-invalidation + receipts
- Workspace renderer: 6 live components (metric, slider, barchart, table, rulecheck, export), binding model
- EagleForge UI: Home (ingest + objective), Canvas, Lens (stub + privacy stance), Control (live trace), Vault, Lab (honest)
- apps/api: server-side inference proxy, BYOK passthrough, deterministic-mode fallback
- Workflow A: pricing fixture → parse → plan/fallback → execute → studio → local recompute → rule-check → export

## 🔨 In flight (next sprint)
1. Fireworks key wiring → real model-composed plans (GLM 5.4/5.3-flash + DeepSeek V4.1)
2. DuckDB-WASM worker (Arrow interchange) replacing v1 aggregator for real SQL
3. Workflow B: images + SKU catalogue (JellyKit capabilities end-to-end)
4. Workflow C: document comparison via Mortar MCP (gateway credentials)
5. ✅ Lens v1 SHIPPED — Web Speech API voice + getDisplayMedia screen sampling (1fps change-detection), visible capture indicators, stop controls, observations feed world state
6. Eagle Lab: benchmark harness + first measured runs
7. VPS deploy: static web + api service on the hardened box, launcher entry

## 🎯 Cut for the sprint (P1/P2, deliberate)
- Tauri desktop packaging · device pairing · ScreenCaptureKit native capture
- Eagle Composer fine-tuning (trace exporter only) · simulation studio
- Full incremental-recompute graph (binding-level invalidation ships instead)
- OpenCode harness embedding
