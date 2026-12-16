# 🔨 EagleForge

<!-- quality:start -->
## EagleForge Quality Status

| | |
|---|---|
| Automated tests | **79 unit · 20 browser** (fail: 0) |
| Tested commit | 9ef0f17 · deployed 9ef0f17 ✅ |
| Capability coverage | see [coverage matrix](quality/coverage-matrix.json) |
| Open P0 failures | **0** |
| File ingestion | ✅ verified |
| Execution consistency | ✅ verified |
| Memory & persistence | ✅ verified |
| Model evaluations | ⛔ blocked (no key) |
| Generated | 2026-12-16T11:10:29.862Z |

Full evidence: [quality/latest.json](quality/latest.json) · [SUMMARY](quality/latest/SUMMARY.md)
<!-- quality:end -->

**Software that adapts to you — and proves it.** A real-time, context-aware,
executable AI workspace: open-weight Fireworks models compose typed plans,
deterministic tools execute locally in your browser, independent validators
verify every number — and sessions persist on your device.

Built on the pre-existing Eagle ecosystem (Eagle engine, Mortar, EagleKit,
Perspective) — see [PRIOR_WORK.md](PRIOR_WORK.md).

## How it works

```mermaid
flowchart LR
    A[Intent · files · voice · screen] --> B[Context Fabric]
    B -- bounded context --> C[Fireworks open-weight model]
    C -- validated composition --> D[Eagle DAG]
    D -- capabilityId --> E[Capability Registry]
    E --> F[DuckDB-WASM · JellyKit · Eagle engine]
    F --> G[Validators]
    G -- atomic snapshot --> H[Workspace Renderer]
    H --> I[Receipt · verified export]
```

**Live:** drop a pricing CSV → parsed and profiled locally → a Fireworks
open-weight model composes a validated plan + workspace (honest deterministic
fallback without a key) → the DAG executes in your browser → the Enterprise
Pricing Studio renders → sliders recompute instantly with no model call → the
margin rule-check verifies → export the verified scenario. Any other tabular
CSV builds a generic Analytics Studio through real DuckDB SQL. Audio and video
files build local media studios.

## Status

- 11 registered capabilities (local + Eagle-engine remote)
- 18 workspace components · Liquid Glass design system
- 7 deterministic golden tests · CI green · sessions persist locally
- See the [v2 tracker](docs/ROADMAP.md) for what ships next

## Docs

[Architecture](docs/ARCHITECTURE.md) · [Capability Registry](docs/CAPABILITY-REGISTRY.md) ·
[Context Fabric](docs/CONTEXT-FABRIC.md) · [DAG Execution](docs/DAG-EXECUTION.md) ·
[Model Routing](docs/MODEL-ROUTING.md) · [Workspace Renderer](docs/WORKSPACE-RENDERER.md) ·
[Integrations](docs/INTEGRATIONS.md) · [Security](docs/SECURITY.md) ·
[Deployment](docs/DEPLOYMENT.md) · [Evals](docs/EVALS.md) · [Benchmarks](docs/BENCHMARKS.md) ·
[Buildathon](docs/BUILDATHON.md) · [Roadmap](docs/ROADMAP.md) · [Prior work](PRIOR_WORK.md)

## Run

```bash
pnpm install
pnpm --filter @eagle/api dev              # :8787 — deterministic mode w/o key
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev              # :5173
pnpm --filter @eagle/web test             # 7 deterministic goldens
```

## License

MIT — see [LICENSE](LICENSE). Third-party engine licenses are documented in
each adapter and in [PRIOR_WORK.md](PRIOR_WORK.md).
