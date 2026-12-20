import { describe, expect, it } from 'vitest';
import { decide } from '@eagle/intelligence-router';
import type { ModelRequest } from '@eagle/contracts';

const REQ: ModelRequest = { taskType: 'compose_ui', complexity: 'medium', requiresVision: false, requiresTools: false, inputTokenBudget: 1000, outputTokenBudget: 1000, sessionId: 't' };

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
  it('provider-aware lanes: z.ai slots route to GLM-5.x, never Fireworks ids', () => {
    const zai = decide(REQ, undefined, 'zai-coding');
    expect(zai.model).toMatch(/^glm-5/);
    expect(decide({ ...REQ, taskType: 'repair' }, undefined, 'zai-coding').model).toBe('glm-5.4');
    // GLM-first (20 Dec 2026): the small model composes; only repair / verification escalate to the full GLM 5.3
    expect(decide(REQ, undefined, 'fireworks').model).toBe('glm-5p3-flash');
    expect(decide({ ...REQ, taskType: 'repair' }, undefined, 'server').model).toBe('glm-5p3');
    expect(decide({ ...REQ, complexity: 'low' }, undefined, 'nexus').model).toBe('glm-5p3-flash');
    expect(decide({ ...REQ, requiresVision: true }, undefined, 'server').model).toBe('glm-5p3');
  });
  it('vision requests escalate to the strongest lane model', () => {
    expect(decide({ ...REQ, requiresVision: true }, undefined, 'zai-coding').model).toBe('glm-5.4');
  });
  it('ROUTER-05: open-weight only — no Fireworks "auto" alias on any lane; every lane model is in the proxy allowlist', () => {
    // mirrors ALLOWED_MODELS in apps/api/src/server.js — the competition's open-weight set
    const OPEN_WEIGHT = new Set(['deepseek-v4p1-flash-1214', 'glm-5p3-flash', 'glm-5p3', 'glm-latest']);
    for (const provider of ['fireworks', 'nexus', 'server'] as const) {
      for (const req of [REQ, { ...REQ, requiresVision: true }, { ...REQ, complexity: 'high' as const, taskType: 'repair' as const }, { ...REQ, complexity: 'low' as const }]) {
        const d = decide(req, undefined, provider);
        expect(d.model, `${provider}/${d.lane}`).not.toBe('auto');
        expect(OPEN_WEIGHT.has(d.model), `${provider}/${d.lane} → ${d.model}`).toBe(true);
      }
    }
  });
});
