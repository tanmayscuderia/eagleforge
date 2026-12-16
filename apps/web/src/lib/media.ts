/**
 * EagleForge — local audio/video media operations (WebAudio + canvas).
 * Deterministic, fully in-browser. JellyKit-style local processing.
 */

export interface AudioMeta { channels: number; sampleRate: number; durationSec: number }
export interface AudioResult { wavUrl: string; bytes: number; meta: AudioMeta; startSec: number; endSec: number; gain: number; fadeSec: number }

export async function decodeAudio(file: Blob): Promise<{ buffer: AudioBuffer; meta: AudioMeta }> {
  const data = await file.arrayBuffer();
  const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  const buffer = await ctx.decodeAudioData(data);
  const meta: AudioMeta = { channels: buffer.numberOfChannels, sampleRate: buffer.sampleRate, durationSec: Math.round(buffer.duration * 100) / 100 };
  void ctx.close();
  return { buffer, meta };
}

/** Encode an AudioBuffer segment (with gain + linear fade-in/out) to a 16-bit PCM WAV blob. */
export function encodeWavSegment(buffer: AudioBuffer, opts: { startSec?: number; endSec?: number; gain?: number; fadeSec?: number } = {}): AudioResult {
  const sr = buffer.sampleRate;
  const start = Math.max(0, Math.floor((opts.startSec ?? 0) * sr));
  const end = Math.min(buffer.length, Math.ceil((opts.endSec ?? buffer.duration) * sr));
  const gain = opts.gain ?? 1;
  const fade = Math.floor((opts.fadeSec ?? 0) * sr);
  const frames = Math.max(0, end - start);
  const channels = buffer.numberOfChannels;
  const bytesPerSample = 2;
  const dataSize = frames * channels * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * channels * bytesPerSample, true);
  view.setUint16(32, channels * bytesPerSample, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, dataSize, true);
  let off = 44;
  const chans: Float32Array[] = [];
  for (let c = 0; c < channels; c++) chans.push(buffer.getChannelData(c));
  for (let i = 0; i < frames; i++) {
    let fadeMul = 1;
    if (fade > 0) {
      if (i < fade) fadeMul = i / fade;
      if (i > frames - fade) fadeMul = Math.min(fadeMul, (frames - i) / fade);
    }
    for (let c = 0; c < channels; c++) {
      const sample = Math.max(-1, Math.min(1, chans[c][start + i] * gain * fadeMul));
      view.setInt16(off, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      off += 2;
    }
  }
  const blob = new Blob([ab], { type: 'audio/wav' });
  return { wavUrl: URL.createObjectURL(blob), bytes: blob.size, meta: { channels, sampleRate: sr, durationSec: Math.round(frames / sr * 100) / 100 }, startSec: opts.startSec ?? 0, endSec: opts.endSec ?? buffer.duration, gain, fadeSec: opts.fadeSec ?? 0 };
}

/** Peak envelope for waveform rendering. */
export function peaks(buffer: AudioBuffer, buckets = 200): number[] {
  const step = Math.max(1, Math.floor(buffer.length / buckets));
  const out: number[] = [];
  const data = buffer.getChannelData(0);
  for (let i = 0; i < buffer.length; i += step) {
    let peak = 0;
    for (let j = i; j < Math.min(i + step, buffer.length); j += 8) peak = Math.max(peak, Math.abs(data[j]));
    out.push(peak);
  }
  return out;
}

export interface VideoInspect { durationSec: number; width: number; height: number; bytes: number; thumbnails: string[] }

/** Video inspector: metadata + thumbnail strip via seek-and-draw (deterministic, local). */
export async function inspectVideo(file: Blob, shots = 6): Promise<VideoInspect> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url; video.muted = true; video.preload = 'auto';
  await new Promise<void>((res, rej) => { video.onloadedmetadata = () => res(); video.onerror = () => rej(new Error('cannot decode video')); });
  const duration = video.duration;
  const canvas = document.createElement('canvas');
  canvas.width = 320; canvas.height = Math.round((video.videoHeight / video.videoWidth) * 320) || 180;
  const g = canvas.getContext('2d');
  const thumbnails: string[] = [];
  for (let i = 0; i < shots; i++) {
    const t = (duration / (shots + 1)) * (i + 1);
    await new Promise<void>((res) => {
      const done = () => { g?.drawImage(video, 0, 0, canvas.width, canvas.height); thumbnails.push(canvas.toDataURL('image/jpeg', 0.6)); res(); };
      video.onseeked = done;
      video.currentTime = t;
    });
  }
  URL.revokeObjectURL(url);
  return { durationSec: Math.round(duration * 100) / 100, width: video.videoWidth, height: video.videoHeight, bytes: file.size, thumbnails };
}
