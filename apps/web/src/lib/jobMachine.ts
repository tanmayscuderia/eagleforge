/**
 * Job state machine (Phase 5, QUEUE-01) — pure and shared as the contract
 * between the web kernel and the BullMQ workers (apps/worker mirrors it).
 * Terminal states absorb every late event; illegal transitions are honest
 * no-ops, never silent rewrites.
 */
export type JobState = 'queued' | 'running' | 'waiting-approval' | 'validating' | 'done' | 'failed' | 'cancelled' | 'superseded';

export const JOB_TERMINAL: readonly JobState[] = ['done', 'failed', 'cancelled', 'superseded'] as const;

const ALLOWED: Record<JobState, readonly JobState[]> = {
  queued: ['running', 'cancelled', 'superseded'],
  running: ['waiting-approval', 'validating', 'done', 'failed', 'cancelled', 'superseded'],
  'waiting-approval': ['validating', 'cancelled', 'superseded'],
  validating: ['done', 'failed', 'cancelled', 'superseded'],
  done: [],
  failed: [],
  cancelled: [],
  superseded: [],
};

export function canTransition(from: JobState, to: JobState): boolean {
  return ALLOWED[from]?.includes(to) ?? false;
}

export function isTerminal(state: JobState): boolean {
  return JOB_TERMINAL.includes(state);
}

export interface OperationRecord {
  opId: string;
  kind: string;
  label: string;
  state: JobState;
  history: Array<{ state: JobState; at: string; detail?: string }>;
}

export function newOperation(opId: string, kind: string, label: string): OperationRecord {
  return { opId, kind, label, state: 'queued', history: [{ state: 'queued', at: new Date().toISOString() }] };
}

/** Apply a transition — terminal ops absorb, illegal moves are no-ops. */
export function transition(op: OperationRecord, to: JobState, detail?: string): OperationRecord {
  if (isTerminal(op.state) && isTerminal(to) && to !== op.state) return op; // late event on a finished op
  if (!canTransition(op.state, to)) return op;
  return { ...op, state: to, history: [...op.history, { state: to, at: new Date().toISOString(), detail }] };
}
