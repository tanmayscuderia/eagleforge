/**
 * BYOK key vault — carefully.
 *
 * Session map: plaintext values in sessionStorage (tab lifetime).
 * Remembered: the whole slot map encrypted (AES-GCM) in localStorage with a
 * NON-EXTRACTABLE device CryptoKey persisted in IndexedDB. Defeats casual
 * copying of localStorage; not a defense against full device compromise.
 * Keys never enter snapshots, exports, logs or the quality ledger.
 */
import type { ProviderSlot } from './modelAccess';

const SS = 'eagleforge.keys.session';
const LS = 'eagleforge.keys.enc';
const DB = 'eagleforge-keys';
const STORE = 'keys';
const KEY_ID = 'device-aes';
type Slots = Partial<Record<ProviderSlot, string>>;

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbPut(id: string, value: CryptoKey): Promise<void> {
  const db = await idb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function idbGet(id: string): Promise<CryptoKey | null> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as CryptoKey) ?? null);
    req.onerror = () => reject(req.error);
  });
}
async function deviceKey(): Promise<CryptoKey> {
  const existing = await idbGet(KEY_ID);
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await idbPut(KEY_ID, key);
  return key;
}
function readSession(): Slots {
  try { return JSON.parse(sessionStorage.getItem(SS) ?? '{}') as Slots; } catch { return {}; }
}
function writeSession(map: Slots): void {
  sessionStorage.setItem(SS, JSON.stringify(map));
}
async function readRemembered(): Promise<Slots> {
  const enc = localStorage.getItem(LS);
  if (!enc) return {};
  try {
    const { iv, ct } = JSON.parse(enc) as { iv: number[]; ct: number[] };
    const k = await deviceKey();
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(iv) }, k, new Uint8Array(ct));
    return JSON.parse(new TextDecoder().decode(pt)) as Slots;
  } catch {
    localStorage.removeItem(LS); // undecryptable (device key rotated) — treat as gone
    return {};
  }
}
async function writeRemembered(map: Slots): Promise<void> {
  if (!Object.keys(map).length) { localStorage.removeItem(LS); return; }
  const k = await deviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(map)));
  localStorage.setItem(LS, JSON.stringify({ iv: Array.from(iv), ct: Array.from(new Uint8Array(ct)) }));
}

export async function saveProviderKey(slot: ProviderSlot, key: string, remember: boolean): Promise<void> {
  const session = readSession();
  session[slot] = key;
  writeSession(session);
  if (remember) {
    const remembered = await readRemembered();
    remembered[slot] = key;
    await writeRemembered(remembered);
  }
}

export async function loadProviderKeys(): Promise<Partial<Record<ProviderSlot, string>>> {
  const session = readSession();
  const remembered = await readRemembered();
  return { ...remembered, ...session };
}

export async function clearProviderKey(slot: ProviderSlot): Promise<void> {
  const session = readSession();
  delete session[slot];
  writeSession(session);
  const remembered = await readRemembered();
  if (slot in remembered) {
    delete remembered[slot];
    await writeRemembered(remembered);
  }
}

export function hasRememberedKeys(): boolean {
  return !!localStorage.getItem(LS);
}
