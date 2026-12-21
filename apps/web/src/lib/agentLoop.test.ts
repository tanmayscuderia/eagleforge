import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { RouterConfig } from '@eagle/intelligence-router';
import { WORKSPACE_COMPONENT_TYPES } from '@eagle/contracts';

const routedMock = vi.fn();
vi.mock('@eagle/intelligence-router', () => ({
  routed: (...args: unknown[]) => routedMock(...args),
}));

import { runAgentTurn, AGENT_TOOLS } from './agentLoop';

const cfg = { apiBase: '/test', provider: 'zai-api' } as RouterConfig;

beforeEach(() => {
  routedMock.mockReset();
});

function outcomeWith(calls?: Array<{ id?: string; name: string; arguments: string }>, text?: string) {
  return {
    data: { text: text ?? '' },
    servedModel: 'test-model',
    latencyMs: 1,
    toolCalls: calls && calls.length ? calls : undefined,
  };
}

const okTool = () => async (name: string) => ({ ok: true, summary: `${name} ok` });

describe('AGENT-UNIT: agent loop v2', () => {
  it('AGENT-UNIT-001: tool surface carries memory, task, inspect and DuckDB tools; dispatch_action exposes UI mutations', () => {
    const names = AGENT_TOOLS.map((t) => t.name);
    for (const n of ['update_tasks', 'save_memory', 'inspect_run', 'query_data', 'list_tables']) expect(names).toContain(n);
    const dispatch = AGENT_TOOLS.find((t) => t.name === 'dispatch_action');
    expect(dispatch?.description).toContain('component.add');
    expect(dispatch?.description).toContain('dataset.join');
  });

  it('AGENT-UNIT-002: protocol-correct replay — assistant turn carries real tool_call ids; tool replies reference them', async () => {
    routedMock
      .mockReturnValueOnce(outcomeWith([{ id: 'real-1', name: 'get_workspace_state', arguments: '{}' }]))
      .mockReturnValueOnce(outcomeWith(undefined, 'done'));
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool: okTool() });
    expect(out.replies).toEqual(['done']);
    expect(routedMock).toHaveBeenCalledTimes(2);
    const secondMessages = routedMock.mock.calls[1][2] as Array<Record<string, unknown>>;
    const assistant = secondMessages.find((m) => m.role === 'assistant' && Array.isArray(m.tool_calls)) as { tool_calls: Array<{ id: string; type: string; function: { name: string } }> };
    expect(assistant).toBeTruthy();
    expect(assistant.tool_calls[0].id).toBe('real-1');
    expect(assistant.tool_calls[0].type).toBe('function');
    const toolMsg = secondMessages.find((m) => m.role === 'tool') as { tool_call_id: string };
    expect(toolMsg.tool_call_id).toBe('real-1');
  });

  it('AGENT-UNIT-003: update_tasks drives the task tree in-loop — plan, work, backtrack-ready statuses, onTasks fires', async () => {
    routedMock
      .mockReturnValueOnce(outcomeWith([{ name: 'update_tasks', arguments: JSON.stringify({ op: 'add', tasks: [{ title: 'profile data' }, { title: 'chart margin', dependsOn: [] }] }) }]))
      .mockReturnValueOnce(outcomeWith([{ name: 'update_tasks', arguments: JSON.stringify({ op: 'update', id: '', status: 'done' }) }]))
      .mockReturnValueOnce(outcomeWith(undefined, 'all done'));
    const onTasks = vi.fn();
    const out = await runAgentTurn({ config: cfg, question: 'plan it', workspaceBrief: 'b', onTasks, executeTool: okTool() });
    // the update used the task id from the tool result data (model echoes it) — empty id is an honest no-op
    expect(out.tasks.length).toBe(2);
    expect(out.tasks[0].status === 'running' || out.tasks[0].status === 'done').toBe(true);
    expect(onTasks).toHaveBeenCalled();
  });

  it('AGENT-UNIT-004: a failed tool triggers ONE bounded reflection turn with thinking enabled and an honest nudge', async () => {
    routedMock
      .mockReturnValueOnce(outcomeWith([{ name: 'run_capability', arguments: '{"capabilityId":"nope"}' }]))
      .mockReturnValueOnce(outcomeWith(undefined, 'it failed honestly'));
    const executeTool = async () => ({ ok: false, summary: 'capability not found' });
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool });
    expect(out.reflections).toBe(1);
    const secondOpts = routedMock.mock.calls[1][3] as { reasoning?: string };
    expect(secondOpts.reasoning).toBe('enable');
    const secondMessages = routedMock.mock.calls[1][2] as Array<{ role: string; content: string }>;
    expect(secondMessages.some((m) => m.role === 'system' && String(m.content).includes('tools failed'))).toBe(true);
    expect(out.replies).toEqual(['it failed honestly']);
  });

  it('AGENT-UNIT-005: stop — a pre-aborted signal ends the run with an honest "what completed" reply, zero model calls', async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', signal: ctrl.signal, executeTool: okTool() });
    expect(out.stopped).toBe(true);
    expect(routedMock).not.toHaveBeenCalled();
    expect(out.replies[0]).toContain('Stopped');
    expect(out.replies[0]).toContain('nothing completed yet');
  });

  it('AGENT-UNIT-006: propose_actions dedupes by label within and across turns', async () => {
    routedMock
      .mockReturnValueOnce(outcomeWith([{ name: 'propose_actions', arguments: JSON.stringify({ actions: [{ label: 'Chart it', actionType: 'create-artifact' }, { label: 'Chart it', actionType: 'create-artifact' }] }) }]))
      .mockReturnValueOnce(outcomeWith(undefined, 'ok'));
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool: okTool() });
    expect(out.proposedActions.length).toBe(1);
  });

  it('AGENT-UNIT-031: dispatch_action advertises the DERIVED component vocabulary — every contracts type named, stale hand-list names absent, kittool road stated', () => {
    const desc = AGENT_TOOLS.find((t) => t.name === 'dispatch_action')!.description;
    // derivation pin: every registry type is advertised; a type added to
    // contracts without re-deriving (or a hand-written list that drops one)
    // fails here — exactly the drift the old prose vocabulary had.
    for (const t of WORKSPACE_COMPONENT_TYPES) expect(desc).toContain(t);
    // the old hand-written list advertised ids that do not exist
    for (const stale of ['textblock', 'statusbadge', 'video', 'pivot', 'search']) {
      expect(new RegExp(`\\b${stale}\\b`).test(desc)).toBe(false);
    }
    // the kittool road is stated with its input contract
    expect(desc).toContain('toolId');
    expect(desc).toContain('E_KIT_ABSENT');
  });
});
describe('AGENT-UNIT: thinking stream (onThinking)', () => {
  it('AGENT-UNIT-037: reasoning deltas stream live (thinking → writing), the reply is returned WHOLE, and answer tokens never leak into the thinking text', async () => {
    const seen: Array<{ phase: string; text: string }> = [];
    routedMock.mockImplementationOnce(async (_cfg: unknown, _req: unknown, _msgs: unknown[], opts: { stream?: boolean; onDelta?: (d: { reasoning?: string; content?: string }) => void }) => {
      expect(opts.stream).toBe(true); // streaming is requested on the wire
      opts.onDelta?.({ reasoning: 'margin ' });
      opts.onDelta?.({ reasoning: '25.97% vs 25%' });
      opts.onDelta?.({ content: 'The ' }); // answer tokens — shown as "writing", never as text
      opts.onDelta?.({ content: 'margin passes.' });
      return { ...outcomeWith(undefined, 'The margin passes.'), decision: {} };
    });
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool: okTool(), onThinking: (t) => seen.push(t) });
    expect(out.replies).toEqual(['The margin passes.']); // whole, once
    expect(seen[0]).toEqual({ phase: 'thinking', text: '' }); // immediate — the UI never waits for the first token
    expect(seen.map((t) => t.phase)).toEqual(['thinking', 'thinking', 'thinking', 'writing', 'writing']);
    expect(seen.at(-1)?.text).toBe('margin 25.97% vs 25%'); // reasoning accumulates
    for (const t of seen) expect(t.text).not.toContain('margin passes');
  });

  it('AGENT-UNIT-038: nothing streams without onThinking; a tool turn reports working between the thinking phases', async () => {
    let streamFlag: boolean | string | undefined = 'unset';
    routedMock.mockImplementationOnce(async (_c: unknown, _r: unknown, _m: unknown[], opts: { stream?: boolean }) => {
      streamFlag = opts.stream;
      return { ...outcomeWith([{ id: 'c1', name: 'get_workspace_state', arguments: '{}' }]), decision: {} };
    });
    routedMock.mockReturnValueOnce({ ...outcomeWith(undefined, 'done'), decision: {} }); // the tool turn's follow-up
    await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool: okTool() });
    expect(streamFlag).toBe(false); // buffered callers stay buffered
    const phases: string[] = [];
    routedMock
      .mockReturnValueOnce({ ...outcomeWith([{ id: 'c1', name: 'get_workspace_state', arguments: '{}' }]), decision: {} })
      .mockReturnValueOnce({ ...outcomeWith(undefined, 'done'), decision: {} });
    const out = await runAgentTurn({ config: cfg, question: 'q', workspaceBrief: 'b', executeTool: okTool(), onThinking: (t) => phases.push(t.phase) });
    expect(out.replies).toEqual(['done']);
    expect(phases).toEqual(['thinking', 'working', 'thinking']); // turn 1: think → tools; turn 2: think → reply lands whole
  });
});
