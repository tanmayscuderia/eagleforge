# Eagle Lab — Evaluation Methodology

The benchmark question is not "is the model good" but **does the Eagle harness
improve actual task completion?**

## Four configurations

| Config | Setup |
|---|---|
| A | Bare Flash model (chat only) |
| B | Flash + capability retrieval + context compiler |
| C | Flash + full DAG execution + deterministic validators |
| D | Full Eagle — adaptive routing + bounded repairs |

Same objectives, comparable input access, fixed call budgets. Capabilities a
bare model cannot execute are distinguished from genuine accuracy differences.

## Dataset (60 tasks, v1 target)

| Domain | Tasks |
|---|---|
| Tool selection | 10 |
| Spreadsheet & data analysis | 15 |
| Document extraction & generation | 10 |
| Dynamic workspace composition | 10 |
| Error recovery | 10 |
| Permission & security tests | 5 |

Each case: `{id, objective, fixtures, requiredCapabilities, expectedOutput,
tolerance, maxModelCalls, validators}` — includes permission violations,
malicious document instructions, stale revisions, unavailable tools, malformed
outputs and invalid SQL cases.

## Metrics

Task success · schema validity · median latency (event→first-visual, context
compile, model first-token, completion, tool execution, validation, e2e) ·
tokens + cost per successful task · provider cache-hit rate · local execution
ratio · repair success rate · p50/p95. Cached vs uncached tracked separately.

**The headline metric: time from user intent to a verified, usable result.**

## Integrity rule

Numbers appear only when measured. The dashboard shows "awaiting benchmark"
until a run completes. Limitations are disclosed.

## Training-data export (stretch)

Verified execution receipts → sensitive-data scrub → JSONL → dedupe/quality
check → train/validation/held-out split → fine-tune **Eagle Composer** (GLM
Flash base) → evaluate vs identical base → deploy only if improvement is
demonstrated.
