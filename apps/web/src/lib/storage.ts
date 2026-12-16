/**
 * EagleForge — local persistence (IndexedDB, zero deps).
 * Sessions: world snapshot + workspace spec + inputs + receipt + node outputs.
 * Artifacts (files) are not persisted — stored outputs make restore work.
 */
import type { ExecutionPlan, ExecutionReceipt, ExecutionSnapshot, WorldState, WorkspaceSpec } from '@eagle/contracts';

const DB_NAME = 'eagleforge';
const DB_VERSION = 1;
const STORE = 'sessions';

export interface StoredSession {
  id: string;
  title: string;
  savedAt: string;
  world: WorldState;
  plan: ExecutionPlan | null;
  workspaceSpec: WorkspaceSpec;
  inputs: Record<string, unknown>;
  nodeOutputs: Array<[string, unknown]>;
  receipt: ExecutionReceipt | null;
  snapshot: ExecutionSnapshot | null;
  businessVerified: boolean | undefined;
}

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => res(req.result as T);
    req.onerror = () => rej(req.error);
  });
}

export async function saveSession(s: StoredSession): Promise<void> {
  await tx('readwrite', (store) => store.put(s));
}

export async function listSessions(): Promise<StoredSession[]> {
  const all = await tx<StoredSession[]>('readonly', (store) => store.getAll());
  return (all ?? []).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function getSession(id: string): Promise<StoredSession | undefined> {
  return tx<StoredSession | undefined>('readonly', (store) => store.get(id));
}

export async function deleteSession(id: string): Promise<void> {
  await tx('readwrite', (store) => store.delete(id));
}
