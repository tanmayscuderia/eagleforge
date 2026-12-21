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
5. Read the trace rail beside the canvas — every node, duration and validator, plus "composed by <model> via <slot>" attribution.
6. Export the verified scenario.
7. Repeat with a different dataset → a different app, same runtime.
8. Drop a ZIP of mixed files → every inner format routes to its own studio.
9. Drop a scanned PDF → local OCR (labeled `[ocr]`) makes it searchable via SQL.
10. Open the Model Access hub (the `✦ AI ·` pill): add a Z.ai Coding Plan or Fireworks key — it is held in this browser and sent only to the hardened proxy for the calls you start — pin a model from the live catalog, rebuild, and the pill + receipt name the model that composed it.
11. Open Vault → Quality Lab — the quality ledger: unit/browser/smoke evidence, coverage matrix, tested-vs-deployed SHA badge. Measured, never claimed; the same audit runs nightly against this deployment.
12. Home → **Business recipes** — 60 launches in 12 families, each with a readiness chip derived from what is actually loaded (`Runs now` · `Guided` · `Needs input` · `Preview only`). Launch one over the pricing table — or *Try with sample data* (labeled `sample data — synthetic`, offered only when no real table is loaded): the studio opens with the recipe's steps on the canvas banner, and a real dataset is never overwritten.
13. Click a follow-up on the banner — it reaches the copilot as an intent with the recipe in its brief; the agent resolves it to real tools.
14. **+ New chat** — the transcript starts clean, yet the workspace's verified facts are still recalled (memory is workspace-scoped; another workspace recalls nothing).

## Honesty ledger (also SECURITY.md)

- Deterministic mode is labeled; Fireworks mode is real inference.
- Voice recognition may use browser-vendor services (labeled in Lens).
- Mortar/document processing is gateway-remote when configured (labeled).
- Benchmark dashboards show measured numbers only.
- The 60 business recipes are guided launches over five studios — 7 `base`,
  51 `conditional`, 2 `preview` by their own descriptors, with readiness
  derived at render time. They are not "60 verified workflows".
- No model-speed or Ultra-fast timing claim is made while the model evals
  are blocked; the ledger's performance figures are local deterministic
  timings.
- The ownership claims (owner-bound turns, persisted chat/workspace identity,
  immutable approvals, table scoping) are test-backed, not prose:
  AGENT-E2E-005…009, RECIPE-E2E-001/002.
- Pre-existing ecosystem work is disclosed in [PRIOR_WORK.md](../PRIOR_WORK.md);
  hackathon-new code lives in this repository's git history.

## Submission state — 20 Dec 2026

Live deployment = `origin` = `3b2e675` (deployed SHA verified against the
tested tree). Ledger: 209 unit · 93 browser (87 passed + 6 llm-tier skipped) ·
9 live smoke checks — deterministic ✅ · deployment identity ✅ ·
model-enabled execution ⛔ **blocked** (no server key; the harness and the BYOK
eval path are ready — [EVALS.md](EVALS.md)). That blocked qualification is the
one open gate; nothing on this page claims otherwise.

## Submission checklist

- [x] Public repo, MIT, clean history
- [x] CI green (typecheck → unit → build → browser E2E vs local preview)
- [x] Live deployed preview + deployment SHA verification
- [x] Quality Ledger: quality/latest.json + coverage matrix (docs/QUALITY-LEDGER.md)
- [ ] Server-side Fireworks key on the demo deployment (model mode for keyless visitors; BYOK is already live for everyone else)
- [x] Standing live audit (nightly + `pnpm deploy:live` gate)
- [ ] Recorded walkthrough using the demo sequence above
