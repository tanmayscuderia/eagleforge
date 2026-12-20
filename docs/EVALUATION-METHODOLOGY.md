# Evaluation methodology (Fireworks models)

Six configurations, identical tasks, independent validators:

| Config | What the model sees |
|---|---|
| A | Bare model |
| B | + structured schemas (component/plan JSON contract) |
| C | + context retrieval (dataset profile, business policy) |
| D | + capability registry & DAG composition rules |
| E | + verification with one bounded repair attempt |
| F | adaptive Eagle routing with memory & caching |

Measured per config: capability-selection correctness, plan validity (schema
+ registry + cycle check), DAG execution success, numeric output match against
independent goldens, controls actually rendering, constraint compliance,
repair attempts, model calls, tokens, latency (median + P95 over repeated
runs), and cost per successful task.

**Standard vs Ultra-fast:** same checkpoint, same workloads; the interesting
measure is whether Ultra-fast's speed budget allows *more verified repair
attempts* per task — not just a faster single call. Cold and warm runs are
recorded separately. Token/spend budgets are explicit before each run.

Executed via `pnpm eval:models` (needs a key: the deployment's server-side
`FIREWORKS_API_KEY`, or a BYOK key — `EVAL_FIREWORKS_KEY` / `FIREWORKS_API_KEY`
in the environment, or the gitignored `apps/api/.env.local`; see
[EVALS.md](EVALS.md)).
Without a key the ledger records **blocked** — never fabricated numbers.
