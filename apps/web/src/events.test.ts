import { describe, expect, it } from 'vitest';
import { events } from './lib/events';

const ctx = { workspaceId: 'ws-test', sessionId: 'sess-test', inputVersion: 3, workspaceRevision: 7 };

describe('EagleEvent bus (Phase 2)', () => {
  it('correlates a run: every emit carries the active correlationId until a new one opens', () => {
    const c1 = events.newCorrelation();
    const a = events.emit('dataset.loaded', ctx, { rows: 12 }, 'kernel');
    const b = events.emit('workspace.committed', ctx, { ms: 42 }, 'kernel');
    expect(a.correlationId).toBe(c1);
    expect(b.correlationId).toBe(c1);
    expect(c1).toMatch(/[0-9a-f-]{36}/);
    const c2 = events.newCorrelation();
    expect(c2).not.toBe(c1);
    const c = events.emit('ui.action.invoked', ctx, { type: 'input.update' }, 'user');
    expect(c.correlationId).toBe(c2);
  });

  it('emits a full honest envelope — id, timestamp, ctx, origin, payload', () => {
    const ev = events.emit('model.plan.proposed', ctx, { model: 'glm-mock', nodes: 4 }, 'kernel');
    expect(ev.id).toMatch(/[0-9a-f-]{36}/);
    expect(ev.type).toBe('model.plan.proposed');
    expect(ev.workspaceId).toBe('ws-test');
    expect(ev.sessionId).toBe('sess-test');
    expect(ev.inputVersion).toBe(3);
    expect(ev.workspaceRevision).toBe(7);
    expect(ev.origin).toBe('kernel');
    expect(ev.payload).toEqual({ model: 'glm-mock', nodes: 4 });
    expect(new Date(ev.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('keeps a bounded ring — newest first, capped at 200', () => {
    events.newCorrelation();
    for (let i = 0; i < 230; i++) events.emit('job.progress', ctx, { i });
    const log = events.log();
    expect(log.length).toBe(200);
    expect(log[0].payload).toEqual({ i: 229 });
    expect(log[1].payload).toEqual({ i: 228 });
  });
});
