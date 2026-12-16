# Roadmap — v2 tracker

Tracks the implementation blueprint stages. Status is honest: items move to
✅ only when test-verified in the deployed build.

## ✅ Stage 1 — Stability (SHIPPED, CI green)
- [x] ExecutionSnapshot: atomic snapshot commits, inputVersion CAS
- [x] Renderer reads committed snapshots only (mixed-run race fixed)
- [x] Lens correction executes through the same pipeline
- [x] executionVerified ⊕ businessVerification separated (receipts, badges, Control)
- [x] DuckDB multi-dataset registration (boolean bug fixed)
- [x] Goldens: 0/12/18/20% acceptance cases + max-discount solver + race regression (7/7)
- [x] CI repaired (pnpm policy conflict) and green
- [x] Proxy hardening: path/model allowlists, 256KB cap, max_tokens clamp,
      per-IP bucket + daily budget, CORS allowlist, loopback bind, SSE pass-through

## ✅ Also shipped pre-v2
- Liquid Glass Studio design system (light-first, glass chrome, wells)
- 18 workspace components (metric, slider, select, table, barchart, line,
  pie, rulecheck, badge, text, dagview, export, card, list, searchinput,
  evidence, waveform, audio, videoinspector)
- Eagle Lens v1.5: voice intents → input patches → local recompute;
  screen sampling with consent-first capture; violation suggestion card
- DuckDB-WASM SQL capability (read-only, per-hash datasets)
- Session persistence (IndexedDB) + Recent sessions restore
- Eagle gateway proxy (Mortar/Perspective/z3 ready — env-gated)

## 🔨 Stage 2 — Experience (next)
- [ ] Canvas density pass: 4 metrics/row @1440, 360/768/1024/1440 breakpoints
- [ ] Authoritative component registry (schema-derived validation)
- [ ] Incremental workspace patches (typed ops + baseRevision)
- [ ] Template gallery (6 P0 templates as declarative bundles)

## ⏳ Stage 3 — Memory
- [ ] MemoryEvent store (IndexedDB) · checkpoints · revision history
- [ ] Memory compiled into model context
- [ ] Workspace export/import (.eagle archive)

## ⏳ Stage 4 — Multimodal
- [ ] JellyKit real engine adapters (audio/media)
- [ ] SpeechProvider contract (+ observation mode default)
- [ ] Screen OCR adapter (L2) · Mortar + Perspective gateways

## ⏳ Stage 5 — Intelligence
- [ ] Fireworks provider + Nexus workflow · open-weight policy · BYOK
- [ ] ModelCallReceipt telemetry → receipts

## ⏳ Stage 6 — Verification & release
- [ ] 60 evaluation cases · serving-mode benchmarks
- [ ] Six template E2E runs · latest verified deploy · demo recording
