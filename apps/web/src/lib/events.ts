import { useSyncExternalStore } from 'react';
import type { EagleEvent, EagleEventType, EventOrigin } from '@eagle/contracts';

/** The workspace event stream — typed, correlated, persisted for the session. */
let ring: EagleEvent[] = [];
const subs = new Set<() => void>();
let currentCorrelation = '';

function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
function getSnapshot() { return ring; }
export function useEvents(): EagleEvent[] { return useSyncExternalStore(subscribe, getSnapshot); }

export interface EventCtx {
  workspaceId: string;
  sessionId: string;
  inputVersion: number;
  workspaceRevision: number;
}

export const events = {
  /** One correlation per build/compose run — links every event of a task. */
  newCorrelation(): string {
    currentCorrelation = crypto.randomUUID();
    return currentCorrelation;
  },
  currentCorrelation(): string { return currentCorrelation; },
  emit(
    type: EagleEventType,
    ctx: EventCtx,
    payload?: Record<string, unknown>,
    origin: EventOrigin = 'kernel',
  ): EagleEvent {
    const ev: EagleEvent = {
      id: crypto.randomUUID(),
      type,
      timestamp: new Date().toISOString(),
      workspaceId: ctx.workspaceId,
      sessionId: ctx.sessionId,
      correlationId: currentCorrelation,
      inputVersion: ctx.inputVersion,
      workspaceRevision: ctx.workspaceRevision,
      origin,
      payload,
    };
    ring = [ev, ...ring].slice(0, 200);
    subs.forEach((s) => s());
    return ev;
  },
  log(): EagleEvent[] { return ring; },
};
