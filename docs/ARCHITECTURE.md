# Architecture

See the repo README for the vertical slice. Full architecture mirrors the
master spec: Context Fabric → Context Compiler → Fireworks (open-weight) →
typed plan → Capability Registry → DAG Executor (local-first) → Validators →
Workspace Renderer → Receipts. Eagle engine capabilities execute remotely via
the gateway; deterministic data/tool capabilities run in-browser.

In flight: DuckDB-WASM worker, Perspective viewer, Mortar MCP adapter, Lens
(Web Speech + getDisplayMedia), Eagle Lab benchmarks, BYOK settings.
