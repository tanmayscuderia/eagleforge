import { useSyncExternalStore } from 'react';
import { isTerminal, newOperation, transition, type JobState, type OperationRecord } from './jobMachine';

export interface Job {
  id: string;
  label: string;
  kind: string;
  status: JobState;
  startedAt: number;
  ms?: number;
  detail?: string;
}

let list: Job[] = [];
const subs = new Set<() => void>();
function emit() { subs.forEach((s) => s()); }
function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
function getSnapshot() { return list; }

export function useJobs(): Job[] { return useSyncExternalStore(subscribe, getSnapshot); }

/**
 * Durable-in-page operation ledger (Phase 5, QUEUE-02): every job carries an
 * opId and every state change appends to `ops` — the machine absorbs late
 * events on terminal operations, so retries/supersedes never rewrite history.
 * The Redis-backed ledger (apps/worker) mirrors the same transitions.
 */
const ops = new Map<string, OperationRecord>();

function setOp(id: string, to: JobState, detail?: string): void {
  const job = list.find((j) => j.id === id);
  if (!job) return;
  const rec = ops.get(id) ?? newOperation(id, job.kind, job.label);
  const next = transition(rec, to, detail);
  if (next === rec && rec.state !== to) return; // illegal/absorbed — honest no-op
  ops.set(id, next);
  const settled = isTerminal(to);
  list = list.map((j) => (j.id === id ? { ...j, status: to, detail: detail ?? j.detail, ms: settled ? Date.now() - j.startedAt : j.ms } : j));
  emit();
}

export const jobs = {
  begin(label: string, kind: string): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const rec = newOperation(id, kind, label);
    ops.set(id, rec);
    list = [{ id, label, kind, status: 'running' as const, startedAt: Date.now() }, ...list].slice(0, 12);
    setOp(id, 'running', 'started');
    emit();
    return id;
  },
  done(id: string, detail?: string) { setOp(id, 'done', detail); },
  fail(id: string, detail?: string) { setOp(id, 'failed', detail); },
  cancel(id: string, detail?: string) { setOp(id, 'cancelled', detail); },
  supersede(id: string, detail?: string) { setOp(id, 'superseded', detail ?? 'a newer run won'); },
  approve(id: string, detail?: string) { setOp(id, 'validating', detail ?? 'approved'); },
  record(id: string): OperationRecord | undefined { return ops.get(id); },
  ledger(): OperationRecord[] { return [...ops.values()]; },
};

