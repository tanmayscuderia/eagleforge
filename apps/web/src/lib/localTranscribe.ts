/**
 * `eagle.audio.transcribe.local.v1` — KEYLESS speech-to-text: whisper-tiny
 * (quantized ONNX) running IN THIS BROWSER via transformers.js. This is the
 * honest answer to "transcribe it" when no STT key exists anywhere:
 *   • opus/ogg/mp3/wav decode through WebAudio (decodeAudioData) → 16 kHz
 *     mono via OfflineAudioContext resample
 *   • weights stream from the pinned HF revision on first use (~60 MB,
 *     cached by the browser afterwards) — WE pinned the revision in code;
 *     the model never supplies URLs (untrusted-data doctrine holds)
 *   • bytes never leave the device; fully offline after the first download
 * Honest limits: quality < whisper-v3, 10-minute cap, first run is heavy.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { decodeAudio } from './media';
import { resolveMediaFile, fileOrRefSchema, type FileResolver } from './fileResolver';

const MAX_AUDIO_SEC = 600;
const PINNED_MODEL = 'Xenova/whisper-tiny';

type AsrPipeline = (audio: Float32Array, opts?: Record<string, unknown>) => Promise<{ text: string }>;
let pipelinePromise: Promise<AsrPipeline> | null = null;

async function loadPipeline(): Promise<AsrPipeline> {
  pipelinePromise ??= (async () => {
    const tf = await import('@huggingface/transformers');
    tf.env.allowLocalModels = false;
    const pipe = await tf.pipeline('automatic-speech-recognition', PINNED_MODEL, { dtype: 'q8' });
    return (audio, opts) => pipe(audio as never, opts as never) as unknown as Promise<{ text: string }>;
  })();
  return pipelinePromise;
}

/** Decode any browser-supported container (incl. opus/ogg) → 16 kHz mono PCM. */
async function toMono16k(file: File): Promise<Float32Array> {
  const { buffer } = await decodeAudio(file);
  if (buffer.duration > MAX_AUDIO_SEC) {
    throw Object.assign(new Error(`audio is ${Math.round(buffer.duration)}s — the local transcriber caps at ${MAX_AUDIO_SEC}s (E_TOO_LONG); trim it first or use eagle.audio.transcribe.v1`), { code: 'E_TOO_LONG', recoverable: true });
  }
  const RATE = 16000;
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(buffer.duration * RATE)), RATE);
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start();
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0).slice();
}

export function makeLocalTranscribeCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.audio.transcribe.local.v1',
    version: '0.1.0',
    description: 'Transcribe audio LOCALLY (whisper-tiny quantized runs in this browser — no key, offline after first use, opus/ogg/mp3/wav). Slower and smaller than whisper-v3; 10-minute cap. Heavy: streams ~60 MB of model weights on first use.',
    category: 'media',
    tags: ['audio', 'speech', 'transcribe', 'stt', 'whisper', 'local', 'offline', 'opus', 'subtitle', 'caption'],
    inputSchema: fileOrRefSchema(),
    outputSchema: { type: 'object', required: ['text', 'servedBy'], properties: { text: { type: 'string' }, servedBy: { type: 'string' } } },
    accepts: ['audio/*'],
    produces: ['transcript'],
    executionTarget: 'browser-main',
    deterministic: false,
    cacheable: true,
    effects: 'none',
    timeoutMs: 300000,
    async execute(input) {
      const file = resolveMediaFile(input as { file?: unknown; fileRef?: unknown }, resolveFile);
      let asr: AsrPipeline;
      try {
        asr = await loadPipeline();
      } catch (e) {
        throw Object.assign(new Error(`local speech-to-text engine failed to load in this browser (${String((e as Error).message).slice(0, 120)}) (E_LOCAL_STT_UNAVAILABLE)`), { code: 'E_LOCAL_STT_UNAVAILABLE', recoverable: false });
      }
      const audio = await toMono16k(file);
      const out = await asr(audio, { chunk_length_s: 30, stride_length_s: 5 });
      return { text: (out.text ?? '').trim(), servedBy: 'whisper-tiny (local, in-browser)' };
    },
    async validate(output) {
      const r = validateAgainstSchema(output, { type: 'object', required: ['text', 'servedBy'] }, 'audio.transcribe.local.check');
      return { valid: r.valid && typeof (output as { text?: string }).text === 'string', validator: 'audio.transcribe.local.check' };
    },
  };
}
