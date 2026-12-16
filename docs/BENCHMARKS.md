# Benchmarks

**Integrity rule: every number in this file comes from a completed measured
run. Nothing is projected, extrapolated or copied.**

## Correctness benchmarks (shipped, deterministic)

Pricing goldens execute the real registry + DAG on `fixtures/pricing.csv`:

| Case | Expected | Status |
|---|---|---|
| 0% discount | revenue ₹27,457,000 · margin 34.85% | ✅ pass |
| 12% discount | revenue ₹24,162,160 · margin 25.97% | ✅ pass |
| 18% discount | revenue ₹22,514,740 · margin 20.55% | ✅ fail (correct) |
| 20% discount | revenue ₹21,965,600 · margin 18.56% | ✅ pass(fail-correct) |
| max discount @25% | ≈ 13.13% | ✅ solver match |
| race regression | concurrent runs never cross-contaminate | ✅ |
| unknown capability | refusal + verified=false | ✅ |

Source of truth: `apps/web/src/lib/pricing.golden.test.ts` (runs in CI).

## Serving-mode benchmarks (planned — not yet run)

Standard vs Ultra-fast inference: identical checkpoint, fixtures, prompts,
budgets and validation; cold/warm runs separated; measure success rate,
p50/p95 latency, model calls per task, tokens, cost per successful task and
the headline metric: **time from user intent to a verified, usable result**.
The working hypothesis: Ultra-fast's value is more candidate plans and
repairs inside one latency budget — measured, not assumed.

Dashboard population begins only after the 60-case evaluation suite runs
(see [EVALS.md](EVALS.md)).
