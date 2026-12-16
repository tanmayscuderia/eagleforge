/**
 * Model Access Hub — provider slots, settings, catalog fetch, router apply.
 * Secrets live only in lib/secureKey (session memory / device-encrypted).
 */
import type { RouterConfig } from '../state/store';

export type ProviderSlot = 'fireworks' | 'nexus' | 'zai-coding' | 'zai-api';

export interface ProviderDef {
  slot: ProviderSlot;
  label: string;
  plan: string;
  keyPattern: RegExp;
  keyHint: string;
  modelsPath: string; // proxy path (relative to apiBase)
}

export const PROVIDERS: ProviderDef[] = [
  { slot: 'fireworks', label: 'Fireworks', plan: 'platform account', keyPattern: /^fw_[A-Za-z0-9_-]{20,}$/, keyHint: 'fw_…', modelsPath: '/fw/v1/models' },
  { slot: 'nexus', label: 'Nexus', plan: 'Nexus account (enables auto)', keyPattern: /^fw_[A-Za-z0-9_-]{20,}$/, keyHint: 'fw_… (Nexus account)', modelsPath: '/fw/v1/models' },
  { slot: 'zai-coding', label: 'Z.ai', plan: 'Coding Plan', keyPattern: /^[A-Za-z0-9]{8,64}\.[A-Za-z0-9._-]{8,64}$/, keyHint: 'id.secret', modelsPath: '/zai/v1/models?plan=coding' },
  { slot: 'zai-api', label: 'Z.ai', plan: 'API Plan', keyPattern: /^[A-Za-z0-9]{8,64}\.[A-Za-z0-9._-]{8,64}$/, keyHint: 'id.secret', modelsPath: '/zai/v1/models?plan=api' },
];


/** Display form of a model id — strips provider path prefixes. */
export function shortModel(model?: string | null): string {
  if (!model) return 'auto';
  return model.replace(/^accounts\/fireworks\/models\//, '').slice(0, 32);
}

export const providerDef = (slot: ProviderSlot): ProviderDef => PROVIDERS.find((p) => p.slot === slot) ?? PROVIDERS[0];

export interface ModelSettings {
  activeSlot: ProviderSlot;
  mode: 'auto' | 'pinned';
  pinnedModel?: string;
  remember: Partial<Record<ProviderSlot, boolean>>;
}

const SETTINGS_LS = 'eagleforge.model.settings';

export function loadSettings(): ModelSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_LS);
    if (raw) return { activeSlot: 'fireworks', mode: 'auto', remember: {}, ...JSON.parse(raw) };
  } catch { /* corrupt settings — reset */ }
  return { activeSlot: 'fireworks', mode: 'auto', remember: {} };
}

export function saveSettings(s: ModelSettings): void {
  localStorage.setItem(SETTINGS_LS, JSON.stringify(s));
}

export interface SlotStatus {
  status: 'empty' | 'live' | 'rejected' | 'unreachable';
  models: string[];
  maskedKey: string;
}

export function maskKey(key: string): string {
  return key.length <= 10 ? key.slice(0, 2) + '…' : `${key.slice(0, 4)}…${key.slice(-4)}`;
}

/** Fetch the model catalog for one slot (also serves as the live probe). */
export async function fetchCatalog(apiBase: string, slot: ProviderSlot, key: string): Promise<string[]> {
  const def = providerDef(slot);
  const res = await fetch(apiBase + def.modelsPath, { headers: { authorization: `Bearer ${key}` } });
  if (!res.ok) throw Object.assign(new Error(`catalog HTTP ${res.status}`), { code: `E_HTTP_${res.status}` });
  const json = (await res.json()) as { data?: Array<{ id: string }> } | Array<{ id: string }>;
  const list = Array.isArray(json) ? json : json.data ?? [];
  return list.map((m) => m.id).filter(Boolean).sort();
}

/** Apply the active slot + routing mode to the router config. */
export function applyToRouter(cfg: RouterConfig, settings: ModelSettings, key: string | undefined): void {
  cfg.provider = settings.activeSlot;
  cfg.modelOverride = settings.mode === 'pinned' ? settings.pinnedModel : undefined;
}
