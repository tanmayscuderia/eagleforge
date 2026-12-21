/**
 * The copilot — agent chat state, layered-memory hydration, the tool loop
 * (agentLoop.runAgentTurn + executeTool), studio-scoped deterministic intents,
 * and the approval gate for model-authored code.
 *
 * OWNERSHIP (audit P0 — session isolation): every turn captures an OWNER
 * token {chat, workspace, build epoch} before its first await. Tools execute
 * only while that owner is still current; replies are persisted to the
 * owner's transcript and shown only while that chat is the visible one. A
 * workspace/chat switch aborts the loop (App.invalidatePending) — whatever
 * returns late can neither execute nor paint over the new workspace.
 *
 * APPROVAL EXACTNESS (audit P0): a code approval button is bound to ONE
 * immutable proposal id. An older button can never approve a newer payload.
 *
 * VALIDATION (audit P0): `registry.invoke` does not throw on invalid OUTPUT —
 * the capability's `validation` array is the truth, and it gates every
 * success message, event and memory write.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { useEagle, routerConfig } from '../state/store';
import { runAgentTurn, type AgentThinking } from '../lib/agentLoop';
import {
  saveFact, recallFacts, findPlaybook, loadThread, appendThread, loadTasks, saveTasks,
  taskOutcomeSummary, hydrateFacts, hydratePlaybooks, renderMemoryBlock, redactSecrets, datasetFingerprint, type AgentTask,
} from '../lib/agentMemory';
import { remember, memoryBlock } from '../lib/memory';
import { renderFeasibilityBlock, checkFeasibility, suggestCapabilities } from '../lib/feasibility';
import { catalogBlock, listCapabilities, unknownCapabilitySummary, nearestIds, type KeyContext } from '../lib/actionSpace';
import { issueCodePermit, CODE_CAP_ID } from '../lib/codeCapability';
import { createCodeProposal, resolveApproval, type CodeProposal } from '../lib/codeApproval';
import type { ComposeOutcome } from '../lib/composeOutcome';
import { semanticLayout } from '../lib/workflows';
import { queryTables, listTables, describeTable } from '../lib/duckdb';
import { events } from '../lib/events';
import { jobs } from '../lib/jobs';
import type { ActionRequest, WorkspaceSelection } from '@eagle/contracts';
import type { FileKind } from '../lib/detect';

export function useAgentCopilot({
  objective, mediaFile, selection, ingestedKindsRef, currentKeys, ensureServerProbe,
  composeWorkspace, getBuildEpoch, dispatchAction, runCapabilityChip,
  runVoiceProfile, runLoudness, runContactSheet, runDescribeFrames,
  setKeyPanel, setSuggested, addLog,
}: {
  objective: string;
  mediaFile: File | null;
  selection: WorkspaceSelection | null;
  ingestedKindsRef: RefObject<FileKind[]>;
  currentKeys: () => KeyContext;
  ensureServerProbe: () => Promise<boolean>;
  /** Recompose through the RIGHT builder for the current studio — returns the REAL outcome (never a blind ok). */
  composeWorkspace: (objectiveOverride?: string) => Promise<ComposeOutcome>;
  /** The workspace build epoch — advances on every replacement; an agent turn is bound to the one it started in. */
  getBuildEpoch: () => number;
  /** Returns the REAL outcome — a rejected action is never reported as success. */
  dispatchAction: (req: ActionRequest) => Promise<{ ok: boolean; summary: string }>;
  runCapabilityChip: (id: string) => Promise<void>;
  runVoiceProfile: (file: File) => Promise<void>;
  runLoudness: (file: File) => Promise<void>;
  runContactSheet: (file: File) => Promise<void>;
  runDescribeFrames: (file: File) => Promise<void>;
  setKeyPanel: Dispatch<SetStateAction<boolean>>;
  setSuggested: Dispatch<SetStateAction<Array<{ label: string; run: () => void }>>>;
  addLog: (l: string) => void;
}) {
  const { plan, world, registry, modelStatus, newChat } = useEagle();
  const [lastReasoning, setLastReasoning] = useState<{ model: string; intent: string; dataFit: string; tools: string[]; sketch?: string } | null>(null);
  const [agentStream, setAgentStream] = useState<{ phase: string; model: string; intent: string; dataFit: string; tools: string[]; sketch?: string } | null>(null);
  const [agentMessages, setAgentMessages] = useState<Array<{ id: number; role: 'you' | 'agent' | 'tool'; text: string }>>([]);
  const agentAbortRef = useRef<AbortController | null>(null); // stop plumbing — the loop + tools see this signal
  const [agentBusy, setAgentBusy] = useState(false);
  /** Live thinking stream — the model's reasoning while the loop runs; cleared when the reply lands whole. */
  const [agentThinking, setAgentThinking] = useState<AgentThinking | null>(null);
  const [taskTree, setTaskTree] = useState<AgentTask[]>([]); // L2 task state — persisted per session
  const [memTick, setMemTick] = useState(0); // re-render tick after async memory hydration
  const [agentInput, setAgentInput] = useState('');
  const threadIdRef = useRef(0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  /** Counts started turns — the async transcript hydration must never clobber a conversation that began meanwhile. */
  const turnSeqRef = useRef(0);
  const pushMsg = useCallback((role: 'you' | 'agent' | 'tool', m: string) => {
    setAgentMessages((prev) => [...prev.slice(-40), { id: threadIdRef.current++, role, text: m }]);
  }, []);
  const copilotDownRef = useRef(false); // session-sticky: one network failure parks the loop, recovery on model-available
  /**
   * Approval gate for model-authored code (eagle.code.run.v1) — audit P0-06.
   * There is NO session-wide "approved" flag: every proposal is its own
   * immutable payload (lib/codeApproval), and approving it issues a ONE-SHOT
   * permit bound to the exact code + input tables (enforced inside the
   * capability, so no path bypasses it). A newer proposal supersedes the
   * older one — the older button becomes stale, by construction.
   */
  const pendingCodeRef = useRef<CodeProposal | null>(null);

  useEffect(() => { threadEndRef.current?.scrollIntoView({ block: 'nearest' }); }, [agentMessages]);
  useEffect(() => { if (modelStatus === 'available') copilotDownRef.current = false; }, [modelStatus]);
  // Restore the agent's persisted state after a reload or a chat/workspace
  // switch: L0 transcript (now VISIBLE — it used to be loaded only for the
  // model), L2 task tree + facts, L3 playbooks. Suggestions belong to the chat
  // that received them — a different chat starts with a clean slate.
  useEffect(() => {
    const sid = world.sessionId || 'session';
    const wId = world.workspaceId || 'workspace';
    let alive = true;
    const seqAtStart = turnSeqRef.current;
    setSuggested([]);
    void (async () => {
      const [tree, thread] = await Promise.all([loadTasks(sid), loadThread(sid), hydrateFacts(wId), hydratePlaybooks()]);
      if (!alive) return;
      setTaskTree(tree.filter((x) => x.status === 'pending' || x.status === 'running' || x.status === 'blocked'));
      if (turnSeqRef.current === seqAtStart && (useEagle.getState().world.sessionId || 'session') === sid) {
        setAgentMessages(thread.map((turn) => ({ id: threadIdRef.current++, role: turn.role, text: turn.text })));
      }
      setMemTick((t) => t + 1); // re-render the Memory panel once durable state is hydrated
    })();
    return () => { alive = false; };
  }, [world.sessionId, world.workspaceId, setSuggested]);

  /** "+ New chat" — same workspace (facts + tables stay), fresh history and task tree. */
  const agentNewChat = useCallback(() => {
    agentAbortRef.current?.abort();
    pendingCodeRef.current = null; // an approval belongs to the chat that received the proposal
    newChat(); // rotates the chat id → the hydration effect loads an empty transcript
    setAgentMessages([]);
    setTaskTree([]);
    setSuggested([]);
  }, [newChat, setSuggested]);

  /**
   * Approved code run — lands OUTSIDE the loop. Success is gated on the
   * capability's OUTPUT validation: the registry does not throw on invalid
   * output, so an unvalidated result is reported as exactly that.
   */
  const runApprovedCode = useCallback(async (proposal: CodeProposal) => {
    const { capId, input } = proposal;
    pushMsg('tool', `⏳ approved — running sandboxed code (payload ${proposal.codeHash})…`);
    try {
      const s = useEagle.getState();
      const r = await registry.invoke(capId, input, { workspaceId: s.world.workspaceId, sessionId: s.world.sessionId, runId: crypto.randomUUID(), nodeId: 'code-approved', credentials: { apiBase: routerConfig.apiBase } });
      const failed = r.validation.filter((v) => !v.valid);
      if (failed.length) {
        pushMsg('tool', `✗ ${capId} — output validation failed (${failed.map((v) => v.validator).join(', ')}) — nothing is credited`);
        addLog(`⚠ approved code run — output validation failed (${failed.map((v) => v.validator).join(', ')})`);
        return;
      }
      pushMsg('tool', `✓ ${capId} — ${JSON.stringify(r.output).slice(0, 400)}`);
      addLog('✓ approved code run — sandboxed, capped, validated');
    } catch (e) {
      pushMsg('tool', `✗ ${capId} — ${(e as Error).message}`);
      addLog(`⚠ approved code run failed: ${(e as Error).message}`);
    }
  }, [registry, pushMsg, addLog]);

  /** Agent chat — area-aware: it knows which studio it is standing in. */
  const agentAct = useCallback(async (text: string) => {
    const t = text.trim();
    if (!t) return;
    turnSeqRef.current += 1;
    // ── OWNER TOKEN (audit P0 — session isolation). Captured before the first
    // await. Every reply is persisted to THIS chat and shown only while this
    // chat is the visible one; tools additionally require the workspace and
    // the build epoch to be unchanged (`owned()`).
    const startState = useEagle.getState();
    const owner = { sessionId: startState.world.sessionId || 'session', workspaceId: startState.world.workspaceId || 'workspace', epoch: getBuildEpoch() };
    const isCurrentChat = () => (useEagle.getState().world.sessionId || 'session') === owner.sessionId;
    const owned = () => isCurrentChat()
      && (useEagle.getState().world.workspaceId || 'workspace') === owner.workspaceId
      && getBuildEpoch() === owner.epoch;
    const SUPERSEDED = { ok: false, summary: 'superseded — the workspace or chat changed while the agent was working; nothing was executed', data: { superseded: true } };
    /** A conversation reply: persisted to the owner's transcript, painted only in the owner's chat. */
    const say = (m: string) => { void appendThread(owner.sessionId, 'agent', m); if (isCurrentChat()) pushMsg('agent', m); };
    /** A transient status line — shown, never stored as a conversation turn. */
    const note = (m: string) => { if (isCurrentChat()) pushMsg('agent', m); };
    const trace = (m: string) => { if (isCurrentChat()) pushMsg('tool', m); };
    pushMsg('you', t);
    void appendThread(owner.sessionId, 'you', t); // every path persists — deterministic replies included
    const ws = plan?.workspaceId ?? '';

    // ── deterministic loop-control intents — no model call, always available ──
    const sid = owner.sessionId;
    const wId = owner.workspaceId;
    if (/^stop\b/i.test(t)) {
      if (agentAbortRef.current) { agentAbortRef.current.abort(); say('Stopping — the run will report what completed.'); }
      else say('Nothing is running right now.');
      return;
    }
    if (/what did you do|what have you done|what.*(completed|finished)|task status|where are we/i.test(t)) {
      const tree = await loadTasks(sid);
      const s = useEagle.getState();
      say([
        tree.length ? `Task tree — ${taskOutcomeSummary(tree)}` : 'No active task tree.',
        s.snapshot ? `Last run: ${s.snapshot.runId.slice(0, 8)} · execution ${s.snapshot.executionVerified ? 'verified' : 'incomplete'} · business ${s.snapshot.businessVerification ?? 'n/a'} · ${Object.keys(s.snapshot.nodeStatuses).length} nodes` : 'No runs yet.',
        `Recent events: ${events.log().slice(0, 5).map((e) => e.type).join(', ') || 'none'}.`,
      ].join('\n'));
      return;
    }
    if (/what can (you|i) do with (this|the|it)|what are (my|the) options|show.*(options|capabilities)/i.test(t)) {
      const kind = ingestedKindsRef.current[0];
      if (!kind) {
        say('No file ingested yet — drop audio, video, a table, a PDF or an archive, and I will offer the exact capability options (you click, or I run them).');
        return;
      }
      await ensureServerProbe(); // decide on probed truth, not assumptions
      if (!isCurrentChat()) return; // the user moved on while probing
      const suggestions = suggestCapabilities(registry, kind, currentKeys(), 8);
      if (!suggestions.length) { say(`No registered capabilities match this ${kind} yet — the compose path can still adapt honestly.`); return; }
      const mark = (tier: string) => (tier === 'local' ? '▶ executable now' : tier === 'needs-key' ? '🔑 needs a key' : tier === 'gateway' ? '🛰 gateway env' : '🧩 ui-only');
      say([
        `Options for this ${kind} — ${mediaFile ? mediaFile.name : 'no file ref'} (${suggestions.length}). Pick a button, or just tell me what you want and I run it:`,
        ...suggestions.map((s) => `• ${s.id} — ${s.label} [${mark(s.tier)}]`),
      ].join('\n'));
      const mk = (tier: string) => (tier === 'local' ? '▶' : tier === 'needs-key' ? '🔑' : '·');
      setSuggested(suggestions.map((s) => ({ label: `${mk(s.tier)} ${s.label}`, run: () => void runCapabilityChip(s.id) })));
      return;
    }
    let loopQuestion = t;
    if (/^(continue|carry on|resume|proceed)\b/i.test(t)) {
      const tree = await loadTasks(sid);
      if (!tree.some((x) => x.status === 'pending' || x.status === 'running')) { say('Nothing pending — the task tree is complete. What next?'); return; }
      loopQuestion = 'Continue the task tree from the first pending/running task. Mark progress with update_tasks (done/failed + note) as you go.';
    }
    if (/\bgo back\b|backtrack|re-?plan\b|redo\b/i.test(t)) {
      const tree = await loadTasks(sid);
      const target = tree.find((x) => x.status === 'running') ?? [...tree].reverse().find((x) => x.status === 'done');
      if (!target) { say('Nothing to backtrack — no task has run yet.'); return; }
      loopQuestion = `Backtrack: the step "${target.title}" was rejected by the user. Mark it failed (update_tasks op=update), re-plan the remaining steps (op=replace), and continue.`;
    }
    if (!isCurrentChat()) return; // the chat changed during the awaits above — this turn belongs to the old chat

    // ── agentic tool loop when a model may be reachable; deterministic otherwise ──
    const canLoop = !copilotDownRef.current;
    if (canLoop) {
      const abort = new AbortController();
      agentAbortRef.current = abort;
      setAgentBusy(true);
      const jobA = jobs.begin('agent loop — ' + t.slice(0, 40), 'agent');
      // Thinking stream → the UI at ≤ ~11 fps: every token is accounted for, the
      // render cost is not. Owner-bound like every other paint in this turn.
      let pendThinking: AgentThinking | null = null;
      let thinkTimer: ReturnType<typeof setTimeout> | null = null;
      const flushThinking = () => {
        thinkTimer = null;
        const next = pendThinking;
        pendThinking = null;
        if (next && isCurrentChat()) setAgentThinking(next);
      };
      const emitThinking = (next: AgentThinking) => {
        pendThinking = next;
        if (thinkTimer == null) thinkTimer = setTimeout(flushThinking, 90);
      };
      const clearThinking = () => {
        if (thinkTimer != null) { clearTimeout(thinkTimer); thinkTimer = null; }
        pendThinking = null;
        setAgentThinking(null);
      };
      try {
      note('Operating the kernel…');
      // Layered memory: L0 thread (persisted) · L1 episodic · L2 facts + tree · L3 playbook
      const [hist, tree, facts, playbooks] = await Promise.all([
        loadThread(sid), loadTasks(sid), hydrateFacts(wId), hydratePlaybooks(),
      ]);
      if (!isCurrentChat()) { jobs.supersede(jobA, 'the chat changed while the agent was preparing'); return; }
      setTaskTree(tree);
      const memoryText = renderMemoryBlock({
        episodic: memoryBlock(owner.sessionId, 6),
        facts: recallFacts(facts, loopQuestion),
        playbook: findPlaybook(playbooks, loopQuestion),
      }, { currentDatasetHash: useEagle.getState().pricingCsvText ? datasetFingerprint(useEagle.getState().pricingCsvText) : undefined });
      // Key classes for THIS run — ONE resolver shared with the chips and compose, on probed truth.
      await ensureServerProbe();
      const loopKeys: KeyContext = currentKeys();
      const outcome = await runAgentTurn({
        config: routerConfig,
        question: loopQuestion,
        taskTree: tree,
        memoryText,
        history: hist.slice(-8).map((h) => ({ role: h.role, text: h.text })),
        signal: abort.signal,
        onTasks: (next) => { setTaskTree(next); void saveTasks(sid, next); },
        onThinking: emitThinking,
        workspaceBrief: (() => {
          const s = useEagle.getState();
          return [
            `title: ${s.workspaceSpec?.title ?? 'none'} · workspaceId: ${s.plan?.workspaceId ?? 'none'} · rev: ${s.workspaceSpec?.revision ?? 0}`,
            `objective: ${s.world.intent.goal || 'none'}${s.world.intent.successCriteria.length ? ` · recipe steps (guided — resolve each to real tools, never fake one): ${s.world.intent.successCriteria.join(' | ').slice(0, 400)}` : ''}`,
            `inputs: ${JSON.stringify(s.inputs).slice(0, 260)}`,
            `verification: ${s.snapshot?.businessVerification ?? 'unknown'} · selection: ${selection ? `${selection.componentId}:${selection.key ?? ''}` : 'none'}`,
            `file: ${mediaFile?.name ?? 'none'} · artifacts: ${s.world.artifacts.length} · events: ${events.log().slice(0, 5).map((e) => e.type).join(',')}`,
            `stt: ${mediaFile
              ? loopKeys.hasFireworksKey
                ? 'READY — eagle.audio.transcribe.v1 (whisper-v3 via proxy, best quality); eagle.audio.transcribe.local.v1 also works (local whisper, no key)'
                : 'READY (local, NO key needed) — eagle.audio.transcribe.local.v1 runs whisper in-browser on this file (fileRef "active"); whisper-v3 would additionally need a FIREWORKS key'
              : 'no audio file ingested — drop one and the options appear'} · files: ${mediaFile ? `${mediaFile.name} (ref "active")` : 'none'} · ingested kinds: ${ingestedKindsRef.current.join(',') || 'none'}`,
            renderFeasibilityBlock(registry, ingestedKindsRef.current, loopKeys),
          ].join('\n');
        })(),
        catalogBlock: catalogBlock(registry, loopKeys),
        executeTool: async (name, args) => {
          // OWNER GUARD — a tool may act only while the chat, workspace and build
          // epoch it was planned in are still current (audit P0 — session isolation)
          if (!owned()) return SUPERSEDED;
          if (name === 'get_workspace_state') {
            const s = useEagle.getState();
            return { ok: true, summary: 'workspace state read', data: { title: s.workspaceSpec?.title, workspaceId: s.plan?.workspaceId, revision: s.workspaceSpec?.revision, inputs: s.inputs, files: mediaFile ? [{ name: mediaFile.name, kind: mediaFile.type || 'media', ref: 'active' }] : [], nodeStatuses: s.snapshot?.nodeStatuses ?? {}, businessVerification: s.snapshot?.businessVerification, events: events.log().slice(0, 6).map((e) => e.type), selection } };
          }
          if (name === 'check_feasibility') {
            // COOP-05 — the deterministic possibility oracle: zero model calls, zero execution
            const v = checkFeasibility(registry, String(args.ask ?? ''), loopKeys);
            return { ok: true, summary: `feasibility: ${v.verdict}${v.id ? ` (${v.id})` : ''}`, data: v };
          }
          if (name === 'list_capabilities') {
            const items = listCapabilities(registry, typeof args.query === 'string' ? args.query : undefined, loopKeys);
            return { ok: true, summary: `${items.length} capabilities listed`, data: { capabilities: items } };
          }
          if (name === 'compose_workspace') {
            // The ONE build the agent may start itself. The build epoch advances
            // by design, so the owner re-syncs on success — the answer is the
            // REAL outcome (audit P0): a missing dataset, a stale run or a
            // media/document studio is reported as such, never as ok:true.
            if (!isCurrentChat()) return SUPERSEDED;
            const r = await composeWorkspace(String(args.objective ?? t));
            if (isCurrentChat()) owner.epoch = getBuildEpoch();
            if (r.ok) addLog(`✓ ${r.summary}`);
            else addLog(`⚠ compose_workspace — ${r.summary}`);
            return r.ok ? { ok: true, summary: r.summary } : { ok: false, summary: r.summary, data: { reason: r.reason } };
          }
          if (name === 'dispatch_action') {
            // REAL outcome (audit P0-05): resolves when the kernel has applied
            // (or rejected) the action — never a blind "dispatched".
            if (!owned()) return SUPERSEDED;
            const r = await dispatchAction({ actionId: crypto.randomUUID(), workspaceId: owner.workspaceId, baseRevision: Number(args.baseRevision ?? 0), actionType: String(args.actionType) as never, arguments: (args.arguments ?? {}) as Record<string, unknown> });
            return r;
          }
          if (name === 'run_capability') {
            const capId = String(args.capabilityId ?? '');
            // CLOSED VOCABULARY GUARD — an unknown id never reaches invoke; the
            // loop gets did-you-mean over the REAL registry and self-corrects.
            const guard = unknownCapabilitySummary(registry, capId);
            if (guard) return { ok: false, summary: guard, data: { nearest: nearestIds(registry, capId) } };
            // APPROVAL GATE (audit P0-06) — every model-authored code proposal
            // needs its OWN one-shot approval of the exact payload. The button is
            // bound to THIS proposal's id: an older button can never approve a
            // newer payload (lib/codeApproval).
            if (capId === CODE_CAP_ID) {
              const input = structuredClone((args.input ?? {}) as Record<string, unknown>);
              const code = String(input.code ?? '');
              if (!code) return { ok: false, summary: 'eagle.code.run.v1 needs input.code — propose the exact function body first' };
              const proposal = createCodeProposal(capId, input, { sessionId: owner.sessionId, workspaceId: owner.workspaceId });
              const previous = pendingCodeRef.current;
              pendingCodeRef.current = proposal; // a newer proposal ALWAYS supersedes the older one
              if (previous) addLog('ℹ a newer code proposal superseded the previous one — its approval button is now stale');
              setSuggested((prev) => [...prev, {
                label: `✅ Approve THIS code (one-shot) · ${proposal.preview}`,
                run: () => {
                  // the click resolves against the id THIS button was rendered with — never "whatever is pending now"
                  const now = useEagle.getState().world;
                  const verdict = resolveApproval(pendingCodeRef.current, proposal.id, { sessionId: now.sessionId, workspaceId: now.workspaceId });
                  if (verdict.ok) pendingCodeRef.current = null; // consumed — a stale/foreign click leaves the current proposal intact
                  if (!verdict.ok) {
                    const why = verdict.reason === 'stale' ? 'a newer code proposal replaced the one this button was shown for'
                      : verdict.reason === 'owner' ? 'this proposal belongs to another chat or workspace'
                      : 'the proposal was already handled or revoked';
                    pushMsg('tool', `✗ approval rejected — ${why}; nothing ran`);
                    addLog(`⚠ approval rejected (${verdict.reason}) — no code ran`);
                    return;
                  }
                  void issueCodePermit(String(verdict.proposal.input.code ?? ''), verdict.proposal.input.inputTables as Record<string, unknown> | undefined).then(() => runApprovedCode(verdict.proposal));
                },
              }]);
              return { ok: false, summary: 'eagle.code.run.v1 requires user APPROVAL of THIS exact payload (the code is model-authored). An approval button was shown — do not re-attempt until the user approves; an approved permit is one-shot and bound to this code + tables.', data: { codePreview: code.slice(0, 400), proposalId: proposal.id, codeHash: proposal.codeHash } };
            }
            try {
              const r = await registry.invoke(capId, (args.input ?? {}) as Record<string, unknown>, { workspaceId: owner.workspaceId, sessionId: owner.sessionId, runId: crypto.randomUUID(), nodeId: 'copilot', credentials: { apiBase: routerConfig.apiBase, eagleGatewayUrl: `${routerConfig.apiBase}/eagle`, ...(loopKeys.hasFireworksKey && routerConfig.fireworksKey ? { sttKey: routerConfig.fireworksKey } : {}) } });
              // OUTPUT VALIDATION IS THE TRUTH — the registry does not throw on an
              // invalid output; it reports it. Nothing invalid is ever "validated".
              const failed = r.validation.filter((v) => !v.valid);
              if (failed.length) {
                return { ok: false, summary: `${capId} ran but OUTPUT VALIDATION failed (${failed.map((v) => `${v.validator}${v.details ? `: ${v.details}` : ''}`).join('; ')}) — the result is not credited`, data: { output: r.output, validation: r.validation } };
              }
              return { ok: true, summary: `${capId} executed + validated`, data: r.output };
            } catch (e) {
              // honest failure — the compiler already gave the loop the unlock sentence
              return { ok: false, summary: `${capId} failed: ${(e as Error).message} — run check_feasibility before any retry.` };
            }
          }
          if (name === 'propose_actions') {
            if (!owned()) return SUPERSEDED;
            const actions = (args.actions as Array<{ label: string; actionType: string; arguments?: Record<string, unknown> }>) ?? [];
            setSuggested(actions.filter((a) => a.label && a.actionType).map((a) => ({ label: a.label, run: () => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: owner.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType: a.actionType as never, arguments: (a.arguments ?? {}) as Record<string, unknown> }) })));
            return { ok: true, summary: `${actions.length} suggested actions shown to the user` };
          }
          if (name === 'save_memory') {
            const kind = String(args.kind ?? 'fact');
            const rawText = String(args.text ?? '');
            if (redactSecrets(rawText) !== rawText) return { ok: false, summary: 'that looked like a credential — secrets are never stored as memory; restate the fact without the key' };
            // PROVENANCE: a model-stated fact is a DRAFT. It earns `verified` only
            // when it cites the CURRENT published, validator-passed run by id.
            const cur = useEagle.getState();
            const snap = cur.snapshot;
            const verifiedRun = snap && snap.executionVerified && snap.businessVerification !== 'failed' && rawText.includes(snap.runId.slice(0, 8)) ? snap : null;
            const list = await saveFact(wId, kind, rawText, verifiedRun
              ? { verified: true, runId: verifiedRun.runId, datasetHash: cur.pricingCsvText ? datasetFingerprint(cur.pricingCsvText) : undefined }
              : { verified: false });
            remember(owner.sessionId, kind, rawText.slice(0, 220));
            return { ok: true, summary: `saved [${kind}] as ${verifiedRun ? `VERIFIED (cites published run ${verifiedRun.runId.slice(0, 8)})` : 'a draft — model-stated facts stay unverified until a kernel run confirms them'} — ${list.length} durable facts on this workspace` };
          }
          if (name === 'inspect_run') {
            const s = useEagle.getState();
            const snap = s.snapshot
              ? { runId: s.snapshot.runId, inputVersion: s.snapshot.inputVersion, executionVerified: s.snapshot.executionVerified, businessVerification: s.snapshot.businessVerification }
              : null;
            return {
              ok: true,
              summary: 'execution record read (ground truth)',
              data: {
                snapshot: snap,
                nodes: s.snapshot?.nodeStatuses ?? {},
                events: events.log().slice(0, 8).map((e) => ({ type: e.type, at: e.timestamp, origin: e.origin })),
                receiptModelCalls: s.receipt?.modelCalls?.length ?? 0,
              },
            };
          }
          if (name === 'query_data') {
            try {
              const rows = await queryTables(String(args.sql ?? ''));
              return { ok: true, summary: `${rows.length} rows (cap 200)`, data: { rows: rows.slice(0, 50), rowCount: rows.length } };
            } catch (e) {
              return { ok: false, summary: `sql rejected or failed: ${(e as Error).message}` };
            }
          }
          if (name === 'list_tables') {
            const tables = await listTables();
            const withSchema = await Promise.all(tables.slice(0, 10).map(async (tb) => ({ name: tb.name, kind: tb.kind, columns: await describeTable(tb.name).catch(() => []) })));
            return { ok: true, summary: `${tables.length} tables registered`, data: { tables: withSchema } };
          }
          return { ok: false, summary: `unknown tool ${name}` };
        },
      });
      // L0 thread persistence — `say` writes every reply to the OWNER's transcript
      for (const tr of outcome.toolTrace) trace(`${tr.ok ? '✓' : '✗'} ${tr.name} — ${tr.summary}`);
      if (outcome.servedModel) remember(owner.sessionId, 'compose', `copilot loop via ${outcome.servedModel}`);
      if (outcome.proposedActions.length && owned()) {
        const seenA = new Set<string>();
        setSuggested(outcome.proposedActions.filter((a) => { if (seenA.has(a.label)) return false; seenA.add(a.label); return true; }).map((a) => ({ label: a.label, run: () => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: owner.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType: a.actionType as never, arguments: a.arguments }) })));
      }
      for (const r of outcome.replies) say(r);
      if (!outcome.replies.length && outcome.proposedActions.length) say('Done — pick a next step below.');
      if (!outcome.replies.length && !outcome.proposedActions.length) say('No tool path found — the deterministic chips below still work.');
      if (outcome.stopped) jobs.cancel(jobA, isCurrentChat() ? 'stopped by user' : 'stopped — the chat or workspace changed');
      else jobs.done(jobA, `${outcome.toolTrace.length} tools · ${outcome.reflections} re-plan(s)`);
      return;
      } catch (loopError) {
        jobs.fail(jobA, (loopError as Error).message);
        copilotDownRef.current = true; // park the loop — recovers when the model returns
        trace(`✗ copilot loop — ${(loopError as Error).message}`);
        addLog(`⚠ copilot loop unavailable (${(loopError as Error).message}) — deterministic answers continue`);
      } finally {
        // only the turn that owns the slot releases it — a newer turn in a newer chat keeps its own controller
        if (agentAbortRef.current === abort) {
          setAgentBusy(false);
          clearThinking(); // the reply has landed whole — the stream is over
          agentAbortRef.current = null;
        }
      }
    }

    // ── AUDIO studio: audio-scoped actions, answers from the audio snapshot ──
    if (ws === 'audio-studio' && mediaFile) {
      if (/profile|pitch|delivery|voice|psychometric|analyse|analyze/i.test(t)) {
        note('Running the voice profile — local WebAudio DSP, nothing uploaded.');
        await runVoiceProfile(mediaFile);
        return;
      }
      if (/loud|energy|volume|bars/i.test(t)) {
        note('Computing the loudness profile per second.');
        await runLoudness(mediaFile);
        return;
      }
      note('Reading this audio\'s analysis…');
      await agentExplain(t, ws, say);
      return;
    }

    // ── VIDEO studio ──
    if (ws === 'video-inspector' && mediaFile) {
      if (/sheet|thumbnail|frames/i.test(t)) {
        note('Sampling frames for the contact sheet.');
        await runContactSheet(mediaFile);
        return;
      }
      if (/describe|vision|see|ai/i.test(t)) {
        note('Describing key frames with the vision model.');
        await runDescribeFrames(mediaFile);
        return;
      }
      note('Reading this video\'s inspection…');
      await agentExplain(t, ws, say);
      return;
    }

    // ── DOCUMENT studio: answers from the extracted text ──
    if (ws === 'document-studio') {
      note('Reading the extracted document…');
      await agentExplain(t, ws, say);
      return;
    }

    // ── TABLE (analytics/pricing): add-a-chart (incremental), explain, recompose ──
    const chart = /\bpie\b|donut/i.test(t) ? 'pie' : /\bbar\b/i.test(t) ? 'barchart' : /\bline\b/i.test(t) ? 'line' : null;
    if (chart && /chart|plot|graph|make|show|use|as a/i.test(t)) {
      const s = useEagle.getState();
      const srcChart = (s.workspaceSpec?.components ?? []).find((c) => ['barchart', 'line', 'pie'].includes(c.type));
      if (srcChart && s.workspaceSpec && /add|another|also|instead|turn|change|switch/i.test(t)) {
        // INCREMENTAL (audit Phase 6): the chart joins the WORKING workspace —
        // same committed data, inputs and execution state; nothing is rebuilt.
        const added = semanticLayout([{ ...structuredClone(srcChart), id: `${chart}-${Date.now()}`, type: chart as never, props: { ...srcChart.props, label: `${String(srcChart.props?.label ?? 'Breakdown')} · ${chart}` } }])[0];
        const r = await dispatchAction({ actionId: crypto.randomUUID(), workspaceId: owner.workspaceId, baseRevision: s.workspaceSpec.revision, actionType: 'component.add', arguments: { component: added } });
        say(r.ok ? `Added a ${chart} to this workspace — bound to the same committed result, nothing rebuilt.` : `The kernel rejected that chart: ${r.summary}`);
        return;
      }
      note(`Recomposing with a ${chart} — the deterministic kernel executes it.`);
      const chartOutcome = await composeWorkspace(`${objective}, as a ${chart}`);
      say(chartOutcome.ok ? chartOutcome.summary : `⚠ ${chartOutcome.summary}`);
      return;
    }
    if (/^explain|^why|^what does|^read the/i.test(t) || ws === 'document-studio') {
      note('Reading the committed snapshot…');
      await agentExplain(t, ws, say);
      return;
    }
    note('Recomposing the workspace with your words — stage A lands instantly, the model upgrades it.');
    const finalOutcome = await composeWorkspace(t);
    say(finalOutcome.ok ? finalOutcome.summary : `⚠ ${finalOutcome.summary}`);
  }, [plan, objective, mediaFile, composeWorkspace, getBuildEpoch, runVoiceProfile, runLoudness, runContactSheet, runDescribeFrames, modelStatus, selection, registry, currentKeys, runCapabilityChip, ensureServerProbe]); // dispatchAction/agentExplain are later consts — safe at call time

  /** The agent reads the CURRENT studio's committed outputs and answers (through the owner-aware `say`). */
  const agentExplain = useCallback(async (question: string, ws: string, say: (m: string) => void) => {
    const st = useEagle.getState();
    const outputs = JSON.stringify(st.snapshot?.outputs ?? {}).slice(0, 1200);
    const meta = ws === 'audio-studio' ? 'This is an AUDIO workspace — answer about the audio analysis.' : ws === 'video-inspector' ? 'This is a VIDEO workspace — answer about the video inspection.' : ws === 'document-studio' ? 'This is a DOCUMENT workspace — answer from the extracted text.' : 'This is a TABLE workspace — answer from the aggregated rows.';
    const { understandDocument } = await import('../lib/workflows');
    const ai = await understandDocument({ name: `${st.workspaceSpec?.title ?? 'workspace'} — ${ws}`, pages: 1, words: outputs.length, excerpt: `${meta}\nCommitted outputs: ${outputs}\nQuestion: ${question}` });
    remember(useEagle.getState().world.sessionId, 'compose', `agent answered about ${ws} via ${ai.servedModel ?? 'model'}`);
    say(ai.summary || 'could not read the snapshot right now');
  }, [pushMsg]);

  return {
    agentStream, setAgentStream, agentMessages, pushMsg, agentBusy, agentThinking, taskTree, memTick,
    agentInput, setAgentInput, lastReasoning, setLastReasoning, threadEndRef, agentAbortRef, agentAct, agentNewChat,
  };
}
