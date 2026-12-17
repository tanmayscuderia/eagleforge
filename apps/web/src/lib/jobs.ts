import { useSyncExternalStore } from 'react';

export interface Job {
  id: string;
  label: string;
  kind: string;
  status: 'running' | 'done' | 'failed';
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

export const jobs = {
  begin(label: string, kind: string): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    list = [{ id, label, kind, status: 'running' as const, startedAt: Date.now() }, ...list].slice(0, 12);
    emit();
    return id;
  },
  done(id: string, detail?: string) {
    list = list.map((j) => (j.id === id ? { ...j, status: 'done' as const, ms: Date.now() - j.startedAt, detail } : j));
    emit();
  },
  fail(id: string, detail?: string) {
    list = list.map((j) => (j.id === id ? { ...j, status: 'failed' as const, ms: Date.now() - j.startedAt, detail } : j));
    emit();
  },
};
