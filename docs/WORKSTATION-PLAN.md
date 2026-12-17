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
