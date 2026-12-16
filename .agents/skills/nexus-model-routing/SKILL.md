---
name: nexus-model-routing
description: >
  Fireworks Nexus + Fireworks API integration knowledge for the new ATS app:
  model routing (GLM-first, then Nexus Auto), BYOK provider keys, endpoints,
  auth, model IDs, streaming, usage/savings reporting. Read this before wiring
  any model call, the model-router service, or BYOK settings UI.
---

# Fireworks Nexus + Model Routing (internal codename: "nexa")

Source of truth: https://docs.fireworks.ai/nexus (+ subpages). Captured 2026-12-16.

## What Nexus is

Fireworks' routing layer: **Nexus Auto** (`auto`) picks the best model per turn
(open Fireworks models + closed Anthropic/OpenAI models via provider keys) at
the lowest cost. Surfaces: Nexus Desktop (macOS/Windows), Nexus CLI
(`curl -fsSL https://nexus.fireworks.ai/install.sh | bash` then `nexus login`),
an SDK/gateway, or plain API. App: https://nexus.fireworks.ai — Pro/Team/Enterprise
plans; Nexus account is SEPARATE from a Fireworks platform account.

Harnesses officially supported: Claude Code, Codex, **OpenCode**, Pi, DeepSeek
Harness, Hermes, Cursor, VS Code, Copilot, ChatGPT/Claude Desktop.

## APIs — one model ID works on all three

| API style | Base URL | Full endpoint |
|---|---|---|
| OpenAI Chat Completions (USE THIS) | `https://api.fireworks.ai/inference/v1` | `.../chat/completions` |
| Anthropic Messages | `https://api.fireworks.ai/inference` | `.../v1/messages` |
| OpenAI Responses | `https://api.fireworks.ai/inference/v1` | `.../responses` |

Auth: `Authorization: Bearer fw_...` (Fireworks key) or `X-Fireworks-Api-Key`.

## Model IDs (Dec 2026 catalog)

- `auto` — Nexus Auto routing. Response `model` field names the model that
  actually served the turn (e.g. `glm-5p3`, `claude-opus-5-5`) — always log it.
- GLM family: `glm-latest`, `glm-5p3`, `glm-5p3-flash`
  (full form: `accounts/fireworks/models/glm-5p3-flash`). US-only deployments:
  base `https://us.api.fireworks.ai` + `glm-5p3-us` (US is the only Nexus region).
- Other catalog models: `deepseek-v4p1-flash-1017`, `kimi-k3p1-pro`,
  `minimax-m3`, `qwen3p7-plus`, `step-3p7-flash`, `qwen3-8b`, `gpt-oss-120b`,
  `gemma-4-31b`; embeddings `qwen3-embedding-8b`, rerank `qwen3-reranker-8b`
  (exact IDs: confirm against the model catalog when wiring).
- GLM 5.3 is Fireworks' recommended model for code generation, agentic tasks,
  general reasoning, and long context — that is why we route GLM-first.

## Our routing plan (the new app's model router)

### Credential sources — in the order we actually use them

| # | Source | Status | Auth shape | Notes |
|---|---|---|---|---|
| 1 | **GLM SSO coding plan** (z.ai) | ✅ **already active on this machine** (powers the agent here) | SSO/OAuth token via the harness config — Anthropic-compatible endpoint (confirm exact base URL + token lifetime when wiring; z.ai rotates SSO tokens) | Zero new setup for dev/testing — test model calls against THIS first |
| 2 | **DeepSeek API** | ✅ owned, key to be added to `.env` | OpenAI-compatible: `https://api.deepseek.com/v1/chat/completions`, `Authorization: Bearer <deepseek key>` | `deepseek-chat` / `deepseek-reasoner` (V4.1 line — confirm exact IDs at wiring) |
| 3 | **Fireworks API key** | planned — "add the key later" | `fw_...` bearer (table above) | unlocks `glm-5p3-flash`, `auto`, whole catalog |
| 4 | **Nexus Auto** | wire when wanted | `model:"auto"` + provider keys | opt-in mode only |
| 5 | **User BYOK** | product phase | provider-key headers / user keys in settings, encrypted at rest | end users bring their own |

### Model lineup (what we have TODAY)

- **GLM 5.4** — newest, via the SSO plan (model ID per the plan's list — confirm at wiring)
- **GLM 5.3-flash** — fast/cheap tier (Fireworks: `glm-5p3-flash`; SSO plan serves it too)
- **DeepSeek V4.1** — reasoning/long-context tier (Fireworks `deepseek-v4p1-flash-1017`; direct API: deepseek-chat/reasoner)
- Everything else via Fireworks catalog once the key lands

### Routing phases

1. **v1 (now, building here):** test + dev against the **GLM SSO plan** (no new
   credentials needed — it is already the harness brain). DeepSeek API as the
   second provider for cheap bulk/reasoning turns. Router abstracts
   "provider+model" so switching is config, not code.
2. **v2:** add Fireworks key → `glm-5p3-flash` + `auto` opt-in; record served
   model per turn; usageSavings query for the cost dashboard
   (`POST /v1/accounts/$ACCOUNT_ID/usageSavings:query`, `{startDate, endDate,
   groupBy:["MODEL"]}`; Pro+ plans).
3. **v3 (product): user BYOK** — user pastes keys in settings:
   - Fireworks key → our normal auth
   - Anthropic key → header `x-anthropic-api-key` alongside our Fireworks key
   - OpenAI key → header `x-openai-api-key`
   - Bedrock → Nexus Provider Key (nexus.fireworks.ai; bills to user's AWS)
   - GLM/DeepSeek native keys → their native endpoints
   - Never store provider keys unencrypted; treat as secrets at rest.
4. **opencode**: installed locally (`~/.config/opencode`, schema-stub config —
   pristine) and a supported Nexus harness — when we embed/ship an agent
   harness, point its provider at OUR router, never wire Nexus directly.

## Minimal call (the shape our router wraps)

```bash
curl https://api.fireworks.ai/inference/v1/chat/completions \
  -H "Authorization: Bearer $FIREWORKS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "glm-5p3", "messages": [{"role":"user","content":"ping"}]}'
```

- `stream: true` for SSE token streaming (UI should always stream).
- Tool calling + structured outputs + prompt caching supported on the
  chat-completions API (see docs /guides/function-calling, /guides/reasoning).
- 401 → key missing/invalid; US-only accounts must use `us.api.fireworks.ai`
  and `-us` model IDs or `auto`.

## Where this plugs into our stack

- `services/model-router` (Eagle Forma) — wraps the table above; GLM-first
  policy, per-tenant key resolution (ours → user BYOK), served-model logging.
- Context layer feeds the router (system prompts, org context from Supabase,
  RAG from Qdrant via Eagle `eagle.search.*`).
- Eagle engine (`eagle-gateway:7311`, internal) stays the capability layer;
  the router only decides WHICH model thinks, never executes capabilities.
