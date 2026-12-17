import type { CapabilityManifest, ExecutionContext } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';

/**
 * Phase 3 — EagleKit meta → real capability manifests.
 *
 * The 845-tool catalog stays retrieval-only (honestly non-executable). This
 * adapter promotes a BUILD-TIME ALLOWLIST of tools we implement ourselves
 * into real local manifests — never model-supplied URLs, never eval'd code.
 */
export const eaglekitImageCompressCap: CapabilityManifest = {
  id: 'jellykit.image.compress.v1',
  version: '0.1.0',
  description: 'Compress or downscale an image in-browser via canvas (WebP/JPEG quality + max width). EagleKit engine, fully local.',
  category: 'media',
  tags: ['image', 'compress', 'resize', 'webp', 'optimize', 'eaglekit'],
  inputSchema: {
    type: 'object',
    required: ['file'],
    properties: {
      file: { type: 'object' },
      quality: { type: 'number' },
      maxWidth: { type: 'number' },
      mime: { type: 'string', enum: ['image/webp', 'image/jpeg'] },
    },
  },
  outputSchema: { type: 'object', required: ['dataUrl', 'bytes', 'originalBytes'], properties: { dataUrl: { type: 'string' }, bytes: { type: 'number' }, originalBytes: { type: 'number' }, width: { type: 'number' }, height: { type: 'number' } } },
  accepts: ['image/*'],
  produces: ['image/webp', 'image/jpeg'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: false,
  effects: 'none',
  timeoutMs: 15000,
  async execute(input) {
    const { file, quality = 0.8, maxWidth, mime = 'image/webp' } = input as {
      file: File;
      quality?: number;
      maxWidth?: number;
      mime?: 'image/webp' | 'image/jpeg';
    };
    const bitmap = await createImageBitmap(file);
    const scale = maxWidth && bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const g = canvas.getContext('2d');
    if (!g) throw new Error('canvas unavailable');
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const dataUrl = canvas.toDataURL(mime, Math.min(1, Math.max(0.1, quality)));
    const bytes = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
    return { dataUrl, bytes, originalBytes: file.size, width: canvas.width, height: canvas.height };
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['dataUrl', 'bytes', 'originalBytes'] }, 'image.compress.check');
    const ok = r.valid && (output as { bytes: number }).bytes > 0;
    return { valid: ok, validator: 'image.compress.check' };
  },
};

/**
 * Mortar gateway adapter (Phase 3) — lists the Eagle engine's capabilities
 * through the token-gated /eagle path. Honest E_UNAVAILABLE when the gateway
 * is not configured on the deployment.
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