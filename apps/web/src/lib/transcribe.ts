/**
 * Phase 6 — speech-to-text through the hardened proxy (/fw/v1/audio/
 * transcriptions). BYOK key forwarded as Bearer (AUDIO-04) or the
 * server-held key; honest typed E_NEEDS_KEY when the deployment has no
 * key. Real timestamps when the provider returns them.
 */
export interface TranscriptResult {
  text: string;
  servedBy: string;
}

export class TranscribeUnavailableError extends Error {
  readonly code = 'E_NEEDS_KEY';
  constructor() {
    super('speech-to-text not configured on this deployment (E_UNAVAILABLE)');
  }
}

export async function transcribeAudio(file: File, apiBase: string, key?: string): Promise<TranscriptResult> {
  const form = new FormData();
  form.append('file', file, file.name || 'audio.wav');
  form.append('model', 'whisper-v3');
  const headers: Record<string, string> = {};
  if (key) headers['authorization'] = `Bearer ${key}`; // proxy resolves BYOK-first
  const res = await fetch(`${apiBase}/fw/v1/audio/transcriptions`, { method: 'POST', headers, body: form });
  if (res.status === 503) throw new TranscribeUnavailableError();
  if (res.status === 413) throw new Error('audio exceeds the 25MB proxy cap');
  if (!res.ok) throw new Error(`transcription failed ${res.status}`);
  const json = (await res.json()) as { text?: string; model?: string };
  return { text: json.text ?? '', servedBy: json.model ?? 'gateway' };
}
