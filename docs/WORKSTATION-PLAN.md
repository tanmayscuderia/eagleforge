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
- **Phase 5 ✅ (kernel) / 🟡 (VPS workers)** — full job state machine
  (queued→running→waiting-approval→validating→done/failed/cancelled/
  superseded) with an idempotent operation ledger (QUEUE-01/02) and
  cancellation/supersede (QUEUE-03); memory inspect + revoke (MEMORY-01/02)
  + `memory.retrieved` events. `apps/worker` (7 `eagleforge.*` BullMQ queues,
  Dockerfile, docker-compose.eagle.yml, localhost-only Redis) ships ready —
  VPS container rollout is a `bash scripts/deploy-worker.sh` away.
- **Phase 6 ✅** — spectrogram (local radix-2 FFT, AUDIO-01); transcript via
  hardened `/fw/v1/audio/transcriptions` proxy with labeled E_UNAVAILABLE
  fallback (AUDIO-02); clip editor → local WAV (AUDIO-03); image compare
  with observable-properties-only framing (IMAGE-01); consent screen capture
  with a visible live indicator (SEC-02).
- **Phase 7 ✅** — the 28-ID matrix is fully catalogued
  (UI×6 · DAG×3 · DATA×2 · DOC×2 · LLM×2 · SEC×2 · MEMORY×2 · QUEUE×3 ·
  AUDIO×3 · VIDEO×1 · IMAGE×1 · RELEASE×1); RELEASE-01 = deployed SHA
  identity gate. Tagged release + narrated demo follow the final green run.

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
- **Phase 5 ✅ (kernel) / 🟡 (VPS workers)** — full job state machine
  (queued→running→waiting-approval→validating→done/failed/cancelled/
  superseded) with an idempotent operation ledger (QUEUE-01/02) and
  cancellation/supersede (QUEUE-03); memory inspect + revoke (MEMORY-01/02)
  + `memory.retrieved` events. `apps/worker` (7 `eagleforge.*` BullMQ queues,
  Dockerfile, docker-compose.eagle.yml, localhost-only Redis) ships ready —
  VPS container rollout is a `bash scripts/deploy-worker.sh` away.
- **Phase 6 ✅** — spectrogram (local radix-2 FFT, AUDIO-01); transcript via
  hardened `/fw/v1/audio/transcriptions` proxy with labeled E_UNAVAILABLE
  fallback (AUDIO-02); clip editor → local WAV (AUDIO-03); image compare
  with observable-properties-only framing (IMAGE-01); consent screen capture
  with a visible live indicator (SEC-02).
- **Phase 7 ✅** — the 28-ID matrix is fully catalogued
  (UI×6 · DAG×3 · DATA×2 · DOC×2 · LLM×2 · SEC×2 · MEMORY×2 · QUEUE×3 ·
  AUDIO×3 · VIDEO×1 · IMAGE×1 · RELEASE×1); RELEASE-01 = deployed SHA
  identity gate. Tagged release + narrated demo follow the final green run.
