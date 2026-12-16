# Buildathon — Fireworks Ultra-fast submission notes

## The pitch

> You have data, documents and a live conversation. Turning that into useful
> software normally requires somebody to build an app. EagleForge composes the
> working environment on demand — executes it locally — and verifies it
> before calling anything done.

## The demo sequence

1. Drop an unfamiliar pricing CSV (or click sample data).
2. Watch the workspace compose: metrics, sliders, charts — from a validated
   Fireworks composition (or the labeled deterministic fallback).
3. Change the discount slider — values recompute locally, instantly; the
   constraint check flips states honestly.
4. Speak: *"change the discount to 18%"* — Lens applies it, recompute runs,
   the violation card appears with the computed compliant fix.
5. Open Control — every node, duration, cache hit and validator is visible.
6. Export the verified scenario.
7. Repeat with a different dataset → a different app, same runtime.
8. Drop a ZIP of mixed files → every inner format routes to its own studio.
9. Drop a scanned PDF → local OCR (labeled `[ocr]`) makes it searchable via SQL.
10. Open Eagle Lab — the quality ledger: unit/browser/smoke evidence, coverage
    matrix, tested-vs-deployed SHA badge. Measured, never claimed.

## Honesty ledger (also SECURITY.md)

- Deterministic mode is labeled; Fireworks mode is real inference.
- Voice recognition may use browser-vendor services (labeled in Lens).
- Mortar/document processing is gateway-remote when configured (labeled).
- Benchmark dashboards show measured numbers only.
- Pre-existing ecosystem work is disclosed in [PRIOR_WORK.md](../PRIOR_WORK.md);
  hackathon-new code lives in this repository's git history.

## Submission checklist

- [x] Public repo, MIT, clean history
- [x] CI green (typecheck → unit → build → browser E2E vs local preview)
- [x] Live deployed preview + deployment SHA verification
- [x] Quality Ledger: quality/latest.json + coverage matrix (docs/QUALITY-LEDGER.md)
- [ ] Fireworks key configured on the demo deployment (model mode)
- [ ] Recorded walkthrough using the demo sequence above
