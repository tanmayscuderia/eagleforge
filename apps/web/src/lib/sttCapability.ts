/**
 * App-level capabilities that were previously reachable ONLY through UI
 * chips — now real registry manifests so the agent's `run_capability` (and
 * the DAG executor) reach the exact same code paths the studio uses.
 *
 * STT is the incident fix: `eagle.audio.transcribe.v1` declares
 * `requires: 'fireworks-key'`, so the action-space compiler reports
 * needs-a-Fireworks-key honestly when only a z.ai key is connected — the
 * execute() itself throws typed E_NEEDS_KEY, never a fake result.
 *
 * Media files reach capabilities through a file resolver (the model cannot
 * construct a File) — the app registers the ACTIVE media and resolves
 * `fileRef` against it (default: the active file).
 */
import type { CapabilityManifest, ExecutionContext } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { decodeAudio } from './media';
import { transcribeAudio, TranscribeUnavailableError } from './transcribe';
import { computeSpectrogram } from './spectrogram';
import { speak } from './tts';

export type FileResolver = (ref?: string) => File | null;

export function makeTranscribeCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.audio.transcribe.v1',
    version: '0.1.0',
    description: 'Transcribe the active audio (whisper-v3 through the hardened proxy). Requires a FIREWORKS key — a z.ai key does NOT reach the STT upstream.',
    category: 'media',
    tags: ['audio', 'speech', 'transcribe', 'stt', 'whisper', 'subtitle', 'caption'],
    inputSchema: { type: 'object', properties: { fileRef: { type: 'string', description: 'file reference from get_workspace_state; defaults to the active media' } } },
    outputSchema: { type: 'object', required: ['text', 'servedBy'], properties: { text: { type: 'string' }, servedBy: { type: 'string' } } },
    accepts: ['audio/*'],
    produces: ['transcript'],
    executionTarget: 'browser-main',
    deterministic: false,
    cacheable: true,
    effects: 'none',
    requires: 'fireworks-key',
    timeoutMs: 60000,
    async execute(input, ctx) {
      const file = resolveFile((input as { fileRef?: string }).fileRef);
      if (!file) throw Object.assign(new Error('no audio file is loaded — ingest one first (E_NO_FILE)'), { code: 'E_NO_FILE', recoverable: false });
      const base = ctx?.credentials?.apiBase ?? '/eagleforge/api';
      // BYOK-first: the proxy resolves the server key when absent.
      const sttKey = ctx?.credentials?.sttKey || undefined;
      try {
        return await transcribeAudio(file, base, sttKey);
      } catch (e) {
        if (e instanceof TranscribeUnavailableError) {
          throw Object.assign(
            new Error('speech-to-text needs a FIREWORKS key — connect one in Model Access (a z.ai key does not reach the STT upstream) (E_NEEDS_KEY)'),
            { code: 'E_NEEDS_KEY', recoverable: true },
          );
        }
        throw e;
      }
    },
    async validate(output) {
      const r = validateAgainstSchema(output, { type: 'object', required: ['text', 'servedBy'] }, 'audio.transcribe.check');
      return { valid: r.valid, validator: 'audio.transcribe.check' };
    },
  };
}

export function makeSpectrogramCap(resolveFile: FileResolver): CapabilityManifest {
  return {
    id: 'eagle.audio.spectrogram.v1',
    version: '0.1.0',
    description: 'Spectrogram of the active audio (local radix-2 FFT → canvas heatmap). Fully local — the audio never leaves the device.',
    category: 'media',
    tags: ['audio', 'spectrogram', 'fft', 'frequency', 'analysis'],
    inputSchema: { type: 'object', properties: { fileRef: { type: 'string' }, frames: { type: 'number' } } },
    outputSchema: { type: 'object', required: ['dataUrl', 'frames', 'durationSec'], properties: { dataUrl: { type: 'string' }, frames: { type: 'number' }, durationSec: { type: 'number' } } },
    accepts: ['audio/*'],
    produces: ['image/png'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: true,
    effects: 'none',
    timeoutMs: 30000,
    async execute(input) {
      const file = resolveFile((input as { fileRef?: string }).fileRef);
      if (!file) throw Object.assign(new Error('no audio file is loaded — ingest one first (E_NO_FILE)'), { code: 'E_NO_FILE', recoverable: false });
      const { buffer } = await decodeAudio(file);
      return computeSpectrogram(buffer, { frames: (input as { frames?: number }).frames });
    },
    async validate(output) {
      const r = validateAgainstSchema(output, { type: 'object', required: ['dataUrl'] }, 'audio.spectrogram.check');
      return { valid: r.valid && String((output as { dataUrl?: string }).dataUrl ?? '').startsWith('data:image/png'), validator: 'audio.spectrogram.check' };
    },
  };
}

/** Local speech synthesis (Web Speech API) — honest no-op where unsupported. */
export function makeTtsCap(): CapabilityManifest {
  return {
    id: 'eagle.tts.v1',
    version: '0.1.0',
    description: 'Speak text aloud through the local Web Speech synthesis engine (fully local; honest no-op where unsupported).',
    category: 'media',
    tags: ['audio', 'tts', 'text-to-speech', 'speak', 'voiceover', 'read-aloud'],
    inputSchema: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } },
    outputSchema: { type: 'object', required: ['spoken'], properties: { spoken: { type: 'boolean' } } },
    accepts: ['text'],
    produces: ['speech'],
    executionTarget: 'browser-main',
    deterministic: false,
    cacheable: false,
    effects: 'none',
    timeoutMs: 15000,
    async execute(input) {
      const text = String((input as { text?: string }).text ?? '').trim();
      if (!text) throw Object.assign(new Error('text is required (E_BAD_INPUT)'), { code: 'E_BAD_INPUT', recoverable: true });
      const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
      if (supported) speak(text.slice(0, 2000));
      return { spoken: supported, text: text.slice(0, 200) };
    },
    async validate(output) {
      return { valid: typeof (output as { spoken?: boolean }).spoken === 'boolean', validator: 'tts.check' };
    },
  };
}

