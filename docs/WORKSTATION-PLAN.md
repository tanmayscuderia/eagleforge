# DARK EAGLE — EagleForge Workstation: Master Plan

**Cutoff: Dec 21, 10:29 IST.** Extend, never replace: the kernel, snapshot
architecture, validated composition contracts and the local WASM pipeline
stay exactly as they are.

## The product

An adaptive, multimodal **workstation** that assembles software around the
user's current objective. Not a dashboard, not a chatbot — a runtime that
decides what to show, which capabilities to activate, what the model needs
to know, what executes locally vs remotely, what is remembered, what needs
verification, and what requires authorization.

**The LLM provides intelligence. The Eagle kernel keeps authority,
execution and state.**

## Three presentation modes — one workspace spec

| Mode | Interface |
|---|---|
| Liquid | dynamic bento (default — shipped) |
| Workstation | dense dockable-style panels, pro surface |
| Focus | one primary component + collapsed copilot |

All three render the same workspace specification. State survives mode
switches (acceptance UI-01/02).

**Copilot placement (Dec 19 — shipped):** liquid docks the copilot rail at
≥1280px (slide-over with backdrop + FAB below); workstation — the dense pro
surface — docks it earlier, at ≥1024px (UI-01 asserts the rail at 1100px);
focus hides it. The panel scrolls independently on small screens. Header and
composer collapse responsively; dev chips (`Connected · …`, build id) are
removed from chrome.

## Implementation lanes — where Rust, where not

Rule: **proven existing WASM beats new Rust; Rust only for net-new
performance kernels.**

| Need | Lane | Why |
|---|---|---|
| SQL / joins / aggregations | DuckDB-WASM (shipped) | unbeatable, wired |
| Columnar transfer between workers | Apache Arrow | zero-copy standard |
| Pivots / linked views | Perspective 5.9 (Eagle module — shipped) | verified standalone |
| OCR | tesseract.js (shipped) | proven |
| Audio decode / DSP / spectrogram | WebAudio + AudioWorklet + FFT in a Worker | sufficient at our scale |
| Heavy media transforms | ffmpeg.wasm (prebuilt); Rust→WASM only if a codec gap appears | never write codecs |
| Speech-to-text adapter | Whisper WASM (prebuilt) or gateway | real timestamps |
| Binary sniffing at scale | existing parsers; Rust→WASM candidate only if profiling demands | measure first |
| Optimization / constraints | OR-Tools + z3 via the Eagle gateway (existing modules) | ecosystem unbeatable |
| UI / kernel / events / orchestration | TypeScript (existing) | the fast path |
| Remote & long jobs | BullMQ + Redis (Eagle infra, `eagleforge.*` namespace) | durable + idempotent |

**Every service runs**, with verified paths: web (live ✓), api proxy (live
✓), Redis + BullMQ workers (docker-compose on the VPS, localhost-only),
Eagle gateway (token-gated), Fireworks inference (BYOK + server env).

## Phase order to the cutoff

- **Phase 0 — Dec 17 ✅** audit/repair: ledger fixed, 96 unit · 34 browser ·
  llm green, privacy statements accurate, BYOK hub verified, Fireworks
  inference via BYOK hub (+ Fireworks-only profile for evals).
- **Phase 1 — Dec 17-18** layout modes (Liquid/Workstation/Focus) over one
  spec; component registry contract (schema + lazy renderer + bindings +
  events + a11y); state preserved across modes (UI-01/02).
- **Phase 2 — Dec 18** EagleEvent bus (typed, envelope with correlationId,
  inputVersion, revision, origin), ActionRequest through the ONE
  dispatcher, cross-component selection, DAG invalidation, stale-response
  supersede (epoch guard formalized) (UI-03/04, DAG-03).
- **Phase 3 — Dec 18-19** capability manifests from EagleKit meta
  (accepts/produces/target/availability/limits/permissions/preferred
  components), build-time allowlisted lazy imports (never model URLs),
  Mortar + Perspective gateway adapters, local multi-dataset joins,
  artifact generation/export (DATA-01, DOC-02).
- **Phase 4 — Dec 19** packet += selection/artifacts/memory/permissions;
  retrieved schemas instead of full catalog; bounded
  propose→validate→execute→observe→repair (8 turns / 20 nodes / 2 repairs);
  typed incremental patches; served-model telemetry; Fireworks-only eval
  profile; fallback never shown as model success (LLM-01/02, SEC-01).
- **Phase 5 — Dec 19-20** BullMQ `eagleforge.*` queues (7), job state
  machine (queued→running→waiting-approval→validating→done/failed/
  cancelled/superseded), idempotency + durable operation ledger,
  cancellation + checkpoints, memory events M0-M6 with inspect/delete
  (MEMORY-01/02, QUEUE-01/02/03).
- **Phase 6 — Dec 20** audio intelligence studio (waveform/transcript/
  spectrogram/clip/loudness/export), video (frames/subtitles/inspector),
  image (OCR/compare/annotate), consent screen capture with visible
  indicator, voice-to-action (AUDIO-01/02/03, VIDEO-01).
- **Phase 7 — Dec 20-21** full matrix (28 IDs), evals, SHA match
  (RELEASE-01), tagged release, human-narrated demo.

## Flagship demo — Sales Intelligence Workstation

call.wav + pricing.xlsx + policy.pdf → ONE generated workspace: waveform +
transcript + pricing explorer. Select the transcript segment ("18%
discount?") → the policy panel (min 25% margin) → the scenario calculator
→ slider → DuckDB recompute → validators pass → downloadable proposal.

> EagleForge didn't just summarize the conversation. It built the software
> required to act on it.

## Non-negotiables

Model proposes, kernel disposes · no arbitrary JS/HTML/expressions from
the model · build-time allowlisted imports only · deterministic fallback
is never presented as model success · observable properties only (no
personality/truthfulness claims from audio/video) · consent-based capture
with visible indicators · memory is inspectable/deletable/revocable ·
queue dedup ≠ exactly-once (separate operation ledger) · open-weight-only
in the evaluation profile.

## Acceptance matrix

The 28-ID matrix (UI-01…RELEASE-01) lands in quality/test-catalog.json as
each test ships. Final release separates: real mic vs mocked speech, real
provider calls vs fixtures, real workers vs simulated jobs.

## Status — Dec 19 (UI rewrite)

- **UI rewrite Phases 0–3 ✅** (commits 690aacc · bf3832d · 1dc6ee9 · 14b29e5):
  product brief + frozen UI contract + baseline captures (Phase 0);
  cascade-layer design system with `@theme inline` token→utility bridge, UI
  primitives, self-enforcing tests, 114 dead leading-bang utilities converted
  (Phase 1); responsive shell — copilot slide-over per mode, ⋯ header menu,
  dev chrome removed, 0px overflow at 390 (Phase 2); dense bento packing,
  container-fluid numerals, responsive span remap, focus stage (Phase 3).
  Gates per phase: typecheck · 161 unit · build · 75+6 e2e · measured
  screenshots. Then Phase 4 (Perspective power-up) ✅, Phase 5 (Eagle
  Intelligent UI spike → NO-GO) ✅, kit embed hardening ✅, and Phase 6
  (panels, axe, visual goldens, deploy) — see the ✅ entries below. See
  [docs/UI-CONTRACT.md](UI-CONTRACT.md) and
  [apps/web/DESIGN.md](../apps/web/DESIGN.md).
- **Phase 4 ✅ — Perspective power-up** (Dec 19): the spec's row/value/agg
  land as real pivot configs on the 5.9 viewer (property-write → panel-ready
  → `restore`, probed empirically — this build rejects view keys pre-panel);
  recomputes upsert through the capability port; honest row chip + booting
  hint + 120s watchdog; cross-filter clicks publish selection; linked
  selections narrow the pivot (FLOW). Deferred honestly: edit-port
  write-back, panel-materialized `save()` layout persistence. Evidence:
  PIVOT-01 extended + PIVOT-UNIT-001/002.
- **Phase 5 ✅ — Eagle Intelligent UI spike: NO-GO** (Dec 19): OpenUI-style
  model-emitted HTML contradicts the non-negotiables; the typed workspace
  spec stays the model's hands — docs/INTELLIGENT-UI-SPIKE.md.
- **Kit embed hardening ✅** (Dec 19, with eaglekit 19ad610 · 90ffbe6 ·
  4c4265f): driven runs with no input material seed the deterministic sample
  and never post empty outputs envelopes; VisualShell (barcode/QR) gained
  bridge support — values in, painted artwork out as a file; KIT-EMB-02 ·
  KIT-LIB-01 · KIT-OUT-01 now exercise the REAL embed path with the export
  deployed. DuckDB-WASM bundles self-hosted (`dist/vendor/duckdb`) — the
  analytics engine no longer calls the CDN at runtime.

## Status — Dec 17 evening (all phases executed)

- **Phase 0 ✅** — unchanged baseline, ledger green.
- **Phase 1 ✅** — Liquid/Workstation/Focus over one spec (state survives,
  UI-01/02); component-registry contract enforced at the dispatcher
  (`validateComponentSpec` + `COMPONENT_TYPES` gate on every mutation).
- **Phase 2 ✅** — EagleEvent bus (typed envelope, correlation, Events panel,
  7 emitters); ActionRequest through the ONE dispatcher with stale-revision
  rejection (UI-06); cross-component selection (UI-05); `dataset.updated`
  invalidation trail (DAG-02); supersede epoch guard proven end-to-end
  (DAG-03 + superseded operation in the jobs panel, QUEUE-03).
- **Phase 3 ✅** — `eagle.data.join.v1` local multi-dataset joins (DATA-01);
  Mortar gateway adapter (`eagle.mortar.capabilities.v1`, honest
  E_UNAVAILABLE); EagleKit meta→manifest via registry builtins (catalog stays
  retrieval-only); artifact export v2 with committed outputs (DATA-02/DOC-02).
- **Phase 4 ✅** — packet += selection/artifacts/permissions; bounded compose
  loop (≤2 repairs, 8-turn budget, 20-node cap — LLM-01); served-model
  telemetry on the event stream (LLM-02); fallback never fakes success
  (SEC-01).
- **Phase 5 ✅** — full job state machine
  (queued→running→waiting-approval→validating→done/failed/cancelled/
  superseded) with an idempotent operation ledger (QUEUE-01/02) and
  cancellation/supersede (QUEUE-03); memory inspect + revoke (MEMORY-01/02)
  + `memory.retrieved` events. **VPS rollout live** (Dec 17): `bash
  scripts/deploy-worker.sh` ships `apps/worker` + `docker-compose.eagle.yml`
  — 7 `eagleforge.*` BullMQ queues on localhost-only Redis, gateway
  credentials sourced from the api env, 30s self-test proven in the
  operation ledger (`eagleforge:ops:*`).
- **Phase 6 ✅** — spectrogram (local radix-2 FFT, AUDIO-01); transcript via
  hardened `/fw/v1/audio/transcriptions` proxy with labeled E_UNAVAILABLE
  fallback (AUDIO-02); clip editor → local WAV (AUDIO-03); image compare
  with observable-properties-only framing (IMAGE-01); consent screen capture
  with a visible live indicator (SEC-02).
- **Phase 7 ✅** — the 28-ID matrix is fully catalogued
  (UI×6 · DAG×3 · DATA×2 · DOC×2 · LLM×2 · SEC×2 · MEMORY×2 · QUEUE×3 ·
  AUDIO×3 · VIDEO×1 · IMAGE×1 · RELEASE×1); RELEASE-01 = deployed SHA
  identity gate. Tagged release + narrated demo follow the final green run.

## Status — Dec 18 (feasibility ground truth · milestones · copilot oracle)

- **FEAS-01/02 ✅** — `apps/web/src/lib/feasibility.ts`: the deterministic
  availability matrix (local · needs-key · gateway · ui-only) per ingested
  kind, resolved against THIS deployment. `renderFeasibilityBlock()` rides in
  every compose packet (needs-key entries flip to local once the key exists)
  and the system message states the rule: plan ONLY what is executable here —
  everything else lands in `plan.deferred` with the unlock + nearest
  alternative. `fwUsableProvider()` keeps the STT chips honest (a z.ai key
  can never reach the Fireworks STT upstream; Fireworks/Nexus/server can).
- **PLAN-02 ✅** — multi-level plans: `plan.milestones` partitions nodes into
  disjoint checkpoint groups; the executor halts honestly at the first
  failed milestone (later ones skipped, named on the log — never silent),
  per-milestone status lands on the receipt, and a `milestones-<rev>`
  timeline card renders the checkpoint evidence.
- **COOP-05 ✅** — `check_feasibility` copilot tool: zero-cost deterministic
  oracle (verdict now / needs / gateway / ui-only / unknown + nearest local
  alternatives; no tokens, no execution) — the copilot asks before it
  promises. `run_capability` failures return the honest error + the
  verdict's alternatives instead of a bare throw.
- **AUDIO-04 ✅** — STT repaired end-to-end: the transcription proxy
  forwards the user's Fireworks bearer (BYOK), `TranscribeUnavailableError`
  renders a labeled unlock card (never a fake transcript), and the
  Transcribe chips gate on `fwUsableProvider(routerConfig.provider)`.
- **Routing fix** — the drop brief persists until the NEXT drop (routing no
  longer clears it mid-render); this was racing the J2 money-intent and PDF
  extraction assertions.
- **Evidence** — typecheck 0 errors · 109 unit · 73 browser E2E vs local
  preview (67 pass · 6 llm-tier skip: real-key tier).

## Status — Dec 19 (EagleKit v2: the whole vocabulary executes)

- **KIT-EMB ✅** — the bridge is bidirectional: 67 tools run headless through
  host contracts (`calculate`/`convert(text|file)`/`run`), and every one of
  the 845 runs through `jellykit.embed.run.v1`, which mounts the real EagleKit
  tool page same-origin (`scripts/build-jellykit-app.mjs` →
  `/jellykit/app/`) over a small postMessage protocol — honest `E_KIT_ABSENT`
  when the export is not deployed, never a fake result.
- **kittool card ✅** — the 30th workspace component embeds a live tool run in
  the card (visible iframe while running, outputs land inline as text/files/
  readout, rerun button, "open in app" link). The card names a TOOL; the page
  URL resolves only through the build-time allowlist.
- **Action-space honesty ✅** — `kit-embed`-tagged tools are never advertised
  as plan-callable; the feasibility oracle names the embed road, and CI
  (no export) exercises the coded-failure path on every push (KIT-EMB-01/02).
- **Snapshot discipline ✅** — `pnpm sync:kit` rebuilds catalog + hosts (+app
  with `--app`) from one EagleKit snapshot; the committed artifacts and the
  gitignored export can no longer drift apart silently.
- **Incremental component gate ✅** — component ops judge only the touched
  component; one stale compose-time binding elsewhere can no longer freeze
  every future UI op (found live by KIT-EMB-02 on the pricing workspace).
- **Evidence** — typecheck 0 errors · 144 unit · **79 browser E2E vs local
  preview, run locally: 73 pass · 6 llm-tier skip · 0 failed** (KIT-EMB-01/02
  exercise the honest `E_KIT_ABSENT` road; with the export deployed they
  exercise the embed-completion road).
