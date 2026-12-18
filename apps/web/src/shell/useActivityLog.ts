/**
 * Activity log + toasts — the single feed every pipeline reports into.
 * Extracted verbatim from App.tsx (behavior-preserving split).
 */
import { useCallback, useRef, useState } from 'react';

export function useActivityLog() {
  const [log, setLog] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Array<{ id: number; text: string; tone: 'info' | 'ok' | 'warn' }>>([]);
  const toastId = useRef(0);
  const pushToast = useCallback((text: string, tone: 'info' | 'ok' | 'warn' = 'info') => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6000);
  }, []);
  const addLog = useCallback((l: string) => {
    setLog((prev) => [`${new Date().toLocaleTimeString()} — ${l}`, ...prev].slice(0, 40));
    const tone = l.startsWith('✓') ? 'ok' as const : l.startsWith('⚠') ? 'warn' as const : 'info' as const;
    pushToast(l.replace(/^[✓⚠ℹ⏳]\s*/, ''), tone);
  }, [pushToast]);
  const addLogRef = useRef<(l: string) => void>(() => undefined);
  addLogRef.current = addLog;
  return { log, toasts, pushToast, addLog, addLogRef };
}
