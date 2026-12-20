# Quality Lab — Evaluations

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
regression · unknown-capability refusal · **golden cross-format equivalence**
(the Eagle Industries dataset in 9 tabular formats yields identical
totals) · voice-intent fixtures (incl. Hinglish) · malformed-input refusals ·
WAV trim math. **206 unit tests + 91 browser E2E (85 + 6 llm-tier; local preview or live) + nightly live audit against the deploy —
see the [Quality Ledger](QUALITY-LEDGER.md).**

## The question Eagle Lab answers

Does the Eagle harness improve **actual task completion** vs a bare model?

## Six configurations (harness: `pnpm eval:models`)

The configurations are **cumulative HARNESS layers**, not prompt variants —
each one adds a real piece of the EagleForge machinery, and every composition
is put through the REAL pipeline: `@eagle/intelligence-router` lane →
`validateComposition` (availability, DAG rules, node cap, bindings) → bounded
repair → the real `PlanExecutor` → ground-truth numbers from the pricing
fixture. The old "JSON has a plan key = passed" check is gone.

| Config | Setup (cumulative) | What it proves |
|---|---|---|
| A | Bare model — objective + data profile | the model alone |
| B | + composition contract (JSON shape, component vocabulary) | structure |
| C | + retrieval — bounded capability inventory + template hint | the right tools, not all tools |
| D | + DAG rules — dependencies, availability, node cap, bindings | the kernel's rules in the brief |
| E | + REAL repair — one round fed the validator's exact errors | self-correction against the kernel |
| F | + two-phase routing — reason (tool selection) → compose (product path) | the Stage B path (set `EVAL_FAST_MODEL` for true model routing) |

Measured per configuration: valid on first attempt · valid after repair ·
executable DAG (executor-verified) · **ground truth** (gross margin 25.97 % at
12 %, 20.55 % at 18 % with the rule FAILING) · binding integrity · template
selection · model calls · latency · tokens · served model. Each record carries
the exact commit, model, provider, timestamp, errors and limitations
(`quality/raw/model-evals.json`).

Honest limits (also stamped on every record): one objective (pricing) — a
corpus, not a benchmark; F uses the same model for both phases unless
`EVAL_FAST_MODEL` names a second allowed model.

Runs are recorded in the Quality Ledger — **blocked (no provider access) is a
legitimate status, never faked**, and the ledger's `modelEnabledExecution`
qualification says `blocked` / `partial` / `verified` separately from the
deterministic gates.

Running it keyed needs no secret of your own on the box: `pnpm eval:models`
uses the deployment's server-side `FIREWORKS_API_KEY` when the container holds
one ([DEPLOYMENT.md](DEPLOYMENT.md)), or a **BYOK** key — `EVAL_FIREWORKS_KEY` /
`FIREWORKS_API_KEY` in the environment, or `FIREWORKS_API_KEY=` in the gitignored
`apps/api/.env.local`. The key is sent only as a bearer to the probe and to the
harness — never printed, never written to any record. A keyed run produces six
grounded records (A–F); stamp them (`pnpm quality:stamp
quality/raw/model-evals.json`) and re-run `pnpm quality:report` to move the
qualification off `blocked`.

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

**Integrity rule: numbers appear only when measured — Eagle Lab renders the
quality ledger (unit/browser/smoke) today and will show model-eval rows the
moment a keyed run populates them.**

## Standard vs Ultra-fast

Same checkpoint, fixtures, prompts, budgets and validation across serving
modes; cold/warm measured separately. The interesting result may be more
candidate plans/repairs within one latency budget — not just tokens/sec.
