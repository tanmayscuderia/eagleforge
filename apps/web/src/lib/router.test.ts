import { describe, expect, it } from 'vitest';
import { decide } from '@eagle/intelligence-router';

const REQ = { taskType: 'compose_ui', complexity: 'medium', requiresVision: false, requiresTools: false, inputTokenBudget: 1000, outputTokenBudget: 1000, sessionId: 't' } as never;

describe('decide — Model Access hub overrides', () => {
  it('pinned model wins over lane routing (lane: user)', () => {
    const d = decide(REQ, 'glm-4.6');
    expect(d.model).toBe('glm-4.6');
    expect(d.lane).toBe('user');
  });
  it('without a pin, deterministic lanes still apply', () => {
    expect(decide(REQ).model).not.toBe('glm-4.6');
    expect(decide(REQ).lane).not.toBe('user');
  });
});
