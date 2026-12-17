/**
 * Phase 6 — speech-to-text through the hardened proxy (/fw/v1/audio/
 * transcriptions). Server-held or BYOK key; honest E_UNAVAILABLE when the
 * deployment has no key. Real timestamps when the provider returns them.
 */
export interface TranscriptResult {
  text: string;
  servedBy: string;
}

export async function transcribeAudio(file: File, apiBase: string): Promise<TranscriptResult> {
  const form = new FormData();
  form.append('file', file, file.name || 'audio.wav');
  form.append('model', 'whisper-v3');
  const res = await fetch(`${apiBase}/fw/v1/audio/transcriptions`, { method: 'POST', body: form });
  if (res.status === 503) throw new Error('speech-to-text not configured on this deployment (E_UNAVAILABLE)');
  if (res.status === 413) throw new Error('audio exceeds the 25MB proxy cap');
  if (!res.ok) throw new Error(`transcription failed ${res.status}`);
  const json = (await res.json()) as { text?: string; model?: string };
  return { text: json.text ?? '', servedBy: json.model ?? 'gateway' };
}
