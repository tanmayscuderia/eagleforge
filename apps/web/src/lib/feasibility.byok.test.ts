import { describe, it, expect } from 'vitest';
import { byokCredentials, fwUsableProvider } from './feasibility';

describe('KEY-UNIT: BYOK-first credentials — the browser key serves the user\'s calls; the env key is only the proxy fallback', () => {
  it('KEY-UNIT-01: a Fireworks key on a Fireworks-usable slot travels as the STT bearer — executor nodes and capability calls bill the user, never the env key', () => {
    const key = 'fw_user_key_0123456789abcdef';
    expect(byokCredentials({ apiBase: '/eagleforge/api', provider: 'fireworks', fireworksKey: key })).toEqual({ apiBase: '/eagleforge/api', eagleGatewayUrl: '/eagleforge/api/eagle', sttKey: key });
    for (const provider of ['nexus', 'server']) expect(byokCredentials({ apiBase: '/eagleforge/api', provider, fireworksKey: key }).sttKey).toBe(key);
  });

  it('KEY-UNIT-02: without a browser key nothing travels — the proxy resolves its own key (server fallback); the gateway url still does', () => {
    expect(byokCredentials({ apiBase: '/x/api', provider: 'fireworks' })).toEqual({ apiBase: '/x/api', eagleGatewayUrl: '/x/api/eagle' });
    expect('sttKey' in byokCredentials({ apiBase: '/x/api', provider: 'server' })).toBe(false);
  });

  it('KEY-UNIT-03: a z.ai bearer never travels to /fw/* — the active slot decides which upstream a key may reach', () => {
    for (const provider of ['zai-coding', 'zai-api']) {
      expect(fwUsableProvider(provider)).toBe(false);
      expect(byokCredentials({ apiBase: '/x/api', provider, fireworksKey: 'abcd1234efgh5678.secret.part-09' }).sttKey).toBeUndefined();
    }
  });
});
