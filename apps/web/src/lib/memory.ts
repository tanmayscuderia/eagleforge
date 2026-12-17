/**
 * Session memory — the workspace remembers what happened.
 * Tab-lifetime (sessionStorage), keyed per workspace session. This is what
 * the compose packet feeds to the model, and what Vault surfaces as
 * "what this workspace remembers".
 */
import type { MemoryEvent } from '@eagle/context-fabric';

const store = new Map<string, MemoryEvent[]>();
const MAX = 40;

// world.sessionId is '' until the first commit — fall back to a stable per-tab key
let tabSession = '';
function key(sessionId: string): string {
  const id = sessionId || tabSession || (() => {
    tabSession = crypto.randomUUID();
    try { sessionStorage.setItem('eagleforge.tab', tabSession); } catch { /* private mode */ }
    return tabSession;
  })();
  if (!sessionId && !tabSession) tabSession = id;
  return `eagleforge.memory.${id}`;
}

export function remember(sessionId: string, kind: string, text: string): void {
  const ev: MemoryEvent = { at: new Date().toISOString(), kind, text: text.slice(0, 220) };
  const list = [ev, ...(store.get(sessionId) ?? [])].slice(0, MAX);
  store.set(sessionId, list);
  try { sessionStorage.setItem(key(sessionId), JSON.stringify(list.slice(0, 20))); } catch { /* full — memory stays in-page */ }
}

export function recent(sessionId: string, k = 6): MemoryEvent[] {
  let list = store.get(sessionId) ?? [];
  if (!list.length) {
    try { list = JSON.parse(sessionStorage.getItem(key(sessionId)) ?? '[]') as MemoryEvent[]; } catch { list = []; }
    store.set(sessionId, list);
  }
  return list.slice(0, k);
}

export function memoryBlock(sessionId: string, k = 6): MemoryEvent[] {
  return recent(sessionId, k);
}

/** MEMORY-02 — memory is revocable: drop one event, honestly. */
export function forget(sessionId: string, at: string): boolean {
  const list = store.get(sessionId) ?? [];
  const next = list.filter((m) => m.at !== at);
  if (next.length === list.length) return false;
  store.set(sessionId, next);
  try { sessionStorage.setItem(key(sessionId), JSON.stringify(next.slice(0, 20))); } catch { /* private mode */ }
  return true;
}

/** MEMORY-02 — revoke the whole session's memory. */
export function clearSession(sessionId: string): void {
  store.set(sessionId, []);
  try { sessionStorage.removeItem(key(sessionId)); } catch { /* private mode */ }
}
