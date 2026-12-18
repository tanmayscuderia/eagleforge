/**
 * EagleForge — local persistence (IndexedDB, zero deps).
 * Sessions: world snapshot + workspace spec + inputs + receipt + node outputs.
 * Artifacts (files) are not persisted — stored outputs make restore work.
 */
import type { ExecutionPlan, ExecutionReceipt, ExecutionSnapshot, WorldState, WorkspaceSpec } from '@eagle/contracts';

const DB_NAME = 'eagleforge';
// v2: + `agent` store (agent thread / task tree / workspace facts / playbooks).
const DB_VERSION = 2;
const STORE = 'sessions';
const AGENT_STORE = 'agent';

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

/** One record in the `agent` store — shape is owned by lib/agentMemory. */
export interface AgentRecord {
  key: string;
  [field: string]: unknown;
}

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(AGENT_STORE)) db.createObjectStore(AGENT_STORE, { keyPath: 'key' });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest, storeName: string = STORE): Promise<T> {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const t = db.transaction(storeName, mode);
    const req = fn(t.objectStore(storeName));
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

// ─── Agent store (thread / task tree / facts / playbooks) ───────────────────

export async function putAgentRecord(record: AgentRecord): Promise<void> {
  await tx('readwrite', (store) => store.put(record), AGENT_STORE);
}

export async function getAgentRecord<T>(key: string): Promise<T | undefined> {
  return tx<T | undefined>('readonly', (store) => store.get(key), AGENT_STORE);
}

export async function deleteAgentRecord(key: string): Promise<void> {
  await tx('readwrite', (store) => store.delete(key), AGENT_STORE);
}
