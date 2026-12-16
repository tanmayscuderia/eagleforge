# Eagle Intelligence — Model Routing

(`packages/intelligence-router` + `apps/api`) Open-weight Fireworks models do
the semantic work; deterministic tools do the executable work.

## Model roles

| Model | Role |
|---|---|
| GLM 5.3 Flash (`glm-5p3-flash`) | fast classification, tool selection, progress streaming |
| DeepSeek V4.1 Flash (`deepseek-v4p1-flash-1214`) | main orchestration, UI composition, SQL, repair |
| GLM 5.3 (`glm-5p3`) / Nexus `auto` | complex planning + escalated reasoning |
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

All calls go through `apps/api` (`POST /api/fw/v1/chat/completions`) —
OpenAI-compatible. The Fireworks key is **server-side only**; BYOK provider
keys are forwarded as headers: `x-anthropic-api-key`, `x-openai-api-key`.
`model: "auto"` (Nexus Auto) returns the served model in the response `model`
field — always recorded. Structured outputs via `response_format:
json_object`; streaming via SSE for progress surfaces.

## Cost discipline

- Stable prompt prefixes + per-session affinity (cache-friendly).
- Context compiler bounds input; capabilities shortlist bounds tool tokens.
- Cancellation, timeout, backoff, max-calls budgets per task.
- Nexus dev usage and runtime API usage are instrumented separately —
  buildathon Nexus credits are not assumed to cover application inference.
