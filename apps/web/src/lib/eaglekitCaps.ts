import type { CapabilityManifest, ExecutionContext } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';

/**
 * Phase 3 — gateway adapters.
 *
 * EagleKit meta → manifests lives in the registry builtins (e.g.
 * `jellykit.image.compress.v1` — canvas-local, `registerBuiltins()`); the
 * 845-tool catalog stays retrieval-only. This module carries the REMOTE
 * side: Mortar gateway adapters through the token-gated /eagle path, honest
 * E_UNAVAILABLE when the gateway is not configured on the deployment.
 */
export const mortarCapabilitiesCap: CapabilityManifest = {
  id: 'eagle.mortar.capabilities.v1',
  version: '0.1.0',
  description: 'List capabilities available on the Eagle engine gateway (Mortar) — OR-Tools, z3, documents, timeseries. Remote, token-gated, labeled.',
  category: 'remote',
  tags: ['mortar', 'gateway', 'capabilities', 'or-tools', 'z3', 'remote'],
  inputSchema: { type: 'object', properties: {} },
  outputSchema: { type: 'object', properties: { capabilities: { type: 'array' } } },
  accepts: [],
  produces: ['application/json'],
  executionTarget: 'mcp',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 10000,
  async execute(input: Record<string, unknown>, ctx: ExecutionContext) {
    const base = ctx.credentials?.eagleGatewayUrl;
    if (!base) throw new Error('Eagle gateway not configured on this deployment (E_UNAVAILABLE)');
    const res = await fetch(`${base}/v1/capabilities`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input ?? {}),
    });
    if (!res.ok) throw new Error(`gateway responded ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object' }, 'mortar.capabilities.check');
    return { valid: r.valid, validator: 'mortar.capabilities.check' };
  },
};