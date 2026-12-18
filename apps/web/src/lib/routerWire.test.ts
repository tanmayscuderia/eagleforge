import { describe, it, expect, vi, afterEach } from 'vitest';
import { chat, normalizeTool } from '@eagle/intelligence-router';

const BARE_TOOL = { name: 'get_workspace_state', description: 'read state', parameters: { type: 'object', properties: {} } };

function jsonOk(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AGENT-UNIT: router wire format', () => {
  it('AGENT-UNIT-020: normalizeTool wraps bare specs in {type:function, function:{…}} and passes wrapped shapes through', () => {
    const wrapped = normalizeTool(BARE_TOOL) as { type: string; function: { name: string; description: string; parameters: unknown } };
    expect(wrapped.type).toBe('function');
    expect(wrapped.function.name).toBe('get_workspace_state');
    expect(wrapped.function.description).toBe('read state');
    const pre = { type: 'function', function: { name: 'x', arguments: '{}' } };
    expect(normalizeTool(pre as unknown as Record<string, unknown>)).toBe(pre);
    expect(() => normalizeTool({ description: 'no name' })).toThrow();
  });

  it('AGENT-UNIT-021: chat serializes tools at the boundary — payload tools carry the function wrapper', async () => {
    let captured: { url: string; body: Record<string, unknown> } | null = null;
    vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
      captured = { url: String(_url), body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown> };
      return jsonOk({ model: 'm', choices: [{ message: { content: 'ok' } }] });
    }));
    await chat({ apiBase: '/api', provider: 'zai-api' }, { model: 'glm', lane: 'fast', reason: 'r' }, [{ role: 'user', content: 'hi' }], { tools: [BARE_TOOL] });
    const tools = (captured!.body.tools as Array<Record<string, unknown>>)[0];
    expect(tools.type).toBe('function');
    expect((tools.function as { name: string }).name).toBe('get_workspace_state');
    expect(captured!.body.tool_choice).toBe('auto');
  });

  it('AGENT-UNIT-022: thinking is disabled by default for z.ai and opt-in via reasoning — compose stays fast', async () => {
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return jsonOk({ model: 'm', choices: [{ message: { content: 'ok' } }] });
    }));
    const decision = { model: 'glm', lane: 'fast' as const, reason: 'r' };
    await chat({ apiBase: '/api', provider: 'zai-api' }, decision, [{ role: 'user', content: 'a' }]);
    await chat({ apiBase: '/api', provider: 'zai-api' }, decision, [{ role: 'user', content: 'b' }], { reasoning: 'enable' });
    await chat({ apiBase: '/api', provider: 'fireworks' }, decision, [{ role: 'user', content: 'c' }], { reasoning: 'enable' });
    expect((bodies[0].thinking as { type: string }).type).toBe('disabled');
    expect((bodies[1].thinking as { type: string }).type).toBe('enabled');
    expect(bodies[2].thinking).toBeUndefined(); // non-zai providers never carry the field
  });

  it('AGENT-UNIT-023: upstream tool_call ids round-trip into outcome.toolCalls for protocol-correct turn 2', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonOk({
      model: 'glm',
      choices: [{ message: { content: '', tool_calls: [{ id: 'call_upstream_9', function: { name: 'update_tasks', arguments: '{"op":"add"}' } }] } }],
    })));
    const out = await chat({ apiBase: '/api', provider: 'zai-api' }, { model: 'glm', lane: 'fast', reason: 'r' }, [{ role: 'user', content: 'x' }]);
    expect(out.toolCalls?.[0].id).toBe('call_upstream_9');
    expect(out.toolCalls?.[0].name).toBe('update_tasks');
    expect(out.toolCalls?.[0].arguments).toBe('{"op":"add"}');
  });
});