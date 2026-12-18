/**
 * Audio + video + search capabilities — local (WebAudio/canvas) and
 * gateway-backed (search via apps/api → eagle engine MCP).
 *
 * File-consuming caps accept BOTH surfaces: `file` (DAG/studio literal) or
 * `fileRef` (agent path, resolved through the app's ingested-media registry
 * via lib/fileResolver). The named exports are file-only instances kept for
 * direct studio use; App registers the resolver factories so the agent can
 * call them with `fileRef: 'active'`.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { decodeAudio, encodeWavSegment, peaks, inspectVideo } from './media';
import { resolveMediaFile, fileOrRefSchema, type FileResolver } from './fileResolver';

function makeAudioTrimCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'jellykit.audio.trim.v1',
    version: '0.1.0',
    description: 'Trim an audio file (start/end seconds) with optional gain and linear fade. WebAudio DSP, fully local. Returns a WAV artifact.',
    category: 'media',
    tags: ['audio', 'trim', 'cut', 'fade', 'gain', 'wav', 'editing'],
    inputSchema: { type: 'object', properties: { ...((fileOrRefSchema().properties ?? {}) as Record<string, unknown>), startSec: { type: 'number' }, endSec: { type: 'number' }, gain: { type: 'number' }, fadeSec: { type: 'number' } } },
    outputSchema: { type: 'object', required: ['wavUrl', 'bytes'], properties: { wavUrl: { type: 'string' }, bytes: { type: 'number' } } },
    accepts: ['audio/*'],
    produces: ['audio/wav'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: false,
    effects: 'none',
    timeoutMs: 30000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      const { startSec, endSec, gain, fadeSec } = input as { startSec?: number; endSec?: number; gain?: number; fadeSec?: number };
      const { buffer } = await decodeAudio(file);
      return encodeWavSegment(buffer, { startSec, endSec, gain, fadeSec });
    },
    async validate(output) {
      const r = validateAgainstSchema(output, { type: 'object', required: ['wavUrl', 'bytes'] }, 'audio.trim.check');
      return { valid: r.valid && (output as { bytes: number }).bytes > 44, validator: 'audio.trim.check' };
    },
  };
}

function makeAudioAnalysisCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'jellykit.audio.analyze.v1',
    version: '0.1.0',
    description: 'Analyze audio: duration, channels, sample rate and a 200-bucket peak envelope for waveform rendering. Local — opus/ogg decode in-browser.',
    category: 'media',
    tags: ['audio', 'waveform', 'analyze', 'peaks', 'envelope'],
    inputSchema: fileOrRefSchema(),
    outputSchema: { type: 'object', required: ['peaks', 'meta'], properties: { peaks: { type: 'array' }, meta: { type: 'object' } } },
    accepts: ['audio/*'],
    produces: ['waveform'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: false,
    effects: 'none',
    timeoutMs: 30000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      const { buffer, meta } = await decodeAudio(file);
      return { peaks: peaks(buffer), meta };
    },
    async validate(output) {
      const p = (output as { peaks: unknown[] }).peaks;
      return { valid: Array.isArray(p) && p.length > 0, validator: 'audio.analyze.check' };
    },
  };
}

function makeVideoInspectCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.media.video.inspect.v1',
    version: '0.1.0',
    description: 'Inspect a video locally: duration, resolution, byte size and a 6-shot thumbnail strip via seek-and-draw.',
    category: 'media',
    tags: ['video', 'inspect', 'thumbnails', 'metadata', 'media'],
    inputSchema: { type: 'object', properties: { ...((fileOrRefSchema().properties ?? {}) as Record<string, unknown>), shots: { type: 'number' } } },
    outputSchema: { type: 'object', required: ['durationSec', 'thumbnails'], properties: { durationSec: { type: 'number' }, thumbnails: { type: 'array' } } },
    accepts: ['video/*'],
    produces: ['video-inspection'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: false,
    effects: 'none',
    timeoutMs: 60000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      const shots = (input as { shots?: number }).shots ?? 6;
      return inspectVideo(file, shots);
    },
    async validate(output) {
      const t = (output as { thumbnails: unknown[] }).thumbnails;
      return { valid: Array.isArray(t) && t.length > 0, validator: 'video.inspect.check' };
    },
  };
}

/** Studio/DAG instances — direct `file` literal use (runClip, buildMedia…). */
export const audioTrimCap = makeAudioTrimCap(() => null);
export const audioAnalysisCap = makeAudioAnalysisCap(() => null);
export const videoInspectCap = makeVideoInspectCap(() => null);

/** Agent instances — resolve `fileRef` against the app's ingested media. */
export const agentAudioCaps = (resolveFile: FileResolver): CapabilityManifest[] => [
  makeAudioTrimCap(resolveFile),
  makeAudioAnalysisCap(resolveFile),
  makeVideoInspectCap(resolveFile),
];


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
