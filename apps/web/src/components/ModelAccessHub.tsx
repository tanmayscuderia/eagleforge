/**
 * Model Access Hub — BYOK panel: provider slots, plan badges, model catalog,
 * routing mode (auto / pinned), all backed by lib/modelAccess + lib/secureKey.
 * Keys live only in this browser; sent solely as bearer headers to our proxy.
 */
import React, { useEffect, useState } from 'react';
import { PROVIDERS, providerDef, fetchCatalog, loadSettings, saveSettings, shortModel, type ModelSettings, type ProviderSlot } from '../lib/modelAccess';
import { loadProviderKeys, saveProviderKey, clearProviderKey } from '../lib/secureKey';

interface SlotState { status: 'empty' | 'live' | 'rejected' | 'unreachable'; models: string[]; masked: string }

const DOT: Record<SlotState['status'], string> = {
  live: 'bg-ok', rejected: 'bg-danger', unreachable: 'bg-warn', empty: 'bg-[var(--hairline)]',
};

export const ModelAccessHub: React.FC<{
  apiBase: string;
  buildSha: string;
  onClose: () => void;
  onApply: (slot: ProviderSlot, key: string | undefined, settings: ModelSettings) => void;
}> = ({ apiBase, buildSha, onClose, onApply }) => {
  const [settings, setSettings] = useState<ModelSettings>(() => loadSettings());
  const [keys, setKeys] = useState<Partial<Record<ProviderSlot, string>>>({});
  const [slots, setSlots] = useState<Partial<Record<ProviderSlot, SlotState>>>({});
  const [catalogs, setCatalogs] = useState<Partial<Record<ProviderSlot, string[]>>>({});
  const [addSlot, setAddSlot] = useState<ProviderSlot>('fireworks');
  const [keyInput, setKeyInput] = useState('');
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showCatalog, setShowCatalog] = useState(false);

  const persistSettings = (s: ModelSettings): ModelSettings => { saveSettings(s); setSettings(s); return s; };

  const probe = async (slot: ProviderSlot, key: string): Promise<'live' | 'rejected' | 'unreachable'> => {
    setSlots((prev) => ({ ...prev, [slot]: { status: 'unreachable', models: [], masked: mask(key) } }));
    try {
      const models = await fetchCatalog(apiBase, slot, key);
      setSlots((prev) => ({ ...prev, [slot]: { status: 'live', models, masked: mask(key) } }));
      setCatalogs((prev) => ({ ...prev, [slot]: models }));
      return 'live';
    } catch (e) {
      const code = String((e as Error).message);
      const status = code.includes('401') || code.includes('403') ? 'rejected' as const : 'unreachable' as const;
      setSlots((prev) => ({ ...prev, [slot]: { status, models: [], masked: mask(key) } }));
      return status;
    }
  };

  const mask = (key: string) => (key.length <= 10 ? key.slice(0, 2) + '…' : `${key.slice(0, 4)}…${key.slice(-4)}`);

  useEffect(() => {
    void (async () => {
      const stored = await loadProviderKeys();
      setKeys(stored);
      for (const [slot, key] of Object.entries(stored) as Array<[ProviderSlot, string]>) {
        void probe(slot, key);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async (): Promise<void> => {
    const def = providerDef(addSlot);
    const key = keyInput.trim();
    if (!def.keyPattern.test(key)) { setMsg(`that does not look like a ${def.label} ${def.plan} key (${def.keyHint})`); return; }
    setBusy(true);
    await saveProviderKey(addSlot, key, remember);
    setKeys((prev) => ({ ...prev, [addSlot]: key }));
    const status = await probe(addSlot, key);
    if (status === 'live') {
      const s = persistSettings({ ...settings, activeSlot: addSlot, remember: { ...settings.remember, [addSlot]: remember } });
      onApply(addSlot, key, s);
      setShowCatalog(true);
      setMsg(null);
    } else {
      setMsg(status === 'rejected' ? 'the provider rejected that key — remove it or double-check the key/plan' : 'saved, but the provider is unreachable right now — try again later');
    }
    setKeyInput('');
    setBusy(false);
  };

  const removeSlot = async (slot: ProviderSlot): Promise<void> => {
    await clearProviderKey(slot);
    setKeys((prev) => { const n = { ...prev }; delete n[slot]; return n; });
    setSlots((prev) => { const n = { ...prev }; delete n[slot]; return n; });
    setCatalogs((prev) => { const n = { ...prev }; delete n[slot]; return n; });
    if (settings.activeSlot === slot) {
      const s = persistSettings({ ...settings, activeSlot: 'fireworks', mode: 'auto', pinnedModel: undefined });
      onApply('fireworks', undefined, s);
      setMsg(`${slot} key removed — deterministic/server mode`);
    }
  };

  const pinModel = (slot: ProviderSlot, model: string): void => {
    const s = persistSettings({ ...settings, activeSlot: slot, mode: 'pinned', pinnedModel: model });
    const key = keys[slot] ?? '';
    onApply(slot, key, s);
    setMsg(`pinned ${shortModel(model)} (${providerDef(slot).label} · ${providerDef(slot).plan})`);
  };

  const setMode = (mode: 'auto' | 'pinned'): void => {
    const s = persistSettings({ ...settings, mode });
    const key = keys[s.activeSlot] ?? undefined;
    onApply(s.activeSlot, key, s);
    setMsg(mode === 'auto' ? 'routing: deterministic lanes (model per task)' : `routing: pinned to ${s.pinnedModel ?? '(pick a model)'}`);
  };

  const catalog = catalogs[settings.activeSlot] ?? [];
  const filtered = catalog.filter((m) => m.toLowerCase().includes(search.toLowerCase()));

  return (
    <div id="model-hub" className="absolute right-4 top-16 z-50 eagle-panel w-96 max-h-[80vh] overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <div className="eagle-label">Model access — bring your own key</div>
        <button className="eagle-collapse" onClick={onClose} title="Close">✕</button>
      </div>

      <div className="mt-3 space-y-2">
        {PROVIDERS.map((p) => {
          const st = slots[p.slot];
          const key = keys[p.slot];
          const active = settings.activeSlot === p.slot && key;
          return (
            <div key={p.slot} className={`eagle-panel p-2.5 ${active ? 'border-[var(--accent)]' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`inline-block h-2 w-2 rounded-full ${st ? DOT[st.status] : DOT.empty}`} title={st?.status ?? 'empty'} />
                  <div>
                    <div className="text-sm font-medium text-ink">{p.label}</div>
                    <div className="text-[10px] uppercase tracking-wider text-muted">{p.plan}</div>
                  </div>
                </div>
                {key ? (
                  <div className="flex items-center gap-1">
                    <span className="eagle-mono text-[10px] text-muted">{mask(key)}</span>
                    <button className="eagle-collapse" title={`Remove ${p.label} key`} onClick={() => void removeSlot(p.slot)}>✕</button>
                  </div>
                ) : (
                  <span className="eagle-chip bg-[var(--chip)] text-muted">not added</span>
                )}
              </div>
              {st?.status === 'live' && settings.activeSlot === p.slot && (
                <div className="mt-1 text-[11px] text-ok">● active — models loaded: {st.models.length}</div>
              )}
              {st?.status === 'rejected' && <div className="mt-1 text-[11px] text-danger">key rejected by the provider</div>}
              {st?.status === 'unreachable' && <div className="mt-1 text-[11px] text-warn">endpoint unreachable</div>}
            </div>
          );
        })}
        <div className="eagle-panel p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[var(--hairline)]" />
              <div>
                <div className="text-sm font-medium text-ink-2">Server fallback</div>
                <div className="text-[10px] uppercase tracking-wider text-muted">FIREWORKS_API_KEY env</div>
              </div>
            </div>
            <span className="eagle-chip bg-[var(--chip)] text-muted">always on</span>
          </div>
        </div>
      </div>

      <div className="mt-3 border-t border-[var(--hairline)] pt-3">
        <div className="eagle-label">Add a key</div>
        <select id="hub-provider" value={addSlot} onChange={(e) => setAddSlot(e.target.value as ProviderSlot)}
          className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm text-ink outline-none">
          {PROVIDERS.map((p) => <option key={p.slot} value={p.slot}>{p.label} — {p.plan}</option>)}
        </select>
        <input
          id="hub-key"
          type="password"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          placeholder={providerDef(addSlot).keyHint}
          className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm text-ink outline-none"
        />
        <div className="mt-1 text-[10px] text-muted">
          {addSlot.startsWith('zai') ? 'e.g. 68be…f2.secret — z.ai console → API keys' : 'e.g. fw_a1b2c3d4… — console.fireworks.ai → API keys'}
        </div>
        <label id="hub-remember-label" className="mt-1.5 flex items-center gap-2 text-xs text-ink-2">
          <input id="hub-remember" type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          remember on this device (encrypted)
        </label>
        <button id="hub-connect" className="eagle-btn eagle-btn-primary mt-1.5 w-full py-1.5" disabled={busy || !keyInput.trim()} onClick={() => void connect()}>
          {busy ? 'Verifying…' : `Connect ${providerDef(addSlot).label} · ${providerDef(addSlot).plan}`}
        </button>
        {msg && <div className="mt-1.5 text-xs text-muted">{msg}</div>}
      </div>

      {catalog.length > 0 && (
        <div className="mt-3 border-t border-[var(--hairline)] pt-3">
          <div className="flex items-center justify-between">
            <div className="eagle-label">Models ({catalog.length}) — click to pin</div>
            <button className="eagle-collapse" onClick={() => setShowCatalog((v) => !v)}>{showCatalog ? 'hide' : 'show'}</button>
          </div>
          {showCatalog && (
            <>
              <input
                id="hub-model-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="search models…"
                className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-xs text-ink outline-none"
              />
              <div className="mt-1.5 max-h-40 space-y-1 overflow-y-auto">
                {filtered.map((m, i) => (
                  <button
                    key={m}
                    className="hub-model eagle-theater-chip eagle-panel eagle-panel-hover flex w-full items-center justify-between px-2 py-1 text-left text-xs"
                    style={{ animationDelay: `${Math.min(i * 35, 500)}ms` }}
                    onClick={() => pinModel(settings.activeSlot, m)}
                  >
                    <span className="eagle-mono truncate text-ink-2" title={m}>{shortModel(m)}</span>
                    {settings.mode === 'pinned' && settings.pinnedModel === m && <span className="eagle-chip bg-ok/10 text-ok">pinned</span>}
                  </button>
                ))}
                {!filtered.length && <div className="text-xs text-muted">no models match</div>}
              </div>
            </>
          )}
        </div>
      )}

      <div className="mt-3 border-t border-[var(--hairline)] pt-3">
        <div className="eagle-label">Routing</div>
        <div className="mt-1.5 flex gap-2">
          <button
            className={`eagle-chip ${settings.mode === 'auto' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2'}`}
            onClick={() => setMode('auto')}
            title="Deterministic lanes: model chosen per task type"
          >Auto routing</button>
          <button
            className={`eagle-chip ${settings.mode === 'pinned' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2'}`}
            onClick={() => setMode('pinned')}
            title="Pin the model from the catalog above"
          >Pin model</button>
        </div>
        <p className="mt-2 text-[11px] text-muted">Keys are stored in this browser only (session memory, or encrypted with a device key when remembered). They travel solely as bearer headers to our proxy — never logged, never in snapshots, exports or the ledger. Build {buildSha.slice(0, 7)}.</p>
      </div>
    </div>
  );
};
