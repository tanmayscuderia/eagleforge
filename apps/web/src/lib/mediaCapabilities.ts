/**
 * Audio + video + search capabilities — local (WebAudio/canvas) and
 * gateway-backed (search via apps/api → eagle engine MCP).
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { decodeAudio, encodeWavSegment, peaks, inspectVideo } from './media';

function fileInputSchema(): Record<string, unknown> {
  return { type: 'object', required: ['file'], properties: { file: { type: 'object' } } };
}

export const audioTrimCap: CapabilityManifest = {
  id: 'jellykit.audio.trim.v1',
  version: '0.1.0',
  description: 'Trim an audio file (start/end seconds) with optional gain and linear fade. WebAudio DSP, fully local. Returns a WAV artifact.',
  category: 'media',
  tags: ['audio', 'trim', 'cut', 'fade', 'gain', 'wav', 'editing'],
  inputSchema: { type: 'object', required: ['file'], properties: { file: { type: 'object' }, startSec: { type: 'number' }, endSec: { type: 'number' }, gain: { type: 'number' }, fadeSec: { type: 'number' } } },
  outputSchema: { type: 'object', required: ['wavUrl', 'bytes'], properties: { wavUrl: { type: 'string' }, bytes: { type: 'number' } } },
  accepts: ['audio/*'],
  produces: ['audio/wav'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: false,
  effects: 'none',
  timeoutMs: 30000,
  async execute(input) {
    const { file, ...opts } = input as { file: File; startSec?: number; endSec?: number; gain?: number; fadeSec?: number };
    const { buffer } = await decodeAudio(file);
    return encodeWavSegment(buffer, opts);
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['wavUrl', 'bytes'] }, 'audio.trim.check');
    return { valid: r.valid && (output as { bytes: number }).bytes > 44, validator: 'audio.trim.check' };
  },
};

export const audioAnalysisCap: CapabilityManifest = {
  id: 'jellykit.audio.analyze.v1',
  version: '0.1.0',
  description: 'Analyze audio: duration, channels, sample rate and a 200-bucket peak envelope for waveform rendering. Local.',
  category: 'media',
  tags: ['audio', 'waveform', 'analyze', 'peaks', 'envelope'],
  inputSchema: fileInputSchema(),
  outputSchema: { type: 'object', required: ['peaks', 'meta'], properties: { peaks: { type: 'array' }, meta: { type: 'object' } } },
  accepts: ['audio/*'],
  produces: ['waveform'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: false,
  effects: 'none',
  timeoutMs: 30000,
  async execute(input) {
    const { file } = input as { file: File };
    const { buffer, meta } = await decodeAudio(file);
    return { peaks: peaks(buffer), meta };
  },
  async validate(output) {
    const p = (output as { peaks: unknown[] }).peaks;
    return { valid: Array.isArray(p) && p.length > 0, validator: 'audio.analyze.check' };
  },
};

export const videoInspectCap: CapabilityManifest = {
  id: 'eagle.media.video.inspect.v1',
  version: '0.1.0',
  description: 'Inspect a video locally: duration, resolution, byte size and a 6-shot thumbnail strip via seek-and-draw.',
  category: 'media',
  tags: ['video', 'inspect', 'thumbnails', 'metadata', 'media'],
  inputSchema: { type: 'object', required: ['file'], properties: { file: { type: 'object' }, shots: { type: 'number' } } },
  outputSchema: { type: 'object', required: ['durationSec', 'thumbnails'], properties: { durationSec: { type: 'number' }, thumbnails: { type: 'array' } } },
  accepts: ['video/*'],
  produces: ['video-inspection'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: false,
  effects: 'none',
  timeoutMs: 60000,
  async execute(input) {
    const { file, shots = 6 } = input as { file: File; shots?: number };
    return inspectVideo(file, shots);
  },
  async validate(output) {
    const t = (output as { thumbnails: unknown[] }).thumbnails;
    return { valid: Array.isArray(t) && t.length > 0, validator: 'video.inspect.check' };
  },
};

/** Document search — executes through apps/api → Eagle engine gateway (server-held token). */
export const searchCap: CapabilityManifest = {
  id: 'eagle.search.query.v1',
  version: '0.1.0',
  description: 'Semantic search over indexed documents (Mortar-extracted, Qdrant-backed). Returns evidence records with source references. Requires the Eagle gateway on the deployment.',
  category: 'documents',
  tags: ['search', 'pdf', 'documents', 'evidence', 'retrieval', 'qdrant'],
  inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string' }, topK: { type: 'number' } } },
  outputSchema: { type: 'object', required: ['results'], properties: { results: { type: 'array' } } },
  accepts: ['query'],
  produces: ['evidence'],
  executionTarget: 'server',
  deterministic: false,
  cacheable: false,
  effects: 'none',
  timeoutMs: 30000,
  async execute(input, ctx) {
    const base = ctx.credentials?.apiBase ?? '/eagleforge/api';
    const res = await fetch(`${base}/eagle/v1/search/query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
      signal: ctx.signal,
    });
    if (!res.ok) throw Object.assign(new Error(`search unavailable (${res.status})`), { code: 'E_UNAVAILABLE', recoverable: false });
    return res.json();
  },
  async validate(output) {
    const rows = (output as { results: unknown[] }).results;
    return { valid: Array.isArray(rows), validator: 'search.check' };
  },
};
