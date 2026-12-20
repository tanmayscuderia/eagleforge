# Eagle Intelligence — Model Routing

(`packages/intelligence-router` + `apps/api`) Open-weight Fireworks models do
the semantic work; deterministic tools do the executable work.

## Model roles

| Model | Role |
|---|---|
| GLM 5.3 Flash (`glm-5p3-flash`) | the everyday lane — classification, tool selection, progress streaming **and** composition (GLM-first, the small model) |
| GLM 5.3 (`glm-5p3`) | escalation only — repair, high-complexity / semantic verification, vision |
| DeepSeek V4.1 Flash (`deepseek-v4p1-flash-1214`) · Nexus `auto` | allowlisted for user **pins** (Model Access hub) — never a lane |

**GLM-first since 20 Dec 2026** (`.agents/skills/nexus-model-routing`): every
Fireworks-backed slot routes `fast` + `orchestration` to `glm-5p3-flash` and
escalates only `verification` to `glm-5p3`. Measured through the grounded
harness (real `validateComposition` + `PlanExecutor`, ground truth 25.97% @12 /
20.55% @18; 7 runs with `glm-5p3-flash`, 6 with `glm-5p3`). The dominant failure
for **both** models was nodes binding to undeclared `plan.inputs` — the contract
listed the fields but not the rule; it is stated now (product prompt + harness).
After that (2 runs each): `glm-5p3-flash` composed the product path (config F,
two-phase routing) **2/2, valid on the first attempt, exact ground truth**, in
~14–16 s; `glm-5p3` produced structurally valid plans 2/2 but **0/2 executed to
ground truth** (a node fails at runtime), in ~34 s. Small model first, full model
only as the escalation — the measured choice, not a guess. The harness's repair
round escalates to the verification lane exactly like the product
(`EVAL_REPAIR_MODEL`).

## The two-phase liquid compose (v2)

Stage B runs two calls when a model is reachable and no model is pinned:

1. **Reason** — flash lane, ~400 tokens, JSON: intent / data-fit / tool
   selection / sketch. Streamed live into the agent panel. Pinned models
   skip this (your choice already decided).
2. **Compose** — the full packet system message + ONLY the selected
   tools' schemas. On validation failure, ONE bounded repair round feeds
   the exact errors back to the model.

Throttle behavior: one 16s keyed backoff on 429; keyless builds fail fast
into the labeled deterministic path; pins skip the reason phase (your
quota, your call).
| Kimi K3.1 Pro | justified difficult fallback |
| Open-weight Whisper | speech recognition (Lens, in flight) |
| Local OCR / embeddings | extraction + optional semantic retrieval |

Exact IDs resolve from the live Fireworks catalog — never invented.

## Router policy (deterministic, cheap, explainable)

```
1. Can the operation execute deterministically?  → no model call
2. Valid cached result?                          → reuse
3. Reusable verified workflow (recipe)?          → adapt it
4. Flash handles the semantic decision?          → fast lane
5. Parallel candidates justified?                → evaluate, don't guess
6. Validation failed?                            → targeted repair
7. Escalation justified?                         → verification lane
```

`decide(ModelRequest) → {model, lane, reason}` — the reason is shown in
telemetry, so routing is auditable.

## Calling

All calls go through the `apps/api` proxy — Fireworks:
`POST /fw/v1/chat/completions`; Z.ai: `POST /zai/v1/chat/completions?plan=coding|api`
— OpenAI-compatible. Keys travel solely as bearer headers: the user's own
BYOK key when set, otherwise the server-side `FIREWORKS_API_KEY`.
`model: "auto"` (Nexus Auto) returns the served model in the response `model`
field — always recorded. `decide(req, pinned)` (Model Access hub) returns
lane `user` for pinned models. Structured outputs via `response_format:
json_object`; streaming via SSE for progress surfaces.

### Chat-only plans (catalog fallback)

Z.ai's Coding Plan exposes no `GET /models`. On catalog failure the proxy
verifies the key with a 1-token `chat/completions` call and serves the known
GLM set for the plan, labeled `eagleNote` in the response; a key that fails
verification gets the provider's own 401, unmasked.

### Receipts

`ModelOutcome.servedProvider` + `servedModel` feed the header pill and the
Canvas trace rail ("composed by <model> via <slot>") and are recorded in
`ExecutionReceipt.modelCalls`.

## Cost discipline

- Stable prompt prefixes + per-session affinity (cache-friendly).
- Context compiler bounds input; capabilities shortlist bounds tool tokens.
- Cancellation, timeout, backoff, max-calls budgets per task.
- Nexus dev usage and runtime API usage are instrumented separately —
  buildathon Nexus credits are not assumed to cover application inference.

## Shipped enforcement (apps/api)

- Exact-path allowlist: only `POST /fw/v1/chat/completions` proxies.
- Model allowlist: open-weight set only (`glm-5p3`, `glm-5p3-flash`,
  `glm-latest`, `deepseek-v4p1-flash-1214`, `auto`) — closed-model escalation
  is refused server-side (`403`), no silent fallback.
- 256KB request cap · `max_tokens` clamp (2000) · per-IP token bucket
  (20 burst / 10 per min) · per-IP daily demo budget (300) · CORS origin
  allowlist · loopback bind inside the container.
- SSE streaming passes through unbuffered.

## In flight

- `ModelExecutionPolicy` object (providers, ids, requireOpenWeights,
  call/token/duration/cost budgets) surfaced as a configuration.
- `ModelCallReceipt` telemetry (provider, served model, tokens, TTFT,
  latency, outcome) recorded into execution receipts.
- BYOK settings surface for end users (keys encrypted at rest, never in
  exports, logs or model context).

## Model Access Hub (BYOK)

The Model Access panel (header chip: deterministic mode) manages per-provider key slots and routing mode:

| Slot | Plan | Key shape | Proxy endpoint |
|---|---|---|---|
| fireworks | Fireworks platform | fw_... | GET/POST /fw/v1/* (client key wins over FIREWORKS_API_KEY) |
| nexus | Nexus account | fw_... | same /fw/v1/* (enables auto routing on Nexus) |
| zai-coding | Z.ai Coding Plan | id.secret | GET/POST /zai/v1/*?plan=coding to api.z.ai/api/coding/paas/v4 |
| zai-api | Z.ai API Plan | id.secret | GET/POST /zai/v1/*?plan=api to api.z.ai/api/paas/v4 |

- **Catalog**: connecting a slot fetches .../models through the proxy and renders the model catalog; clicking a model pins it.
- **Routing mode**: auto keeps deterministic lanes (model per task type); pinned forces the chosen model for every call (decide(req, pinned) results in lane user).
- **Storage**: session map in sessionStorage (eagleforge.keys.session); the remember switch encrypts the whole slot map (AES-GCM, non-extractable device key in IndexedDB) into localStorage (eagleforge.keys.enc). Keys never enter snapshots, exports, logs or the quality ledger.
- **Context**: the active selection is attached to the WorldState (model: { slot, mode, model }) and each execution receipt records the served model in modelCalls.
- Z.ai chat requests are allowlisted to glm-* models; the Fireworks allowlist is unchanged.
