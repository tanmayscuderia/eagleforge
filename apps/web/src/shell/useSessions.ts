/**
 * Session persistence — IndexedDB save/restore/remove + the activity heatmap.
 * Extracted verbatim from App.tsx (behavior-preserving split).
 */
import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { useEagle } from '../state/store';
import { saveSession, listSessions, getSession, deleteSession, type StoredSession } from '../lib/storage';
import { forgetWorkspace, forgetChat } from '../lib/agentMemory';
import { speak } from '../lib/tts';
import type { ExecutionReceipt, ExecutionSnapshot, WorkspaceSpec } from '@eagle/contracts';

export function useSessions({ lastNodeOutputs, addLog, onWorkspaceReplaced }: {
  lastNodeOutputs: RefObject<Map<string, unknown>>;
  addLog: (l: string) => void;
  /** A restore IS a workspace replacement (audit P0-02) — pending recomposes and late media ops are dropped. */
  onWorkspaceReplaced?: () => number;
}) {
  const { setPlan, setWorkspaceSpec, setInputs, setWorld, setArea, setReceipt, commitSnapshot } = useEagle();
  const [sessions, setSessions] = useState<StoredSession[]>([]);

  useEffect(() => { void listSessions().then(setSessions).catch(() => undefined); }, []);

  const persist = useCallback(async (spec: WorkspaceSpec, snap: ExecutionSnapshot, rec: ExecutionReceipt | null, titleOverride?: string) => {
    const st = useEagle.getState();
    const session: StoredSession = {
      id: st.plan?.planId ?? crypto.randomUUID(),
      title: titleOverride ?? spec.title,
      savedAt: new Date().toISOString(),
      world: st.world,
      plan: st.plan,
      workspaceSpec: spec,
      inputs: st.inputs,
      nodeOutputs: [],
      snapshot: snap,
      receipt: rec,
      businessVerified: snap.businessVerification === 'passed',
    };
    await saveSession(session);
    void listSessions().then(setSessions).catch(() => undefined);
    return session.id;
  }, []);

  const removeSession = useCallback(async (id: string) => {
    const s = await getSession(id).catch(() => undefined);
    await deleteSession(id);
    setSessions((prev) => prev.filter((x) => x.id !== id));
    // MEM-04 — forget. Once NO saved session references the session's chat or
    // workspace any more, their scoped records go too (transcript, task tree,
    // facts, DuckDB tables). A workspace another session still uses stays.
    if (!s) return;
    try {
      const rest = await listSessions();
      const chats = new Set(rest.map((x) => x.world.sessionId));
      const spaces = new Set(rest.map((x) => x.world.workspaceId));
      if (!chats.has(s.world.sessionId)) await forgetChat(s.world.sessionId);
      if (!spaces.has(s.world.workspaceId)) {
        await forgetWorkspace(s.world.workspaceId);
        const { forgetWorkspaceTables } = await import('../lib/duckdb');
        await forgetWorkspaceTables(s.world.workspaceId).catch(() => undefined);
      }
    } catch { /* persistence unavailable — the session itself is already gone */ }
  }, []);

  const restoreSession = useCallback(async (id: string) => {
    const s = await getSession(id);
    if (!s) return;
    onWorkspaceReplaced?.();
    if (s.plan) setPlan(s.plan);
    else setPlan(null); // a session saved without a plan restores WITHOUT a plan — never the previous workspace's
    setWorkspaceSpec(s.workspaceSpec);
    setInputs(s.inputs);
    setWorld(s.world);
    setArea('canvas');
    if (s.snapshot) {
      // audit P0: restore the committed snapshot atomically — no model, no recompute.
      // The stored snapshot is REBASED onto the restore's own input version: the
      // user asked for exactly this state, so it is authoritative the moment it
      // lands (previously the stale inputVersion made most restores unpublishable).
      const rebased: ExecutionSnapshot = { ...s.snapshot, inputVersion: useEagle.getState().inputVersion };
      const published = commitSnapshot(rebased);
      lastNodeOutputs.current = new Map(s.snapshot.outputs ? Object.entries(s.snapshot.outputs) : []);
      setReceipt(s.receipt);
      addLog(`session restored — ${s.title} (${s.snapshot.status}${s.businessVerified ? ', verified' : ''})`);
      speak('Session restored.');
      if (!published) addLog('⚠ snapshot was stale — change an input to recompute');
    } else {
      setReceipt(s.receipt);
      addLog(`⚠ ${s.title} has no stored snapshot — change an input to recompute`);
    }
  }, [addLog, setArea, setPlan, setReceipt, setInputs, setWorkspaceSpec, setWorld, commitSnapshot, lastNodeOutputs, onWorkspaceReplaced]);

  // runs-per-day heatmap for the Home card (deterministic, from saved sessions)
  const heatmap = (() => {
    const counts = new Map<string, number>();
    for (const sess of sessions) {
      const d = new Date(sess.savedAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const arr: number[] = [];
    const labels: string[] = [];
    const today = new Date();
    for (let i = 55; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      arr.push(counts.get(key) ?? 0);
      labels.push(`${d.toDateString()} — ${counts.get(key) ?? 0} run(s)`);
    }
    return { arr, labels } as { arr: number[]; labels: string[] };
  })();

  return { sessions, setSessions, persist, removeSession, restoreSession, heatmap };
}
