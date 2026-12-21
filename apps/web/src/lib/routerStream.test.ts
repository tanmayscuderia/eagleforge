import { describe, it, expect, vi, afterEach } from 'vitest';
import { chat, readStream } from '@eagle/intelligence-router';

/** An SSE body delivered as TWO byte slices — the split lands mid-line on purpose. */
function sse(lines: Array<string | Record<string, unknown>>): Response {
  const body = lines.map((l) => (typeof l === 'string' && l.startsWith(':') ? l : 'data: ' + (typeof l === 'string' ? l : JSON.stringify(l))) + '\n\n').join('');
  const bytes = new TextEncoder().encode(body);
  const cut = Math.floor(bytes.length / 3);
  const stream = new ReadableStream<Uint8Array>({
    start(c) { c.enqueue(bytes.slice(0, cut)); c.enqueue(bytes.slice(cut)); c.close(); },
  });
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}
const chunk = (delta: Record<string, unknown>) => ({ id: 'c', model: 'glm-5p3-flash', object: 'chat.completion.chunk', choices: [{ index: 0, delta }] });
const decision = { model: 'glm-5p3-flash', lane: 'fast' as const, reason: 'r' };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AGENT-UNIT: streamed model turns (the thinking stream)', () => {
  it('AGENT-UNIT-032: readStream surfaces reasoning deltas live and assembles content + usage + served model identically to the buffered path', async () => {
    const deltas: Array<{ reasoning?: string; content?: string }> = [];
    const res = sse([
      chunk({ role: 'assistant' }),
      ': keep-alive', // SSE comment — ignored
      chunk({ reasoning_content: '216' }),
      chunk({ reasoning_content: '.4 * 0.12' }),
      chunk({ content: '25' }),
      chunk({ content: '.97' }),
      { id: 'c', model: 'glm-5p3-flash', choices: [], usage: { prompt_tokens: 11, completion_tokens: 7 } },
      '[DONE]',
    ]);
    const out = await readStream(res, { onDelta: (d) => deltas.push(d) });
    expect(deltas.map((d) => d.reasoning ?? d.content)).toEqual(['216', '.4 * 0.12', '25', '.97']);
    expect(out.data).toBe('25.97');
    expect(out.model).toBe('glm-5p3-flash');
    expect(out.usage).toEqual({ inputTokens: 11, outputTokens: 7 });
    expect(out.toolCalls).toEqual([]);
  });

  it('AGENT-UNIT-033: streamed tool calls assemble index-keyed fragments (id + name first, then argument chunks); `reasoning` is honoured beside `reasoning_content`', async () => {
    const seen: string[] = [];
    const res = sse([
      chunk({ tool_calls: [{ index: 0, id: 'call_a', type: 'function', function: { name: 'query_data', arguments: '' } }] }),
      chunk({ tool_calls: [{ index: 0, function: { arguments: '{"sql":"SEL' } }] }),
      chunk({ tool_calls: [{ index: 0, function: { arguments: 'ECT 1"}' } }] }),
      chunk({ reasoning: 'thinking via the other key' }),
      '[DONE]',
    ]);
    const out = await readStream(res, { onDelta: (d) => { if (d.reasoning) seen.push(d.reasoning); } });
    expect(out.toolCalls).toEqual([{ id: 'call_a', name: 'query_data', arguments: '{"sql":"SELECT 1"}' }]);
    expect(out.data).toBe('');
    expect(seen).toEqual(['thinking via the other key']);
  });

  it('AGENT-UNIT-034: a plain JSON body (an upstream that ignored stream:true, or an E2E mock) still assembles — with one content delta for parity', async () => {
    const deltas: string[] = [];
    const res = new Response(JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'whole' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    const out = await readStream(res, { onDelta: (d) => deltas.push(d.content ?? '') });
    expect(out.data).toBe('whole');
    expect(deltas).toEqual(['whole']);
  });

  it('AGENT-UNIT-035: chat() with stream asks the wire for SSE + usage and returns the identical outcome shape', async () => {
    let captured: Record<string, unknown> = {};
    vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
      captured = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      return sse([chunk({ reasoning_content: 'think' }), chunk({ content: 'answer' }), '[DONE]']);
    }));
    const out = await chat({ apiBase: '/api', provider: 'fireworks' }, decision, [{ role: 'user', content: 'q' }], { stream: true });
    expect(captured.stream).toBe(true);
    expect(captured.stream_options).toEqual({ include_usage: true });
    expect(out.data).toBe('answer');
    expect(out.servedModel).toBe('glm-5p3-flash');
    expect(out.toolCalls).toBeUndefined();
  });

  it('AGENT-UNIT-036: buffered callers are untouched — nothing streams on the wire without opts.stream; z.ai streams without stream_options', async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return new Response(JSON.stringify({ model: 'glm', choices: [{ message: { content: 'ok' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }));
    await chat({ apiBase: '/api', provider: 'fireworks' }, decision, [{ role: 'user', content: 'q' }]);
    expect('stream' in bodies[0]).toBe(false);
    await chat({ apiBase: '/api', provider: 'zai-api' }, { ...decision, model: 'glm-5.3-flash' }, [{ role: 'user', content: 'q' }], { stream: true });
    expect(bodies[1].stream).toBe(true);
    expect('stream_options' in bodies[1]).toBe(false);
  });
});
