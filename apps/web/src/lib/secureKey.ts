/**
 * BYOK key storage — carefully.
 *
 * Default: sessionStorage (memory for the tab lifetime; cleared on close).
 * Optional 'remember': AES-GCM ciphertext in localStorage, encrypted with a
 * NON-EXTRACTABLE CryptoKey persisted in IndexedDB. The key material never
 * leaves the device and cannot be read out via JS; this defeats casual
 * copying of localStorage, not full device compromise (documented in
 * docs/SECURITY.md). Keys never enter snapshots, exports, logs or the ledger.
 */
const SS = 'eagleforge.fwkey';
const LS = 'eagleforge.fwkey.enc';
const DB = 'eagleforge-keys';
const STORE = 'keys';
const KEY_ID = 'device-aes';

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

export async function saveKey(key: string, remember: boolean): Promise<void> {
  sessionStorage.setItem(SS, key);
  localStorage.removeItem(LS);
  if (remember) {
    const k = await deviceKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(key));
    localStorage.setItem(LS, JSON.stringify({ iv: Array.from(iv), ct: Array.from(new Uint8Array(ct)) }));
  }
}

export async function loadKey(): Promise<string | null> {
  const session = sessionStorage.getItem(SS);
  if (session) return session;
  const enc = localStorage.getItem(LS);
  if (!enc) return null;
  try {
    const { iv, ct } = JSON.parse(enc) as { iv: number[]; ct: number[] };
    const k = await deviceKey();
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(iv) }, k, new Uint8Array(ct));
    const key = new TextDecoder().decode(pt);
    sessionStorage.setItem(SS, key); // promote to session for this tab
    return key;
  } catch {
    localStorage.removeItem(LS); // undecryptable (device key rotated) — treat as gone
    return null;
  }
}

export function clearKey(): void {
  sessionStorage.removeItem(SS);
  localStorage.removeItem(LS);
}

export function hasRememberedKey(): boolean {
  return !!localStorage.getItem(LS);
}
