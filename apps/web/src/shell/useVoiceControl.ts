/**
 * Command-bar voice control — Web Speech recognition with deterministic
 * intent handling (input words → dispatch, everything else → build objective).
 * Extracted verbatim from App.tsx (behavior-preserving split).
 */
import { useCallback, useRef, useState } from 'react';
import { speak } from '../lib/tts';
import { useEagle } from '../state/store';

export function useVoiceControl({ pushToast, buildWorkspace, setObjective }: {
  pushToast: (text: string, tone?: 'info' | 'ok' | 'warn') => void;
  buildWorkspace: (objectiveOverride?: string) => Promise<string | null>;
  setObjective: (v: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const voiceRec = useRef<{ stop: () => void } | null>(null);

  const handleVoice = useCallback((text: string) => {
    const st = useEagle.getState();
    pushToast(`voice: "${text}"`, 'info');
    const d = text.match(/discount\D{0,16}(\d{1,2})(?!\d)/i);
    const m = text.match(/(?:margin\s*target|target\s*margin)\D{0,16}(\d{1,3})(?!\d)/i);
    let acted = false;
    if (d && 'discount' in st.inputs) { st.dispatch({ type: 'input.update', key: 'discount', value: Math.max(0, Math.min(30, Number(d[1]))) }); acted = true; }
    if (m && 'marginTarget' in st.inputs) { st.dispatch({ type: 'input.update', key: 'marginTarget', value: Math.max(0, Math.min(60, Number(m[1]))) }); acted = true; }
    if (acted) { speak('Updated.'); return; }
    setObjective(text);
    void buildWorkspace(text); // anything else becomes the objective — hands-free build
  }, [pushToast, buildWorkspace]);

  const startVoice = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { pushToast('Voice recognition unavailable in this browser — try Chrome or Edge', 'warn'); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (Ctor as new () => any)();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';
    rec.onresult = (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => {
      let finalText = '';
      let interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const t = (e.results[i] as unknown as ArrayLike<{ transcript: string }>)[0].transcript.trim();
        if ((e.results[i] as { isFinal: boolean }).isFinal) finalText += ` ${t}`;
        else interim += ` ${t}`;
      }
      setInterimText(interim.trim());
      if (finalText.trim()) handleVoice(finalText.trim());
    };
    rec.onerror = () => { setListening(false); setInterimText(''); };
    rec.onend = () => { setListening(false); setInterimText(''); };
    voiceRec.current = rec as { stop: () => void };
    rec.start();
    setListening(true);
    pushToast('Listening… speak your objective or \'change the discount to 18%\'', 'info');
  }, [handleVoice, pushToast]);

  const stopVoice = useCallback(() => {
    voiceRec.current?.stop();
    setListening(false);
    setInterimText('');
  }, []);

  return { listening, interimText, startVoice, stopVoice };
}
