/**
 * Eagle Lens — authorized live context (v1).
 *
 * Voice: Web Speech API (continuous, in-browser recognition).
 * Screen: getDisplayMedia at ~1 fps, downscaled frame diff → observation
 * events on meaningful change. Nothing is transmitted anywhere: observations
 * stay in the session world state. Capture is always visible and instantly
 * stoppable — never silent.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useEagle } from '../state/store';
import { maxDiscountAtMargin } from '../lib/workflows';
import { IconWarn } from '../ui/icons';
import { speak } from '../lib/tts';

// minimal Web Speech API typings (Chrome/Edge)
interface SRAlternative { transcript: string }
interface SRResult { isFinal: boolean; 0: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number } & Record<number, SRResult> }
interface SRInstance {
  continuous: boolean; interimResults: boolean; lang: string;
  start(): void; stop(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SRInstance;

function speechRecognition(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function useObservation() {
  return (kind: 'voice' | 'screen', summary: string, payload?: unknown) => {
    const { world, setWorld } = useEagle.getState();
    setWorld({
      observations: [{ id: crypto.randomUUID(), at: new Date().toISOString(), kind, summary, payload }, ...world.observations].slice(0, 200),
    });
  };
}

const VoiceContext: React.FC = () => {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [segments, setSegments] = useState<string[]>([]);
  const [interim, setInterim] = useState('');
  const recRef = useRef<SRInstance | null>(null);
  const wantRef = useRef(false);
  const observe = useObservation();

  useEffect(() => { setSupported(!!speechRecognition()); }, []);

  const start = () => {
    const Ctor = speechRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';
    rec.onresult = (e) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const text = r[0].transcript.trim();
        if (!text) continue;
        if (r.isFinal) {
          setSegments((s) => [text, ...s].slice(0, 12));
          observe('voice', `Voice context: "${text}"`);
          const intentResult = applyVoiceIntent(text);
          if (intentResult) {
            speak(intentResult);
          } else if (/\b(build|show|make|create|analyze|dashboard|search)\b/i.test(text) || !useEagle.getState().workspaceSpec) {
            useEagle.getState().requestBuild(text);
            speak('Building your workspace.');
          }
        } else interimText += ` ${text}`;
      }
      setInterim(interimText.trim());
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed') { wantRef.current = false; setListening(false); } };
    rec.onend = () => { if (wantRef.current) { try { rec.start(); } catch { /* restarting */ } } };
    recRef.current = rec;
    wantRef.current = true;
    rec.start();
    setListening(true);
  };

  const stop = () => {
    wantRef.current = false;
    recRef.current?.stop();
    setListening(false);
    setInterim('');
  };

  return (
    <div className="eagle-panel p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${listening ? 'animate-pulse bg-red-500' : 'bg-slate-600'}`} />
          <span className="text-sm font-semibold text-slate-200">Voice context</span>
        </div>
        {listening ? (
          <button onClick={stop} className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs text-red-300 hover:bg-red-500/20">■ Stop listening</button>
        ) : (
          <button onClick={start} disabled={!supported} className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs text-sky-300 hover:bg-sky-500/20 disabled:opacity-40" title={supported ? '' : 'This browser has no Web Speech API (try Chrome/Edge)'}>● Start listening</button>
        )}
      </div>
      {!supported && <p className="mt-2 text-xs text-amber-400">Voice recognition is unavailable in this browser — Chrome or Edge support the Web Speech API.</p>}
      <p className="mt-2 text-xs text-slate-500">Recognition runs in this browser. Final segments become session observations for Eagle's context.</p>
      {interim && <div className="mt-2 text-xs italic text-slate-500">…{interim}</div>}
      {segments.length > 0 && (
        <div className="mt-2 space-y-1">
          {segments.map((s, i) => (
            <div key={i} className="rounded bg-white/5 px-2 py-1 text-xs text-slate-300">🎙 {s}</div>
          ))}
        </div>
      )}
    </div>
  );
};

const ScreenContext: React.FC = () => {
  const [sharing, setSharing] = useState(false);
  const [thumb, setThumb] = useState<string | null>(null);
  const [changes, setChanges] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const prevRef = useRef<Uint8ClampedArray | null>(null);
  const observe = useObservation();

  const sampleFrame = () => {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;
    const w = 160, h = Math.round((video.videoHeight / video.videoWidth) * 160) || 90;
    canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    g.drawImage(video, 0, 0, w, h);
    const frame = g.getImageData(0, 0, w, h);
    const prev = prevRef.current;
    if (prev && prev.length === frame.data.length) {
      let changed = 0;
      for (let i = 0; i < frame.data.length; i += 16) {
        const d = Math.abs(frame.data[i] - prev[i]) + Math.abs(frame.data[i + 1] - prev[i + 1]) + Math.abs(frame.data[i + 2] - prev[i + 2]);
        if (d > 60) changed++;
      }
      const ratio = Math.round((changed / (frame.data.length / 16)) * 100);
      if (ratio > 3) {
        const note = `Screen change detected (Δ${ratio}% of sampled pixels)`;
        setChanges((c) => [`${new Date().toLocaleTimeString()} — ${note}`, ...c].slice(0, 8));
        observe('screen', note, { ratio });
      }
    }
    prevRef.current = new Uint8ClampedArray(frame.data);
    setThumb(canvas.toDataURL('image/jpeg', 0.5));
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 2 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      stream.getVideoTracks()[0].addEventListener('ended', stop);
      timerRef.current = window.setInterval(sampleFrame, 1000); // ~1 fps per spec
      setSharing(true);
    } catch {
      setChanges((c) => ['capture declined or unavailable', ...c].slice(0, 8));
    }
  };

  const stop = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    prevRef.current = null;
    setSharing(false);
  };

  useEffect(() => stop, []);

  return (
    <div className="eagle-panel p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${sharing ? 'animate-pulse bg-red-500' : 'bg-slate-600'}`} />
          <span className="text-sm font-semibold text-slate-200">Screen context</span>
        </div>
        {sharing ? (
          <button onClick={stop} className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs text-red-300 hover:bg-red-500/20">■ Stop sharing</button>
        ) : (
          <button onClick={start} className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs text-sky-300 hover:bg-sky-500/20">● Share a window</button>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">You pick the window. Frames are sampled ~1/second in this browser, downscaled to 160px, and only change-events stay in your session — nothing is uploaded.</p>
      {sharing && thumb && (
        <div className="mt-3 flex gap-3">
          <img src={thumb} alt="last sampled frame" className="h-20 rounded border border-white/10" />
          <div className="flex-1 space-y-1 font-mono text-[11px] text-slate-400">
            {changes.length === 0 ? <div>watching for meaningful changes…</div> : changes.slice(0, 4).map((c, i) => <div key={i}>{c}</div>)}
          </div>
        </div>
      )}
      <video ref={videoRef} className="hidden" muted playsInline />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

/** Deterministic intent extraction: "change the discount to 18%" → workspace input patch. */
function applyVoiceIntent(text: string): string | null {
  const st = useEagle.getState();
  if (!st.workspaceSpec) return 'no workspace yet — build one from Home first';
  const applied: string[] = [];
  const d = text.match(/discount\D{0,16}(\d{1,2})(?!\d)/i);
  if (d && 'discount' in st.inputs) {
    const v = Math.max(0, Math.min(30, Number(d[1])));
    st.setInputs({ ...st.inputs, discount: v });
    st.requestRecompute();
    applied.push(`discount = ${v}%`);
  }
  const m = text.match(/(?:margin\s*target|target\s*margin)\D{0,16}(\d{1,3})(?!\d)/i);
  if (m && 'marginTarget' in st.inputs) {
    const v = Math.max(0, Math.min(60, Number(m[1])));
    st.setInputs({ ...st.inputs, marginTarget: v });
    st.requestRecompute();
    applied.push(`marginTarget = ${v}%`);
  }
  if (applied.length) {
    st.requestRecompute();
    useEagle.getState().setWorld({}); // bump revision; recompute is running
    return `applied: ${applied.join(', ')} — recomputed locally (no model call)`;
  }
  return null;
}

const SuggestionCard: React.FC = () => {
  const { receipt, inputs, setInputs, requestRecompute } = useEagle.getState();
  const [note, setNote] = useState<string | null>(null);
  if (receipt?.businessVerified !== false) return null;
  const rev = Number(inputs.totalListRevenue), cost = Number(inputs.totalCost), target = Number(inputs.marginTarget);
  const max = maxDiscountAtMargin(rev, cost, target);
  const apply = () => {
    setInputs({ ...useEagle.getState().inputs, discount: max });
    requestRecompute();
    setNote(`applied discount = ${max}% — margin target now satisfied`);
  };
  return (
    <div className="eagle-panel border-amber-500/40 p-4">
      <div className="flex items-center gap-2 text-amber-300"><IconWarn size={14} /><span className="text-sm font-semibold">Margin constraint violated by the live context</span></div>
      <p className="mt-1 text-xs text-slate-400">Maximum compliant discount for the current target: <span className="eagle-mono text-amber-300">{max}%</span></p>
      <div className="mt-2 flex items-center gap-2">
        <button className="eagle-btn eagle-btn-primary" onClick={apply}>Apply {max}% discount</button>
        {note && <span className="text-xs text-emerald-300">{note}</span>}
      </div>
    </div>
  );
};

const EagleLens: React.FC = () => {
  const world = useEagle((s) => s.world);
  const recent = world.observations.filter((o) => o.kind === 'voice' || o.kind === 'screen').slice(0, 6);
  return (
    <div className="mx-auto mt-6 max-w-4xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Eagle Lens</h1>
        <p className="mt-1 text-sm text-slate-400">Authorized live context. Capture is always visible here — it starts only when you click, and stops the moment you press stop. Observations stay in this session and feed Eagle's world state.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <VoiceContext />
        <ScreenContext />
      </div>
      <SuggestionCard />
      <div className="eagle-panel p-4">
        <div className="eagle-label">Latest observations (world state)</div>
        {recent.length === 0 ? <div className="mt-2 text-xs text-slate-500">no live observations yet</div> : (
          <div className="mt-2 space-y-1 text-xs">
            {recent.map((o) => (
              <div key={o.id} className="flex gap-2">
                <span className="text-slate-500">{new Date(o.at).toLocaleTimeString()}</span>
                <span className={o.kind === 'voice' ? 'text-sky-300' : 'text-fuchsia-300'}>{o.kind}</span>
                <span className="flex-1 text-slate-300">{o.summary}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EagleLens;
