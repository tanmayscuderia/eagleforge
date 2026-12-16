# 🦅 EagleForge

**Software that adapts to you.** A real-time, context-aware, executable AI
workspace: open-weight Fireworks models decide, deterministic tools execute
locally in your browser, independent validators verify — and every workspace
is built on demand around your files and intent.

Built for the Fireworks Ultra-fast Buildathon on the pre-existing Eagle
ecosystem (Eagle engine, Mortar, EagleKit/OpenJellyKit, Perspective) — see
[PRIOR_WORK.md](PRIOR_WORK.md).

## How it works

```mermaid
flowchart LR
    A[Intent · files · voice · screen] --> B[Context Fabric]
    B -- bounded context --> C[Fireworks open-weight model]
    C -- typed plan --> D[Eagle DAG]
    D -- capabilityId --> E[Capability Registry]
    E --> F[local tools · Eagle engine · Mortar · JellyKit]
    F --> G[Validators]
    G -- pass --> H[Workspace Renderer]
    G -- fail --> I[Bounded repair]
    I --> D
    H --> J[Execution receipt · export]
```

**Workflow A, live today:** drop a pricing CSV → parsed and profiled locally →
a Fireworks open-weight model composes a typed plan (honest deterministic
fallback when model access is off) → the DAG executes in your browser → an
interactive pricing studio renders → sliders recompute instantly with no model
call → the margin rule-check verifies → export the verified scenario.

## Docs

[Architecture](docs/ARCHITECTURE.md) · [Context Fabric](docs/CONTEXT-FABRIC.md) ·
[Capability Registry](docs/CAPABILITY-REGISTRY.md) · [DAG Execution](docs/DAG-EXECUTION.md) ·
[Model Routing](docs/MODEL-ROUTING.md) · [Workspace Renderer](docs/WORKSPACE-RENDERER.md) ·
[Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Evals](docs/EVALS.md) ·
[Roadmap](docs/ROADMAP.md) · [Prior work](PRIOR_WORK.md)

## Run

```bash
pnpm install
pnpm --filter @eagle/api dev              # :8787 — deterministic mode w/o key
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev              # :5173
```

## License

MIT — see [LICENSE](LICENSE). Built on prior Eagle ecosystem work; full
disclosure in [PRIOR_WORK.md](PRIOR_WORK.md).
