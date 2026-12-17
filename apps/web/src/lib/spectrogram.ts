/**
 * Phase 6 — spectrogram: WebAudio decode + iterative radix-2 FFT rendered
 * to a canvas heatmap. Fully local — the audio never leaves the device.
 */
export interface SpectrogramResult {
  dataUrl: string;
  frames: number;
  durationSec: number;
}

/** In-place iterative radix-2 Cooley–Tukey FFT (n must be a power of two). */
function fftInPlace(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j];
        const ui = im[i + j];
        const vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci;
        const vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ur + vr;
        im[i + j] = ui + vi;
        re[i + j + len / 2] = ur - vr;
        im[i + j + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

export function computeSpectrogram(buffer: AudioBuffer, opts?: { frames?: number }): SpectrogramResult {
  const FRAMES = opts?.frames ?? 160;
  const N = 256; // FFT window — power of two
  const ch = buffer.getChannelData(0);
  const hop = Math.max(1, Math.floor((ch.length - N) / FRAMES));
  const canvas = document.createElement('canvas');
  canvas.width = FRAMES;
  canvas.height = N / 2;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('canvas unavailable');
  const img = g.createImageData(canvas.width, canvas.height);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const hann = new Float32Array(N);
  for (let i = 0; i < N; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
  for (let f = 0; f < FRAMES; f++) {
    const off = f * hop;
    for (let i = 0; i < N; i++) {
      re[i] = (ch[off + i] ?? 0) * hann[i];
      im[i] = 0;
    }
    fftInPlace(re, im);
    for (let bin = 0; bin < N / 2; bin++) {
      const mag = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin]);
      const db = 20 * Math.log10(mag + 1e-9);
      const t = Math.max(0, Math.min(1, (db + 90) / 90));
      // dark navy → teal (the workstation palette)
      const idx = ((N / 2 - 1 - bin) * FRAMES + f) * 4;
      img.data[idx] = Math.round(10 + t * 35);
      img.data[idx + 1] = Math.round(18 + t * 194);
      img.data[idx + 2] = Math.round(35 + t * 156);
      img.data[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return { dataUrl: canvas.toDataURL('image/png'), frames: FRAMES, durationSec: Math.round(buffer.duration * 10) / 10 };
}
