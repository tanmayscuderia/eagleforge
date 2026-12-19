# Roadmap — v2 tracker

Tracks the implementation blueprint stages. Status is honest: items move to
✅ only when test-verified in the deployed build (evidence in
[quality/latest.json](../quality/latest.json)).

## ✅ Stage 1 — Stability (SHIPPED, CI green)
- [x] ExecutionSnapshot: atomic snapshot commits, inputVersion CAS
- [x] Renderer reads committed snapshots only (mixed-run race fixed)
- [x] Lens correction executes through the same pipeline
- [x] executionVerified ⊕ businessVerification separated (receipts, badges, Canvas trace rail)
- [x] DuckDB multi-dataset registration (boolean bug fixed)
- [x] Goldens: 0/12/18/20% acceptance cases + max-discount solver + race regression
- [x] CI repaired (pnpm policy conflict) and green
- [x] Proxy hardening: path/model allowlists, 256KB cap, max_tokens clamp,
      per-IP bucket + daily budget, CORS allowlist, loopback bind, SSE pass-through

## ✅ Shipped since (test-verified)
- [x] **Universal local ingestion**: magic-byte detection (never trust
      extensions/MIME); JSON/NDJSON/YAML/TOML/XML/XLS/XLSX/ODS/Parquet →
      Analytics Studio; PDF/DOCX/PPTX/ODT/EPUB/RTF/HTML/MD/TXT/EML/ICS/VCF/
      IPYNB/MSG → Document Studio; ZIP/GZ unpacked and re-routed (depth/entry
      caps); malformed inputs refused honestly
- [x] **Local OCR** for scanned PDFs (tesseract.js + self-hosted eng model,
      ≤10 pages, labeled `[ocr]`) — evidence: INGEST-E2E-010
- [x] **DuckDB query mutex** — the shared `t` alias can no longer
      cross-contaminate sequential datasets (ISOLATION-E2E-001)
- [x] **Registry completeness** — waveform/audio/videoinspector/image/
      searchinput/evidence/line/pie/card/list registered (media studios
      previously rendered 'unknown component')
- [x] **Dynamic UI**: bento prominence (dark hero / compact), per-card
      collapse, delta chips vs the previous committed snapshot, trust rings
      (execution/business/validators/cache), context-aware Home (Continue
      hero + Apply/Later suggestions + session strip), dark theme (auto/dark/
      light cycle), activity heatmap — docs/UI-DYNAMIC-DESIGN.md
- [x] **Quality Ledger** — quality/latest.json + coverage matrix + stable test
      IDs + CI browser job (local preview) + live quality-report workflow —
      docs/QUALITY-LEDGER.md

- [x] **UI rewrite foundations** (Dec 19 — commits bf3832d · 1dc6ee9 · 14b29e5):
      self-enforcing cascade design system (layer order + dead-bang ban,
      UI-ARCH-01..05), 114 dead leading-bang utilities converted to live
      utilities, UI primitives vocabulary (PRIM-01..11), responsive shell
      (copilot slide-over per mode, ⋯ header menu, dev chrome removed,
      0px overflow at 390/768), dense bento packing + tile-fluid numerals +
      focus stage — apps/web/DESIGN.md · docs/UI-CONTRACT.md

## 🔨 Stage 2 — Experience (in progress)
- [x] Canvas density pass: 4 metrics/row @1440 + bento prominence
- [x] Responsive breakpoints 360/768/1024/1440 — 0px horizontal overflow at
      390 and 768 (measured); container-fluid numerals; copilot placement per
      mode (liquid ≥1280 · workstation ≥1024 · focus hidden)
- [ ] Perspective power-up: shared worker engine (many viewers), real pivot
      config (row/value/agg currently computed but unapplied), datagrid past
      row threshold, cross-filter selection, live `update()` on recompute,
      edit-port write-back through the dispatcher, save/restore layouts
- [ ] Eagle Intelligent UI: OpenUI-Lang renderer over committed snapshots
      (2-day spike → go/no-go → packages/intelligent-ui, actions through the
      ONE dispatcher)
- [ ] Visual goldens (`test:visual`) + axe pass on all surfaces
- [ ] Authoritative component registry (schema-derived validation)
- [ ] Incremental workspace patches (typed ops + baseRevision)
- [ ] Template gallery (6 P0 templates as declarative bundles)
- [ ] Drill-down: table row → filtered recompute

## ⏳ Stage 3 — Memory
- [ ] MemoryEvent store (IndexedDB) · checkpoints · revision history
- [ ] Memory compiled into model context
- [ ] Workspace export/import (.eagle archive)

## ⏳ Stage 4 — Multimodal
- [x] Local document OCR (tesseract)
- [x] JellyKit real engine adapters — JIT v2 SHIPPED: the 845-tool EagleKit
      vocabulary registered (67 headless execute in-browser, 778 embed-only
      run through the same-origin kit embed bridge — honest `E_KIT_ABSENT`
      without the app export); `kittool` card + Kit Library panel + output→
      workspace handoff (docs/UI-DYNAMIC-DESIGN.md)
- [ ] SpeechProvider contract (+ observation mode default)
- [ ] Screen OCR adapter (L2) · Mortar + Perspective gateways
- [ ] Image OCR (images currently go to Image Studio)

## ⏳ Stage 5 — Intelligence
- [ ] Server-side Fireworks key on the demo deployment (harness ready: pnpm eval:models)
- [x] Model Access hub — 4 BYOK slots (Fireworks · Nexus · Z.ai Coding/API), catalogs with chat-only-plan fallback, pin/auto routing, slot vault
- [x] Pitch home (outcome hero + proof montage + recipes) · AI pill · connect-a-model onboarding · nav as journey (trace rail on Canvas, Quality Lab as Vault tab)
- [x] Provider-aware auto lanes — z.ai slots route GLM-5.x (fast → 5.3-Flash · compose → 5.3 · verify/repair/vision → 5.4); routed() honors pin + provider
- [x] Vision describe on image ingest (client-side downscale → GLM-5.4 → bullets in Image Studio)
- [x] User-journey suite on the private corpus: 9 journeys incl. PII canary (identity values never in model requests), prompt-injection-as-data, voice intent via stubbed SpeechRecognition
- [x] Opt-in LLM tier (E2E_LLM=1 + ZAI_KEY): real catalog, 5.3-flash vs 5.4 architect receipts, vision
- [ ] Document-context composition — drop invoices/loan docs → "analyze my spend"
      (today buildWorkspace requires a table; documents route to studios only)
- [ ] Model eval A–F matrix run (docs/EVALUATION-METHODOLOGY.md)
- [ ] Standard vs Ultra-fast serving-mode benchmark
- [ ] ModelCallReceipt telemetry → receipts

## ⏳ Stage 6 — Verification & release
- [x] Quality Ledger + stable test IDs + coverage matrix (quality/)
- [x] CI browser E2E on every commit (local preview) · nightly live audit
- [x] `pnpm deploy:live` — deploy gated on SHA identity + live smoke
- [ ] Grow the catalogue toward the full matrix (docs/TEST-MATRIX.md)
- [ ] Accessibility pass (axe-core) · visual regression snapshots
- [ ] Demo recording (docs/BUILDATHON.md sequence)
