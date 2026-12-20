/**
 * Media operations — the local DSP / gateway ops for audio, video and image
 * studios (voice profile, loudness, spectrogram, STT, clips, contact sheet,
 * frame vision, compare, AI image describe). Extracted verbatim from App.tsx
 * (behavior-preserving split — the bodies and dep arrays are unchanged).
 */
import { useCallback, useRef, useState } from 'react';
import { describeImage, fileToDownscaledDataUrl } from '../lib/workflows';
import { remember } from '../lib/memory';
import { TranscribeUnavailableError } from '../lib/transcribe';
import { fwUsableProvider } from '../lib/feasibility';
import { routerConfig } from '../state/store';
import { jobs } from '../lib/jobs';
import { useEagle } from '../state/store';
import type { WorkspaceComponent } from '@eagle/contracts';

export function useMediaOps({ appendSpecCards, addLog, setKeyPanel, setSuggested, getBuildEpoch }: {
  appendSpecCards: (cards: WorkspaceComponent[]) => void;
  /** Build epoch reader — a workspace replaced while an op was awaiting invalidates the op's late UI writes. */
  getBuildEpoch?: () => number;
  addLog: (l: string) => void;
  setKeyPanel: React.Dispatch<React.SetStateAction<boolean>>;
  setSuggested: React.Dispatch<React.SetStateAction<Array<{ label: string; run: () => void }>>>;
}) {
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const mediaFileRef = useRef<File | null>(null); // capability file resolver reads the ACTIVE media at invoke time
  mediaFileRef.current = mediaFile;
  const [mediaBusy, setMediaBusy] = useState<string | null>(null);
  const lastImageFile = useRef<File | null>(null);
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionBullets, setVisionBullets] = useState<string[] | null>(null);
  const lastModelCall = useRef<Array<{ purpose: string; model: string; latencyMs?: number }> | null>(null);

  /** Epoch-scoped append — a late result from a replaced workspace is dropped, never painted (audit P0-02). */
  const appendScoped = useCallback((epoch: number, cards: WorkspaceComponent[]) => {
    if (getBuildEpoch && getBuildEpoch() !== epoch) return;
    appendSpecCards(cards);
  }, [appendSpecCards, getBuildEpoch]);

  /** Local WebAudio DSP — energy windows, speech ratio, ZCR pitch estimate. Honest, estimated, nothing uploaded. */
  const runVoiceProfile = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('voice profile (local DSP)');
    const jobVp = jobs.begin('Voice profile — local DSP', 'audio');
    try {
      const buf = await file.arrayBuffer();
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AC();
      const audio = await actx.decodeAudioData(buf.slice(0));
      const ch = audio.getChannelData(0);
      const win = Math.floor(audio.sampleRate * 0.1);
      const rms: number[] = [];
      const zcr: number[] = [];
      for (let i = 0; i + win < ch.length; i += win) {
        let sum = 0, cross = 0, prevS = ch[i];
        for (let j = 0; j < win; j++) { const v = ch[i + j]; sum += v * v; if ((v >= 0) !== (prevS >= 0)) cross++; prevS = v; }
        rms.push(Math.sqrt(sum / win));
        zcr.push(cross);
      }
      const maxRms = Math.max(...rms, 1e-9);
      const voiced = rms.map((r) => r > maxRms * 0.15);
      const speechRatio = Math.round((voiced.filter(Boolean).length / Math.max(voiced.length, 1)) * 100);
      let pauses = 0;
      for (let i = 1; i < voiced.length; i++) if (voiced[i - 1] && !voiced[i]) pauses++;
      const vz = zcr.filter((_, i) => voiced[i]).sort((a, b) => a - b);
      const pitchEst = Math.round(((vz[Math.floor(vz.length / 2)] ?? 0) / 2) * (audio.sampleRate / win));
      const peakDb = Math.round(20 * Math.log10(maxRms || 1e-9));
      actx.close();
      appendScoped(epoch, [
        { id: 'ai-voice', type: 'quote', span: 7, props: { label: '✦ Voice profile — local DSP', text: `Estimated pitch ~${pitchEst} Hz · active-speech ${speechRatio}% · ${pauses} pause(s) · peak ${peakDb} dB. Delivery reads as ${speechRatio > 70 ? 'dense and continuous' : speechRatio > 45 ? 'measured, with breathing room' : 'spare and deliberate'}.`, attribution: 'estimated locally — WebAudio DSP, nothing uploaded' }, bindings: {} },
        { id: 'voice-energy', type: 'barchart', span: 5, props: { label: 'Energy by second (RMS)', labelKey: 'category', valueKey: 'rms' }, bindings: { value: { source: 'literal', value: rms.slice(0, 24).map((r, i) => ({ category: `${i}s`, rms: Math.round(r * 1000) / 1000 })) } } },
      ]);
      remember(useEagle.getState().world.sessionId, 'compose', `voice profile on ${file.name} — local DSP`);
      jobs.done(jobVp);
      addLog('✓ voice profile computed locally — WebAudio DSP, nothing uploaded');
    } catch (e) {
      jobs.fail(jobVp, (e as Error).message);
      addLog(`⚠ voice profile failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendScoped, addLog]);

  /** Loudness/energy bars per second. */
  const runLoudness = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('loudness profile');
    const jobL = jobs.begin('Loudness profile', 'audio');
    try {
      const buf = await file.arrayBuffer();
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AC();
      const audio = await actx.decodeAudioData(buf.slice(0));
      const ch = audio.getChannelData(0);
      const win = audio.sampleRate; // 1s windows
      const segs: Array<{ category: string; rms: number }> = [];
      for (let i = 0, s2 = 0; i + win < ch.length; i += win, s2++) {
        let sum = 0;
        for (let j = 0; j < win; j += 16) sum += ch[i + j] * ch[i + j];
        segs.push({ category: `${s2}s`, rms: Math.round(Math.sqrt(sum / Math.ceil(win / 16)) * 1000) / 1000 });
        if (segs.length >= 30) break;
      }
      actx.close();
      appendScoped(epoch, [{ id: 'loudness', type: 'barchart', span: 12, props: { label: 'Loudness per second', labelKey: 'category', valueKey: 'rms' }, bindings: { value: { source: 'literal', value: segs } } }]);
      remember(useEagle.getState().world.sessionId, 'compose', `loudness profile on ${file.name}`);
      jobs.done(jobL);
      addLog('✓ loudness profile computed locally');
    } catch (e) {
      jobs.fail(jobL, (e as Error).message);
      addLog(`⚠ loudness profile failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendScoped, addLog]);

  /** Phase 6 — spectrogram heatmap (local FFT). */
  const runSpectrogram = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('spectrogram (local FFT)');
    const jobS = jobs.begin('Spectrogram — local FFT', 'audio');
    try {
      const buf = await file.arrayBuffer();
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AC();
      const audio = await actx.decodeAudioData(buf.slice(0));
      const { computeSpectrogram } = await import('../lib/spectrogram');
      const spec = computeSpectrogram(audio);
      actx.close();
      appendScoped(epoch, [{ id: 'spectrogram', type: 'spectrogram', span: 12, props: { label: `Spectrogram — ${spec.durationSec}s · ${spec.frames} frames (local FFT)` }, bindings: { value: { source: 'literal', value: spec } } }]);
      remember(useEagle.getState().world.sessionId, 'compose', `spectrogram on ${file.name} — local FFT`);
      jobs.done(jobS);
      addLog('✓ spectrogram rendered locally — WebAudio FFT, nothing uploaded');
    } catch (e) {
      jobs.fail(jobS, (e as Error).message);
      addLog(`⚠ spectrogram failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendScoped, addLog]);

  /** Phase 6 — speech-to-text through the hardened proxy, honestly labeled.
   *  AUDIO-04: the BYOK Fireworks key travels as Bearer (z.ai keys never
   *  reach the STT upstream — the chip offers the key hub instead). */
  const runTranscribe = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('speech-to-text (gateway)');
    const jobT = jobs.begin('Transcribe — gateway STT', 'audio');
    try {
      const { transcribeAudio } = await import('../lib/transcribe');
      // BYOK-first: a Fireworks-usable key travels as Bearer; otherwise the proxy resolves its server-held key.
      const sttKey = fwUsableProvider(routerConfig.provider) && routerConfig.fireworksKey ? routerConfig.fireworksKey : undefined;
      const t = await transcribeAudio(file, routerConfig.apiBase, sttKey);
      appendScoped(epoch, [{ id: 'transcript', type: 'text', span: 12, props: { label: `Transcript — via ${t.servedBy}`, text: t.text || '(no speech detected)' } }]);
      remember(useEagle.getState().world.sessionId, 'compose', `transcript on ${file.name} via ${t.servedBy}`);
      jobs.done(jobT);
      addLog(`✓ transcript served by ${t.servedBy}`);
    } catch (e) {
      jobs.fail(jobT, (e as Error).message);
      // honesty: the unavailable path is labeled, never faked — with the ONE remedy that applies
      const needsKey = e instanceof TranscribeUnavailableError;
      appendScoped(epoch, [{ id: 'transcript-unavailable', type: 'text', span: 12, props: { label: 'Transcript — unavailable (labeled)', text: needsKey
        ? 'Speech-to-text needs a Fireworks key: connect one in Model Access (STT runs on Fireworks whisper-v3). Local analysis (waveform, loudness, spectrogram, clip) still works fully offline.'
        : `Speech-to-text failed on this deployment: ${(e as Error).message}. Local analysis (waveform, loudness, spectrogram, clip) still works fully offline.` } }]);
      setSuggested((prev) => [...prev, { label: '🔑 Connect a Fireworks key → enable STT', run: () => setKeyPanel(true) }]);
      addLog(`⚠ transcript unavailable — ${(e as Error).message} (labeled; local analysis remains)`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendScoped, addLog, setKeyPanel, setSuggested]);

  /** Phase 6 — clip editor: trim bounds → local WAV (WebAudio DSP). */
  const runClip = useCallback(async (file: File, startSec: number, endSec: number) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('clip export (local DSP)');
    const jobC = jobs.begin('Clip export — local WAV', 'audio');
    try {
      if (!(endSec > startSec)) throw new Error('clip end must be after start');
      const { audioTrimCap } = await import('../lib/mediaCapabilities');
      const out = await audioTrimCap.execute({ file, startSec, endSec, fadeSec: 0.02 }, {
        workspaceId: useEagle.getState().world.workspaceId,
        sessionId: useEagle.getState().world.sessionId,
        runId: crypto.randomUUID(),
        nodeId: 'clip',
      }) as { wavUrl: string; bytes: number };
      appendScoped(epoch, [
        { id: 'clip-audio', type: 'audio', span: 8, props: { label: `Clip ${startSec}–${endSec}s — ${Math.round(out.bytes / 1024)}KB` }, bindings: { value: { source: 'literal', value: out.wavUrl } } },
        { id: 'clip-note', type: 'text', span: 4, props: { label: 'Clip editor', text: 'Trimmed locally with the WebAudio DSP chain — adjust the bounds and export again; the original file is untouched.' } },
      ]);
      remember(useEagle.getState().world.sessionId, 'compose', `clip ${startSec}–${endSec}s on ${file.name}`);
      jobs.done(jobC);
      addLog(`✓ clip ${startSec}–${endSec}s exported locally`);
    } catch (e) {
      jobs.fail(jobC, (e as Error).message);
      addLog(`⚠ clip failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [appendScoped, addLog]);

  /** Phase 6 — image compare: side-by-side cards, byte stats, local. */
  const runImageCompare = useCallback(async (fileB: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    const fileA = lastImageFile.current;
    if (!fileA) { addLog('⚠ no first image to compare — ingest an image first'); return; }
    const urlA = URL.createObjectURL(fileA);
    const urlB = URL.createObjectURL(fileB);
    appendScoped(epoch, [
      { id: 'cmp-a', type: 'image', span: 6, props: { label: `A · ${fileA.name} (${Math.round(fileA.size / 1024)}KB)` }, bindings: { value: { source: 'literal', value: urlA } } },
      { id: 'cmp-b', type: 'image', span: 6, props: { label: `B · ${fileB.name} (${Math.round(fileB.size / 1024)}KB)` }, bindings: { value: { source: 'literal', value: urlB } } },
      { id: 'cmp-note', type: 'text', span: 12, props: { label: 'Compare — observable properties only', text: `A is ${fileA.size >= fileB.size ? 'larger' : 'smaller'} by ${Math.abs(fileA.size - fileB.size)} bytes. Dimensions and content judgments are yours to make — EagleForge shows pixels and sizes, never verdicts about quality.` } },
    ]);
    remember(useEagle.getState().world.sessionId, 'compose', `image compare ${fileA.name} × ${fileB.name}`);
    addLog('✓ side-by-side compare — local, nothing uploaded');
  }, [appendScoped, addLog]);

  /** Sample video frames to data URLs via canvas. */
  const sampleFrames = useCallback(async (file: File, n: number): Promise<string[]> => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url; video.muted = true;
    await new Promise<void>((res) => { video.onloadedmetadata = () => res(); });
    const out: string[] = [];
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = Math.round(480 * (video.videoHeight / Math.max(video.videoWidth, 1)));
    const g = canvas.getContext('2d')!;
    for (const frac of Array.from({ length: n }, (_, i) => (i + 0.5) / n)) {
      video.currentTime = Math.min(video.duration * frac, Math.max(video.duration - 0.1, 0));
      await new Promise<void>((res) => { video.onseeked = () => res(); });
      g.drawImage(video, 0, 0, canvas.width, canvas.height);
      out.push(canvas.toDataURL('image/jpeg', 0.6));
    }
    URL.revokeObjectURL(url);
    return out;
  }, []);

  /** Contact sheet — frame thumbnails, fully local. */
  const runContactSheet = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('contact sheet');
    const jobCs = jobs.begin('Contact sheet — frame sampling', 'video');
    try {
      const frames = await sampleFrames(file, 6);
      appendScoped(epoch, [{ id: 'contact', type: 'medialist', span: 12, props: { label: 'Contact sheet — sampled frames', items: frames.map((src, i) => ({ label: `frame ${i + 1}`, src, detail: `t+${Math.round(((i + 0.5) / frames.length) * 100)}%` })) }, bindings: {} }]);
      remember(useEagle.getState().world.sessionId, 'compose', `contact sheet on ${file.name} — 6 frames local`);
      jobs.done(jobCs);
      addLog('✓ contact sheet sampled locally — canvas, nothing uploaded');
    } catch (e) {
      jobs.fail(jobCs, (e as Error).message);
      addLog(`⚠ contact sheet failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [sampleFrames, appendSpecCards, addLog]);

  /** Describe key frames — vision model over sampled stills. */
  const runDescribeFrames = useCallback(async (file: File) => {
    const epoch = getBuildEpoch?.() ?? 0; // late results never land in a replaced workspace (audit P0-02)
    setMediaBusy('describing key frames (vision)');
    const jobDf = jobs.begin('Describe key frames', 'vision');
    try {
      const frames = await sampleFrames(file, 2);
      const bullets: string[] = [];
      let served: string | null = null;
      for (const f of frames) {
        const r = await describeImage(f, 'Describe this video frame in 1-2 short bullets — scene, action, any text.');
        bullets.push(...r.bullets.slice(0, 2));
        served = r.servedModel ?? served;
      }
      if (bullets.length) {
        appendScoped(epoch, [{ id: 'ai-frames', type: 'quote', span: 12, props: { label: '✦ AI frame read', text: bullets.join(' · '), attribution: served ? `vision by ${served}` : 'vision' }, bindings: {} }]);
        remember(useEagle.getState().world.sessionId, 'vision', `key frames of ${file.name} described via ${served ?? 'model'}`);
        jobs.done(jobDf, served ?? undefined);
        addLog(`✓ key frames described (served by ${served ?? 'model'})`);
      } else {
        jobs.fail(jobDf, 'vision unavailable');
        addLog('⚠ vision unavailable — the contact sheet remains fully local');
        appendScoped(epoch, [{ id: 'contact', type: 'medialist', span: 12, props: { label: 'Contact sheet — sampled frames', items: frames.map((src, i) => ({ label: `frame ${i + 1}`, src })) }, bindings: {} }]);
      }
    } catch (e) {
      jobs.fail(jobDf, (e as Error).message);
      addLog(`⚠ frame describe failed: ${(e as Error).message}`);
    } finally {
      setMediaBusy(null);
    }
  }, [sampleFrames, appendSpecCards, addLog]);

  /** AI image describe — one downscaled frame through the vision model (image studio bar). */
  const runVisionDescribe = useCallback(async () => {
    if (!lastImageFile.current) return;
    setVisionBusy(true);
    setVisionBullets(null);
    try {
      const dataUrl = await fileToDownscaledDataUrl(lastImageFile.current);
      const { bullets, servedModel, modelLatencyMs } = await describeImage(dataUrl);
      if (bullets.length) {
        setVisionBullets(bullets);
        lastModelCall.current = [{ purpose: 'describe_image', model: servedModel ?? 'unknown', latencyMs: modelLatencyMs }];
        remember(useEagle.getState().world.sessionId, 'vision', `describe via ${servedModel ?? 'model'} — floor plan`);
        addLog(`✓ vision describe (served by ${servedModel ?? 'model'})`);
      } else {
        setVisionBullets([]);
        addLog('⚠ vision describe unavailable — deterministic fallback');
      }
    } catch {
      setVisionBullets([]);
      addLog('⚠ could not read this image format for vision (HEIC is not decodable in this browser)');
    }
    setVisionBusy(false);
  }, [addLog]);

  return {
    mediaFile, setMediaFile, mediaFileRef, mediaBusy, setMediaBusy,
    lastImageFile, visionBusy, setVisionBusy, visionBullets, setVisionBullets, lastModelCall,
    runVoiceProfile, runLoudness, runSpectrogram, runTranscribe, runClip,
    runImageCompare, sampleFrames, runContactSheet, runDescribeFrames, runVisionDescribe,
  };
}
