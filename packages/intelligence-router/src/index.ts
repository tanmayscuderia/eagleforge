/**
 * EagleForge — adaptive model router + Fireworks provider.
 *
 * Lanes: fast (classification/tool-selection/UI) vs verification (checks,
 * comparisons, repairs). GLM-first / DeepSeek orchestration per the plan;
 * `auto` opt-in; BYOK provider headers forwarded; served model always recorded.
 * Credentials never leave the server (apps/api) — the browser talks to /api.
 */
import type { ModelRequest, RouteDecision, ModelOutcome } from '@eagle/contracts';

export interface RouterConfig {
  /** Server-side proxy base (apps/api). Browser calls never carry keys. */
  apiBase: string;
  /** Optional direct base override (server-side use / tests). */
  fireworksBase?: string;
  fireworksKey?: string;
  /** Active BYOK slot — selects the proxy endpoint (fw / zai?plan=…). */
  provider?: 'fireworks' | 'nexus' | 'zai-coding' | 'zai-api' | 'server';
  /** User-pinned model (Model Access hub). Overrides lane routing. */
  modelOverride?: string;
  /** BYOK — forwarded as provider headers by apps/api. */
  anthropicKey?: string;
  openaiKey?: string;
  defaultModel?: string;
}

/** Route policies per spec §11 — deterministic, cheap, explainable. */
/**
 * GLM-first on every Fireworks-backed slot: the SMALL model does the everyday
 * work — classification, tool selection AND composition — and only repair,
 * high-complexity / semantic verification and vision escalate to the full GLM 5.3.
 * Measured 20–21 Dec 2026 through the grounded harness (real validateComposition +
 * PlanExecutor, ground truth 25.97% @12 / 20.55% @18; 7 flash runs, 6 glm-5p3 runs).
 * The dominant failure for BOTH models was nodes binding to undeclared plan inputs —
 * fixed by stating the rule in the compose contract. After that (2 runs each):
 * glm-5p3-flash composed the product path (F: two-phase routing) 2/2, valid on the
 * first attempt with exact ground truth, in ~14–16 s; glm-5p3 produced valid plans
 * 2/2 but 0/2 executed to ground truth (a node fails at runtime), in ~34 s.
 * `auto` (Nexus Auto) stays available as a user PIN in the Model Access hub — never a lane.
 */
const GLM_FIRST = { fast: 'glm-5p3-flash', orchestration: 'glm-5p3-flash', verification: 'glm-5p3' } as const;

/** Lane model ids per provider slot — auto routing respects where the call goes. */
const LANES: Record<string, { fast: string; orchestration: string; verification: string }> = {
  // Open-weight competition configuration: NO 'auto' alias on the Fireworks-backed
  // slots — the verification/vision lane is an explicit allowlisted open-weight
  // model (audit §9: auto could otherwise route to a closed model).
  fireworks: GLM_FIRST,
  nexus: GLM_FIRST,
  server: GLM_FIRST,
  'zai-coding': { fast: 'glm-5.3-flash', orchestration: 'glm-5.3', verification: 'glm-5.4' },
  'zai-api': { fast: 'glm-5.3-flash', orchestration: 'glm-5.3', verification: 'glm-5.4' },
};

export function decide(req: ModelRequest, pinnedModel?: string, provider?: RouterConfig['provider']): RouteDecision {
  if (pinnedModel) return { model: pinnedModel, lane: 'user', reason: 'user-pinned model (Model Access hub)' };
  const lane = LANES[provider ?? 'fireworks'] ?? LANES.fireworks;
  if (req.requiresVision) {
    return { model: lane.verification, lane: 'verification', reason: 'vision understanding → strongest vision-capable model' };
  }
  if (req.complexity === 'high' || req.taskType === 'verify_semantic' || req.taskType === 'repair') {
    return { model: lane.verification, lane: 'verification', reason: 'high complexity / verification lane → escalation model' };
  }
  if (req.taskType === 'plan' || req.taskType === 'compose_ui' || req.taskType === 'generate_sql' || req.taskType === 'edit_ui' || req.taskType === 'describe_image') {
    return { model: lane.orchestration, lane: 'fast', reason: 'orchestration/composition → main lane' };
  }
  return { model: lane.fast, lane: 'fast', reason: 'low-complexity semantic decision → fast lane' };
}

interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  /** String for plain turns; OpenAI-style content parts for vision turns. */
  content: string | Array<Record<string, unknown>>;
  /** Set on 'tool' turns — must match the tool_call id of the request. */
  tool_call_id?: string;
  /** Set on assistant turns that requested tools — REQUIRED for protocol-correct replay (turn 2+). */
  tool_calls?: ToolCall[];
  /** Legacy OpenAI field; forwarded when present. */
  name?: string;
}

/**
 * Wire normalization — the SINGLE serialization boundary for tools.
 * Accepts bare {name, description, parameters} specs or pre-wrapped
 * OpenAI-style tool objects and always emits {type:'function', function:{…}}.
 * Strict upstreams (z.ai GLM-5.x) reject tools without the wrapper.
 */
export function normalizeTool(t: Record<string, unknown>): Record<string, unknown> {
  if (t && typeof t === 'object' && t.type === 'function' && t.function && typeof t.function === 'object') return t;
  const name = typeof t.name === 'string' ? t.name : '';
  if (!name) throw new Error('tool spec missing name');
  return {
    type: 'function',
    function: {
      name,
      description: typeof t.description === 'string' ? t.description : '',
      parameters: (t.parameters ?? { type: 'object', properties: {} }) as Record<string, unknown>,
    },
  };
}

/** A streamed token delta: reasoning streams as thinking; callers that answer whole buffer `content`. */
export interface ModelDelta {
  /** Reasoning tokens: `reasoning_content` (GLM and DeepSeek-style reasoning models) or `reasoning`. */
  reasoning?: string;
  /** Answer tokens. */
  content?: string;
}

export interface ChatOptions {
  jsonSchemaHint?: boolean;
  temperature?: number;
  signal?: AbortSignal;
  purpose?: string;
  tools?: Array<Record<string, unknown>>;
  toolChoice?: 'auto' | 'none';
  reasoning?: 'enable' | 'disable';
  /**
   * Stream the upstream reply (SSE through apps/api: keys stay server-side,
   * budgets and the allowlist still apply). Every token reaches `onDelta`; the
   * assembled outcome is IDENTICAL to the buffered path's.
   */
  stream?: boolean;
  onDelta?: (delta: ModelDelta) => void;
}

interface WireToolCall {
  id?: string;
  function?: { name?: string; arguments?: string };
}

interface WireChat {
  model?: string;
  choices?: Array<{
    message?: { content?: string; tool_calls?: WireToolCall[] };
    delta?: { content?: string | null; reasoning_content?: string; reasoning?: string; tool_calls?: Array<WireToolCall & { index?: number }> };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

interface Assembled {
  data: unknown;
  model?: string;
  usage?: { inputTokens: number; outputTokens: number };
  toolCalls: Array<{ id?: string; name: string; arguments: string }>;
}

/** One buffered completion, mapped to the shared outcome parts (the stream path yields the same shape). */
function assemble(json: WireChat, opts: { jsonSchemaHint?: boolean; onDelta?: (delta: ModelDelta) => void }): Assembled {
  const content = json.choices?.[0]?.message?.content ?? '';
  if (content) opts.onDelta?.({ content });
  let data: unknown = content;
  if (opts.jsonSchemaHint) {
    try {
      data = JSON.parse(content);
    } catch {
      // keep raw string; the caller's validator decides
    }
  }
  const toolCalls = (json.choices?.[0]?.message?.tool_calls ?? [])
    .map((tc) => ({ id: typeof tc.id === 'string' && tc.id ? tc.id : undefined, name: tc.function?.name ?? '', arguments: tc.function?.arguments ?? '{}' }))
    .filter((tc) => tc.name);
  return {
    data,
    model: json.model,
    usage: json.usage ? { inputTokens: json.usage.prompt_tokens ?? 0, outputTokens: json.usage.completion_tokens ?? 0 } : undefined,
    toolCalls,
  };
}


/**
 * Read ONE streamed chat completion (SSE `data:` lines) into the same shape
 * the buffered path returns: a caller cannot tell a streamed turn from a
 * buffered one. Reasoning deltas are surfaced as they arrive; answer tokens
 * and tool-call fragments are accumulated (tool calls stream index-keyed:
 * id + name first, then argument fragments). A plain JSON body is accepted
 * too: an upstream that ignores `stream:true` (and the E2E mocks) still
 * yields a correct outcome, with one content delta for parity.
 */
export async function readStream(
  res: Response,
  opts: { jsonSchemaHint?: boolean; onDelta?: (delta: ModelDelta) => void } = {},
): Promise<Assembled> {
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('text/event-stream')) return assemble((await res.json()) as WireChat, opts);
  if (!res.body) return { data: '', toolCalls: [] };

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let content = '';
  let model: string | undefined;
  let usage: Assembled['usage'];
  const toolAcc = new Map<number, { id?: string; name: string; arguments: string }>();

  const handle = (line: string) => {
    const raw = line.trim();
    if (!raw.startsWith('data:')) return; // comments and keep-alives
    const payload = raw.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    let chunk: WireChat;
    try {
      chunk = JSON.parse(payload) as WireChat;
    } catch {
      return; // a torn line never poisons the turn
    }
    if (chunk.model) model = chunk.model;
    if (chunk.usage) usage = { inputTokens: chunk.usage.prompt_tokens ?? 0, outputTokens: chunk.usage.completion_tokens ?? 0 };
    const delta = chunk.choices?.[0]?.delta;
    const reasoning = delta?.reasoning_content || delta?.reasoning;
    if (typeof reasoning === 'string' && reasoning) opts.onDelta?.({ reasoning });
    if (typeof delta?.content === 'string' && delta.content) {
      content += delta.content;
      opts.onDelta?.({ content: delta.content });
    }
    for (const tc of delta?.tool_calls ?? []) {
      const idx = typeof tc.index === 'number' ? tc.index : 0;
      const acc = toolAcc.get(idx) ?? { name: '', arguments: '' };
      if (typeof tc.id === 'string' && tc.id) acc.id = tc.id;
      if (tc.function?.name) acc.name = tc.function.name;
      if (tc.function?.arguments) acc.arguments += tc.function.arguments;
      toolAcc.set(idx, acc);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read(); // an abort rejects here; AbortError propagates to the loop
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl = buffer.indexOf('\n');
      while (nl >= 0) {
        handle(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
        nl = buffer.indexOf('\n');
      }
    }
    if (buffer.trim()) handle(buffer);
  } finally {
    reader.releaseLock();
  }

  let data: unknown = content;
  if (opts.jsonSchemaHint) {
    try {
      data = JSON.parse(content);
    } catch {
      // keep raw string; the caller's validator decides
    }
  }
  const toolCalls = [...toolAcc.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, tc]) => ({ id: tc.id, name: tc.name, arguments: tc.arguments || '{}' }))
    .filter((tc) => tc.name);
  return { data, model, usage, toolCalls };
}


/** One model call through apps/api (or direct from the server). */
export async function chat<T = { text: string }>(
  cfg: RouterConfig,
  decision: RouteDecision,
  messages: ChatMessage[],
  opts: ChatOptions = {},
): Promise<ModelOutcome<T>> {
  const started = performance.now();
  const provider = cfg.provider ?? 'fireworks';
  const endpoint = provider === 'zai-coding'
    ? `${cfg.apiBase}/zai/v1/chat/completions?plan=coding`
    : provider === 'zai-api'
      ? `${cfg.apiBase}/zai/v1/chat/completions?plan=api`
      : `${cfg.fireworksBase ?? `${cfg.apiBase}/fw`}/v1/chat/completions`;
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (cfg.fireworksKey) headers['authorization'] = `Bearer ${cfg.fireworksKey}`;
  if (cfg.anthropicKey) headers['x-anthropic-api-key'] = cfg.anthropicKey;
  if (cfg.openaiKey) headers['x-openai-api-key'] = cfg.openaiKey;

  const payload = JSON.stringify({
    model: decision.model,
    messages,
    temperature: opts.temperature ?? 0.2,
    ...(opts.jsonSchemaHint ? { response_format: { type: 'json_object' } } : {}),
    // Wire normalization at the SINGLE serialization boundary — bare agent-tool
    // specs are wrapped {type:'function', function:{…}} here, never at call sites.
    ...(opts.tools?.length ? { tools: opts.tools.map(normalizeTool), tool_choice: opts.toolChoice ?? 'auto' } : {}),
    // GLM-5.x are reasoning models: hidden thinking burned 6k+ tokens and
    // 80s per compose. Structured JSON tasks run with thinking disabled;
    // agentic reflection turns opt IN via opts.reasoning.
    ...(provider.startsWith('zai') ? { thinking: { type: opts.reasoning === 'enable' ? 'enabled' : 'disabled' } } : {}),
    // Streaming: SSE through the proxy. Usage arrives in the final chunk when the
    // upstream honours stream_options (OpenAI-compatible Fireworks path only).
    ...(opts.stream ? { stream: true, ...(!provider.startsWith('zai') ? { stream_options: { include_usage: true } } : {}) } : {}),
  });

  let res = await fetch(endpoint, {
    method: 'POST',
    headers,
    signal: opts.signal,
    body: payload,
  });
  // quota politeness: one backoff retry on 429 — coding-plan windows refill fast
  if (res.status === 429 && cfg.fireworksKey && !opts.signal?.aborted) {
    await new Promise((r) => setTimeout(r, 16_000));
    res = await fetch(endpoint, { method: 'POST', headers, signal: opts.signal, body: payload });
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw Object.assign(new Error(`model call ${res.status}: ${body.slice(0, 200)}`), { code: `E_MODEL_${res.status}`, recoverable: res.status === 429 || res.status >= 500 });
  }
  const parsed = opts.stream
    ? await readStream(res, { jsonSchemaHint: !!opts.jsonSchemaHint, onDelta: opts.onDelta })
    : assemble((await res.json()) as WireChat, { jsonSchemaHint: !!opts.jsonSchemaHint });
  return {
    data: parsed.data as T,
    servedModel: parsed.model ?? decision.model,
    servedProvider: provider,
    latencyMs: Math.round(performance.now() - started),
    usage: parsed.usage,
    toolCalls: parsed.toolCalls.length ? parsed.toolCalls : undefined,
  };
}

/** Convenience: decide + call + return outcome. */
export async function routed<T = { text: string }>(
  cfg: RouterConfig,
  req: ModelRequest,
  messages: ChatMessage[],
  opts: ChatOptions = {},
): Promise<ModelOutcome<T> & { decision: RouteDecision }> {
  const decision = decide(req, cfg.modelOverride, cfg.provider);
  const outcome = await chat<T>(cfg, decision, messages, opts);
  return { ...outcome, decision };
}

export type { ChatMessage };
