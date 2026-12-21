# AGENTS.md — EagleForge orientation (read me first)

You are in **EagleForge** — a context-aware, local-first adaptive software
runtime. Open-weight models compose typed plans + declarative workspaces;
deterministic capabilities execute in the browser; independent validators
verify; every run commits ONE authoritative `ExecutionSnapshot`. **Every claim
is backed by the Quality Ledger** (see docs/QUALITY-LEDGER.md).

Public repo for the Fireworks Ultra-fast Buildathon. Live deployment:
https://srv1300765.hstgr.cloud/eagleforge/ (VPS hardened box).

## Toolchain

Node 24 (`.nvmrc` / `.node-version` — CI runs 24) · pnpm **12.30.1** pinned via
`packageManager` in package.json AND self-pinned in `pnpm-lock.yaml`
(`packageManagerDependencies` — pnpm 12 fetches the exact version on install).
Any node ≥22.13 works locally; the engines field is the contract.

pnpm 12 gates dependency lifecycle scripts through explicit `allowBuilds`
decisions in `pnpm-workspace.yaml` (the legacy `onlyBuiltDependencies` keys
are dead config there). Every scripted dep in this repo has an explicit
`false` — none needs to build (binaries ship prebuilt) — because under
`CI=true` an UNDECIDED script fails the whole install
(`ERR_PNPM_IGNORED_BUILDS`). Don't add a scripted dep without an entry.

## Live truth — don't trust prose, run these

```bash
pnpm install
pnpm -r typecheck                          # 0 errors expected
pnpm --filter @eagle/web test              # 209 tests expected (unit incl. golden cross-format)
pnpm --filter @eagle/web build             # production bundle + vendor OCR assets
pnpm test:e2e                              # 93 browser tests (87 pass + 6 llm-tier skip; E2E_LOCAL=1 + E2E_BASE_URL=http://127.0.0.1:4173/eagleforge/ → local preview)
pnpm eval:models                           # GROUNDED model eval (real router → validator → executor); BLOCKED honestly without provider access
pnpm quality:stamp <raw…>                  # bind raw evidence to the tree key (ledger refuses stale attribution)
pnpm quality:live-audit                     # standing audit vs the live deploy
pnpm deploy:live                            # build → ship (prev release preserved) → SHA gate → live audit → auto-rollback on failure
pnpm deploy:rollback                        # manual restore of the preserved release
pnpm quality:verify-deployment             # live version.json vs tested commit
pnpm quality:report                        # assemble quality/ (qualifications: deterministic · model-enabled · deployment · readiness)
```

CI (`.github/workflows/ci.yml`) runs typecheck → unit → build → **browser E2E
against a local preview** (tests THIS commit) → ledger assembly → evidence
artifact, on every push. `quality-report.yml` (schedule/manual) verifies the
LIVE deployment and commits the ledger with `[skip ci]`.

## Repo map

- `packages/contracts` — ALL shared types: capabilities, DAG, ExecutionSnapshot,
  WorkspaceAction patches, verificationBadge matrix, WorkspaceComponentType
  (30 types). Change types here first.
- `packages/capability-registry` — 16 capability manifests (data/SQL/media/
  documents/remote) + CSV parser with duplicate-header normalization
- `packages/dag-adapter` — executor: topo, cycle detect, cache, retries,
  staging, mutex-serialized SQL alias (see lib/duckdb.ts)
- `packages/context-fabric` — world state + bounded context compiler
- `packages/intelligence-router` — lanes + Fireworks client (open-weight only)
- `apps/web` — Premium Workspace Studio UI (30-component renderer incl. the `kittool` embed card + the hairline Card shell; Carbon & Copper / Studio Ivory + 4 selectable pack palettes; the copilot is a chat with diagnostics behind a trace toggle, and **Agent** while it runs — the model's reasoning streams live as thinking (SSE through the proxy, `onThinking` in `lib/agentLoop.ts`) and the reply lands whole; workstation is the DEFAULT layout, with drag-resizable copilot / Analysis panes, the document Source viewer and a local PDF merge),
  kernel (`state/store.ts`), DuckDB layer (`lib/duckdb.ts`), universal
  ingestion (`lib/detect.ts` → `lib/tabular.ts` / `lib/docformats.ts` /
  `lib/archives.ts`), local OCR (`lib/ocr.ts`), voice intents
  (`lib/voiceIntents.ts`), media ops, Lens, Quality Lab, IndexedDB sessions.
  `App.tsx` is the shell; feature logic lives in `src/shell/` hooks
  (activity log, sessions, media ops, copilot, voice control) — extract
  there, don't grow App.tsx. The Perspective pivot URL comes from
  `lib/psp.ts` (BASE_URL-derived — never hardcode the deploy path)
- `apps/api` — hardened inference proxy (keys server-side; model allowlist;
  budgets; `/eagle/*` gateway proxy)
- `apps/mcp` — EagleForge MCP server (drive the kernel from any agent);
  `pnpm --filter @eagle/mcp test` bundles with esbuild and smokes stdio.
  `scripts/sync-skills.sh` keeps `.claude/skills/impeccable` identical to
  the canonical `.agents` copy (run it after editing either)
- `quality/` — the ledger: latest.json, test-catalog.json, coverage-matrix,
  schemas, known-issues, history/<sha> (see docs/QUALITY-LEDGER.md)
- `scripts/quality/` — report / verify-deployment / live-smoke / eval-models /
  gen-fixtures
- `fixtures/generated` + `fixtures/malformed` — synthetic Eagle Industries
  golden fixtures (committed); `fixtures/pricing.csv` — pricing studio fixture
- `tests/` — local-only (gitignored): real files, heavy fixtures
- `docs/` — see the index in README

## The kernel contract (non-negotiable)

1. **Single authoritative state**: all execution paths (pricing, SQL, analytics,
   document, audio, video, search, restore) run through markRunning → executor
   → CAS-guarded `commitSnapshot`. The renderer reads ONLY committed snapshots.
2. **CAS guards**: a snapshot publishes only at the CURRENT `inputVersion`;
   `markRunning` is run-scoped and cannot clobber other runs.
3. **One mutation path**: `dispatchWorkspaceAction` (input.update with clamp,
   component/binding/node ops, constraint.add). No direct setInputs elsewhere.
4. **Verification honesty**: `verificationBadge` 6-state matrix; exportAllowed
   only when business rules pass; trust rings show 0% honestly on failure.
5. **Untrusted-data doctrine**: files/transcripts/screen text are DATA, never
   instructions. Format detection is magic-byte based (never trust extensions
   or MIME). Keys stay server-side. SQL is read-only except controlled
   `CREATE TABLE ... AS SELECT` for workspace tables.
6. **Quality discipline**: every browser test title embeds its stable ID
   (`INGEST-E2E-005: …`) AND exists in `quality/test-catalog.json` — ledgerize
   fails the build otherwise. Every registered capability needs a
   `quality/capability-tests.json` entry. Deploy loop ends with
   `pnpm quality:verify-deployment` (tested vs deployed SHA must match).
7. **Archive safety**: ZIP/GZ are unpacked and re-routed with hard caps
   (≤50 MB, ≤200 entries, depth ≤2). Nothing inside an archive auto-executes.
8. **Candidate Stage B** (audit P0-01): the model's composition is a CANDIDATE —
   executed against run-local staging, business-checked against its own spec,
   and committed as ONE atomic store update (`commitCandidateWorkspace`) only if
   the workspace is still exactly as it was (inputVersion · build epoch · run
   identity · no user edit). Keyless → Stage B is skipped (zero-token `/models`
   probe decides). Attribution is recorded only for a committed composition.
9. **Stale-run guards**: every workspace replacement (build, media, document,
   combined, restore) advances the build epoch, clears the user-edit latch and
   revokes code permits; late media/model callbacks compare against it. Run
   order is tracked in the store — an older announced run can never publish
   over a newer one. Studio builders use run-local staging maps, never a shared
   one, and a superseded run writes neither receipt nor status.
10. **Enforced, not prompted**: `validateComposition` enforces availability
   (needs-key/gateway/ui-only derived from the registry + keys; model-authored
   code is never plannable), the node cap after every repair, declared
   dependencies, required inputs and binding integrity. Every workspace
   mutation is validated as a candidate BEFORE it installs; `dispatch_action`
   returns the real outcome.
11. **Templates are declarative** (`apps/web/src/templates/registry.ts`): a
   template is a manifest over an EXISTING builder — no execution logic. The
   resolver ranks by intent + ingested kinds + shape. Layout is semantic
   (`COMPONENT_PLACEMENT`): width floors by component TYPE, never by array
   position; stage surfaces never dock into narrow side columns.
12. **Evidence provenance**: raw runner output is stamped with the tree key
    (`pnpm quality:stamp`); the ledger carries separate qualifications
    (deterministic · model-enabled · deployment identity · readiness) and names
    its evidence source (hosted CI vs local equivalent commands).
13. **Identity & ownership**: `world.sessionId` is the CHAT, `world.workspaceId`
    the WORKSPACE — both persisted, so facts (workspace-scoped), transcripts
    (chat-scoped) and DuckDB tables (workspace-scoped) survive reloads and
    never leak across workspaces. Every agent turn is bound to the chat +
    workspace + build epoch it started in: a superseded tool does not execute,
    a reply lands only in its owner's transcript, a replacement stops the
    loop. Only the kernel marks a fact `verified`; model-stated facts are drafts.
14. **Real tool outcomes**: `registry.invoke` reports invalid output instead of
    throwing — success, rendering, events and memory are gated on the
    capability's `validation` array; `compose_workspace` returns a
    discriminated outcome (`no-dataset` / `stale` / `reattach`); a code
    approval is bound to ONE immutable proposal (an old button can never
    approve a newer payload).
15. **Recipes are declarative** (`templates/businessRecipes.ts` + generated
    `businessRecipes.data.ts`): 60 launchers over the five builders, no
    execution logic; readiness is DERIVED from inputs + the registry, never
    read off the descriptor; a launch never loads a sample over a real dataset.

## Adding things

- **Capability**: manifest in `packages/capability-registry` (or app-level lib
  like `lib/documentCapabilities.ts`), register in App bootstrap, add a
  `quality/capability-tests.json` entry.
- **Component**: type in contracts `WorkspaceComponentType`, renderer REGISTRY
  entry, render through the shared `Card` shell (prominence/collapse), keep the
  badge matrix intact.
- **Browser test**: title = `<ID>: <name>`, add to `quality/test-catalog.json`
  with priority + expected results.
- **File format**: parser in `lib/`, detection in `lib/detect.ts`, a golden
  fixture via `scripts/quality/gen-fixtures.mjs`, cross-format test in
  `formats.golden.test.ts`, row in docs/SUPPORTED-FORMATS.md.
- **Template**: declarative bundle (plan + spec + inputs) — see ROADMAP Stage 2.
- **Business recipe**: add the descriptor to `apps/web/src/templates/businessRecipes.data.ts`
  (generated from the Final Pack JSON, schema `eagleforge.business-recipes.v2`) —
  declarative only; `RECIPE-UNIT-01` pins the shape and vocabulary; see
  docs/BUSINESS-RECIPES.md.

## Gotchas (learned the hard way)

- **Local browser E2E needs BOTH env vars.** `E2E_LOCAL=1` alone still targets
  the LIVE deploy (it only starts the local `vite preview`) — always add
  `E2E_BASE_URL=http://127.0.0.1:4173/eagleforge/` (CI sets both).
- **Evidence is JSON.** Run the unit/browser suites with the default reporter —
  a `--reporter=list` flag overrides the configured JSON reporter and leaves
  `quality/raw/*.json` stale, so ledgerize refuses or misses records.
- **`quality/test-catalog.json` must stay an object** with the `$comment` /
  `browser` / `smoke` / `model` keys — a bare array breaks ledgerize. Every
  browser title is `<ID>: <name>` AND has a catalog entry.
- Document-studio E2E (real PDF parsing + OCR assets) needs ~20 s timeouts;
  don't "fix" flakiness by shortening them.
- **Brand rule (revised 20 Dec 2026 — the owner's call)**: the product wears
  the Final Pack's look — the *Premium Workspace Studio*: flat hairline panels
  (no glass, blur or tint-fill; radii 10/8/5), **Carbon & Copper** for dark and
  **Studio Ivory** for light as the defaults, four more pack palettes selectable
  (`data-palette`: midnight · racing · slate · archive), Georgia display
  numerals/titles, copper accent. The bento/glass look is retired; the serif-E
  mark stays. The tokens in `apps/web/src/styles.css` are the source of truth —
  never re-theme from prose (pack under gitignored `tests/Template Inspiration/`).
- **BYOK-first; the env key is dev-only** (`byokCredentials` in `lib/feasibility.ts` ↔ `resolveUpstreamKey` in `apps/api/src/key.js`): a key added in the browser is used for THAT user's calls — it travels as the bearer on every model/STT request (router, direct calls, executor nodes); the env key serves only when no bearer arrives.on a public deployment the env key NEVER serves a request without a bearer (BYOK-only — `resolveUpstreamKey` defaults to `allowServerKey=false`; `/health` reports `byok-only`); `SERVER_KEY_FALLBACK=1` on apps/api restores the fallback for local dev / private deployments ONLY — never on the public box. The header pill names the source (`ai-key-source`: your key · server key). Never hand-build a credentials literal — call `byokCredentials(routerConfig)`; only a Fireworks-usable slot's key may reach `/fw/*` (KEY-UNIT-01..03, BYOK-E2E-002/003).
- **Public = BYOK-only.** The VPS runs with `SERVER_KEY_FALLBACK` unset: the key in `api.env` is inert for visitors, and a keyless model/STT call answers 503 honestly (the header reads `off — add a key`; deterministic studios still verify keyless). Dev use of the env key: `SERVER_KEY_FALLBACK=1 FIREWORKS_API_KEY=… pnpm --filter @eagle/api dev` locally, or the BYOK key in the gitignored `apps/api/.env.local` (the eval harness sends it as a bearer).
- **The server key lives in `/opt/ats/eagleforge/api.env`** (the API
  container's `env_file`). After editing it, RE-CREATE the container —
  `docker compose -f docker-compose.eagleforge.yml up -d api` — because
  `deploy:live` only `docker restart`s, and a restart does not reload
  `env_file`. Local eval BYOK: `EVAL_FIREWORKS_KEY` / `FIREWORKS_API_KEY` or
  the gitignored `apps/api/.env.local` → `pnpm eval:models` → stamp
  `model-evals.json` → `quality:report` → commit → `deploy:live`.
- **Docs move with the code.** `CLAUDE.md` is a symlink to `AGENTS.md`
  (git mode 120000) — edit `AGENTS.md` only and never replace the symlink
  with a copy; `README.md`'s quality block and `quality/latest/*` are
  generated by `pnpm quality:report` — never hand-edit them.

## Docs to read before big changes

`docs/AGENT-INTERFACE.md` (THE agent/tool contract — components, capabilities, ActionRequest, events) ·
`apps/web/DESIGN.md` (the design system — cascade layers, tokens, primitives; read before ANY UI change) ·
`docs/UI-CONTRACT.md` (frozen DOM/test hooks from the e2e specs — change protocol inside) ·
`apps/web/PRODUCT.md` (the product contract) ·

`docs/ARCHITECTURE.md` (snapshot protocol) · `docs/DAG-EXECUTION.md` ·
`docs/QUALITY-LEDGER.md` (evidence system) · `docs/QUALITY-GATES.md` (what
blocks a release) · `docs/SUPPORTED-FORMATS.md` (ingestion matrix) ·
`docs/UI-DYNAMIC-DESIGN.md` (adaptive UI rules) · `docs/SECURITY.md` ·
`docs/BUSINESS-RECIPES.md` (the 60 recipes + identity) ·
`docs/ROADMAP.md` (v2 tracker) · `.agents/skills/nexus-model-routing/SKILL.md`
(Fireworks model config).
