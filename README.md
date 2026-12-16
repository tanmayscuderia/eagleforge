# 🦅 Eagle Live

**Software that adapts to you.** A real-time, context-aware, executable AI
workspace: open-weight models decide, deterministic tools execute locally,
independent validators verify. Built for the Fireworks Ultra-fast Buildathon on
the pre-existing Eagle ecosystem (see [PRIOR_WORK.md](PRIOR_WORK.md)).

> You have data, documents and a live conversation. Normally turning that into
> useful software requires somebody to build an app. Eagle Live constructs the
> working environment on demand — and verifies it.

## The vertical slice (working today)

**Workflow A — Commercial workspace:** drop `fixtures/pricing.csv` → the
workbook is parsed and profiled locally → Fireworks open-weight model (GLM
Flash / DeepSeek) composes a typed plan (deterministic fallback when model
access is off — honestly labeled) → the DAG executes in your browser →
an interactive pricing studio renders → sliders recompute locally (no model
call) → constraint rule-check → export the verified scenario.

## Architecture

- **contracts** — shared typed backbone (capability manifests, DAG, workspace spec)
- **capability-registry** — lazy manifests, artifact-compatibility retrieval
- **context-fabric** — structured world state + bounded context compiler
- **intelligence-router** — lanes (fast/verification), GLM-first policies, BYOK headers
- **dag-adapter** — topological execution, cycle detection, content-addressed cache, bounded retries, parameter invalidation
- **apps/web** — the Eagle Live workspace (React, dark, local-first)
- **apps/api** — server-side inference proxy (keys never in the bundle)

## Run it

```bash
pnpm install
pnpm --filter @eagle/api dev            # terminal 1 — :8787
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev   # with model access
pnpm dev                                # terminal 2 — :5173
```

Without a Fireworks key the app still runs: parsing, planning-fallback,
execution, workspace and export are all real and local — the UI labels it
"deterministic mode".

## License

MIT — see [LICENSE](LICENSE). Built on prior Eagle ecosystem work; see
[PRIOR_WORK.md](PRIOR_WORK.md).
