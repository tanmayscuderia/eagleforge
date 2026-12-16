# Eagle Lab — Evaluations

## Shipped: deterministic goldens (CI-enforced)

`apps/web/src/lib/pricing.golden.test.ts` executes the REAL capability
registry + DAG against `fixtures/pricing.csv`:

| Discount | Revenue (exact) | Margin (±0.05) | 25% target |
|---|---|---|---|
| 0% | ₹27,457,000 | 34.85% | PASS |
| 12% | ₹24,162,160 | 25.97% | PASS |
| 18% | ₹22,514,740 | 20.55% | FAIL |
| 20% | ₹21,965,600 | 18.56% | FAIL |

Plus: max-discount solver at 25% margin ≈ 13.13% · concurrent-runs race
regression (older/newer runs never cross-contaminate) · unknown-capability
refusal (`verified = false`). **7/7 passing, CI green.**

## The question Eagle Lab answers

Does the Eagle harness improve **actual task completion** vs a bare model?

## Four configurations

| Config | Setup |
|---|---|
| A | Bare Flash model (chat only) |
| B | + capability retrieval + context compiler |
| C | + full DAG execution + deterministic validators |
| D | + adaptive routing + bounded repairs |

## Dataset plan (60 cases)

Capability retrieval 10 · SQL/numerical 10 · workspace generation 10 ·
binding/execution 10 · business constraints 10 · modification+memory 10.
Each case: `{id, objective, fixtures, requiredCapabilities, expectedOutputs,
tolerance, maxModelCalls, validators}` — including permission violations,
prompt-injection documents, malformed plans and unavailable tools.

## Metrics

Success rate · schema validity · **false-verification rate** · repair success ·
capability selection accuracy · median/p95 latency · model calls per task ·
local + provider cache-hit rates · cost per successful task · independently
validated output count.

**Integrity rule: numbers appear only when measured — the dashboard shows
'awaiting benchmark' until a completed run populates it.**

## Standard vs Ultra-fast

Same checkpoint, fixtures, prompts, budgets and validation across serving
modes; cold/warm measured separately. The interesting result may be more
candidate plans/repairs within one latency budget — not just tokens/sec.
