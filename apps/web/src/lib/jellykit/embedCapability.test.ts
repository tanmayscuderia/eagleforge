import { describe, expect, it, vi, afterEach } from 'vitest';
import { kitEmbedCap } from './embedCapability';
import { resetKitAvailabilityForTests } from './kitEmbed';
import type { CapabilityManifest } from '@eagle/contracts';

/**
 * KIT-EMB-01 (unit): the kit embed capability enforces the allowlist honestly —
 * it resolves tool ids only through the registry's kitEmbed field (written by
 * the JIT from the bundled catalog), and it refuses to pretend when the
 * EagleKit app export is not deployed beside this build. Coded errors only;
 * never a fabricated result.
 */

const noopResolve = () => null;

function makeCap(get: (id: string) => CapabilityManifest | undefined): CapabilityManifest {
  return kitEmbedCap(get, noopResolve);
}

const ctx = { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' };

const cagrManifest: CapabilityManifest = {
  id: 'jellykit.calc.cagr',
  version: '0.2.0',
  description: 'CAGR calculator',
  category: 'data',
  tags: ['jellykit', 'headless'],
  inputSchema: { type: 'object' },
  outputSchema: { type: 'object' },
  accepts: ['*'],
  produces: ['*'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 15000,
  kitEmbed: { category: 'calc', slug: 'cagr' },
  async execute() {
    return {};
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
  resetKitAvailabilityForTests();
});

// A realistic registry lookup: only the exact id returns its own manifest.
function registryOf(...manifests: CapabilityManifest[]) {
  const byId = new Map(manifests.map((m) => [m.id, m]));
  return (id: string) => byId.get(id);
}

describe('jellykit embed capability', () => {
  it('KIT-EMB-01: refuses ids that are not in the allowlist (E_KIT_UNKNOWN)', async () => {
    const cap = makeCap(registryOf());
    await expect(cap.execute({ toolId: 'jellykit.calc.cagr' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_UNKNOWN' });
  });

  it('KIT-EMB-01: refuses an id that resolves to a manifest naming a different tool (E_KIT_UNKNOWN)', async () => {
    // Even a broken lookup that answers the wrong manifest must not run it.
    const cap = makeCap(() => cagrManifest);
    await expect(cap.execute({ toolId: 'eagle.data.query.v1' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_UNKNOWN' });
  });

  it('KIT-EMB-01: refuses allowlisted tools whose manifest carries no kitEmbed page (E_KIT_UNKNOWN)', async () => {
    const noEmbed = { ...cagrManifest, kitEmbed: undefined };
    const cap = makeCap(registryOf(noEmbed));
    await expect(cap.execute({ toolId: 'jellykit.calc.cagr' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_UNKNOWN' });
  });

  it('KIT-EMB-01: an allowlisted id still fails honestly when the kit app export is absent (E_KIT_ABSENT)', async () => {
    resetKitAvailabilityForTests();
    const fetchMock = vi.fn(async () => ({ ok: false, status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    const cap = makeCap(registryOf(cagrManifest));
    await expect(cap.execute({ toolId: 'jellykit.calc.cagr' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_ABSENT' });
    // the availability probe is exactly one fetch to the kit app root
    expect(fetchMock.mock.calls.length).toBe(1);
  });

  it('KIT-EMB-01: availability is cached — a second run does not re-probe', async () => {
    resetKitAvailabilityForTests();
    const fetchMock = vi.fn(async () => ({ ok: false, status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    const cap = makeCap(registryOf(cagrManifest));
    await expect(cap.execute({ toolId: 'jellykit.calc.cagr' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_ABSENT' });
    await expect(cap.execute({ toolId: 'jellykit.calc.cagr' }, ctx)).rejects.toMatchObject({ code: 'E_KIT_ABSENT' });
    expect(fetchMock.mock.calls.length).toBe(1);
  });
});
