# <img src="apps/web/public/favicon.svg" alt="EagleForge mark" width="32" height="32"> EagleForge

<!-- quality:start -->
## EagleForge Quality Status

| | |
|---|---|
| Automated tests | **209 unit · 87 browser** (fail: 0) |
| Tested commit | 9befcf2 · deployed 9befcf2 ✅ |
| Gates executed | local (equivalent CI commands) |
| Qualifications | deterministic **verified** · model-enabled **partial** · deployment identity **verified** → submission **ready-with-limitations** |
| Capability coverage | see [coverage matrix](quality/coverage-matrix.json) |
| Open P0 failures | **0** |
| File ingestion | ✅ verified |
| Execution consistency | ✅ verified |
| Memory & persistence | ✅ verified |
| Model evaluations | ✅ 1/6 grounded (real validator + executor) |
| Generated | 2026-12-21T04:36:16.348Z |

Full evidence: [quality/latest.json](quality/latest.json) · [SUMMARY](quality/latest/SUMMARY.md)
<!-- quality:end -->

[![EagleForge — drop a file, get a verified studio](apps/web/public/shots/hero.gif)](https://srv1300765.hstgr.cloud/eagleforge/)

**Software that forms like a liquid — and proves it.** Drop anything (28
formats): a deterministic studio lands in ~150–260 ms, then the model — if
you connected one — reasons about your data and recomposes the workspace
live. An agent copilot panel streams its thinking, remembers what happened,
and takes your chat. 26 executable tools + an 845-tool catalog it designs
with; every number kernel-verified with receipts. Works fully offline.

- **Liquid two-stage build** — instant deterministic base, background model
  recompose, supersede-guarded ([architecture](docs/LIQUID-ARCHITECTURE.md))
- **Feasibility-gated planning** — the packet carries a deterministic
  availability matrix (local · needs-key · gateway · ui-only); the model
  plans only what runs in THIS deployment and defers the rest, unlock named
  ([tool calling](docs/TOOL-CALLING.md))
- **How the LLM gets tools + context** — the packet, the compose contract,
  where it connects ([tool calling](docs/TOOL-CALLING.md))
- **Agent copilot panel** — reasoning stream, memory with persisted chat +
  workspace identity (+ New chat recalls a workspace's verified facts; another
  workspace recalls nothing), owner-bound turns a late reply can never leak
  out of, area-aware chat, live jobs ([agent memory](docs/AGENT-MEMORY.md))
- **60 business recipes** — declarative launches over the five studios (12
  families), readiness derived from your data + the live registry, a sample
  only ever by explicit choice ([recipes](docs/BUSINESS-RECIPES.md))
- **Perspective pivot** — the Eagle module's verified standalone, beside the
  analysis, for every spreadsheet
- **EagleKit catalog** — 845 in-browser tools the reasoner designs with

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

**Live:** drop almost anything — pricing CSV, unfamiliar spreadsheet, JSON,
YAML, Parquet, PDF, DOCX, PPTX, EPUB, ZIP, audio, video, a scanned document —
and a workspace composes around it: parsed and profiled **locally** (scanned
PDFs get local OCR), a Fireworks open-weight model composes a validated plan
+ workspace (honest deterministic fallback without a key), the DAG executes in
your browser, and the studio renders with **trust rings**, hero metrics and
delta chips. Sliders recompute instantly with no model call; the rule-check
verifies; export the verified scenario. A different dataset → a different
app, same runtime.

The **Model Access hub** (header chip) is the BYOK control room: four provider
slots — Fireworks platform, Nexus account, Z.ai **Coding Plan**, Z.ai **API
Plan** — each with a live model catalog fetched through the hardened proxy,
pin-one-model or deterministic-lane routing, and keys that are held in this
browser (session memory, or AES-GCM device-key encryption when remembered) and
sent only to the hardened proxy for the provider calls you start — the proxy
never persists them.
Chat-only plans (Z.ai Coding Plan) have no catalog endpoint — the proxy
verifies the key with a 1-token test call and serves the known GLM set.
The header pill shows the honest state at a glance: `✦ AI · off / auto ·
slot / pinned model / deterministic fallback`.

## Status

- 16 manifest capabilities + the 845-tool EagleKit JIT vocabulary (headless executes; ui-only fails honestly)
- 30 workspace components · **Premium Workspace Studio** design system — the
  Final Pack look ([DESIGN.md](apps/web/DESIGN.md)): flat hairline panels,
  Carbon & Copper / Studio Ivory (+4 selectable palettes), serif numerals,
  joined-cell studio grids · responsive shell — the copilot is a chat with
  diagnostics behind a trace toggle, 0px horizontal overflow at 390/768
  ([UI contract](docs/UI-CONTRACT.md))
- 217 unit tests (206 web · 8 api · 3 mcp) + 91 browser E2E (85 + 6 llm-tier, local preview or live) · nightly live audit vs the deploy · sessions persist locally. **Note:** hosted GitHub Actions is quota-blocked for this account — every gate below was executed locally with the exact CI commands (see the ledger's `evidenceSource`; no hosted CI run is claimed).
- Quality Ledger: [quality/latest.json](quality/latest.json) — tested commit = deployed commit
- See the [v2 tracker](docs/ROADMAP.md) for what ships next

## Docs

[Product brief](apps/web/PRODUCT.md) · [Design system](apps/web/DESIGN.md) ·
[UI contract](docs/UI-CONTRACT.md) ·
[Architecture](docs/ARCHITECTURE.md) · [Capability Registry](docs/CAPABILITY-REGISTRY.md) ·
[Context Fabric](docs/CONTEXT-FABRIC.md) · [DAG Execution](docs/DAG-EXECUTION.md) ·
[Model Routing](docs/MODEL-ROUTING.md) · [Workspace Renderer](docs/WORKSPACE-RENDERER.md) ·
[Supported Formats](docs/SUPPORTED-FORMATS.md) · [Use Cases](docs/USE-CASES.md) · [Dynamic UI](docs/UI-DYNAMIC-DESIGN.md) ·
[Integrations](docs/INTEGRATIONS.md) · [Security](docs/SECURITY.md) ·
[Deployment](docs/DEPLOYMENT.md) · [Quality Ledger](docs/QUALITY-LEDGER.md) ·
[Quality Gates](docs/QUALITY-GATES.md) · [Test Matrix](docs/TEST-MATRIX.md) ·
[Evaluation Methodology](docs/EVALUATION-METHODOLOGY.md) · [Evals](docs/EVALS.md) ·
[Benchmarks](docs/BENCHMARKS.md) · [Buildathon](docs/BUILDATHON.md) ·
[Agent interface](docs/AGENT-INTERFACE.md) · [Agent memory](docs/AGENT-MEMORY.md) · [Business recipes](docs/BUSINESS-RECIPES.md) · [Tool calling](docs/TOOL-CALLING.md) · [Workstation plan](docs/WORKSTATION-PLAN.md) · [Roadmap](docs/ROADMAP.md) · [Prior work](PRIOR_WORK.md)

## Run

```bash
pnpm install
pnpm --filter @eagle/api dev              # :8787 — deterministic mode w/o key
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev              # :5173
pnpm --filter @eagle/web test             # 206 unit tests (parsers, kernel, goldens, action-space invariants, composition validation, layout, templates, recipes, approval, scope, identity)
pnpm test:e2e                             # 91 browser tests (85 + 6 llm-tier; E2E_LOCAL=1 + E2E_BASE_URL=http://127.0.0.1:4173/eagleforge/ → preview; default → live deploy)
pnpm eval:models                            # grounded model eval (real router → validator → executor); BLOCKED honestly without provider access
pnpm quality:stamp quality/raw/*.json       # bind evidence to the tree key before quality:report
pnpm test:visual                          # visual goldens vs design-baseline (local; --update re-baselines)
pnpm quality:report                       # assemble the quality ledger
```

## License

MIT — see [LICENSE](LICENSE). Third-party engine licenses are documented in
each adapter and in [PRIOR_WORK.md](PRIOR_WORK.md).
