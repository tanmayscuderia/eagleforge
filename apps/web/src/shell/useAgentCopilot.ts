/**
 * The copilot — agent chat state, layered-memory hydration, the tool loop
 * (agentLoop.runAgentTurn + executeTool), studio-scoped deterministic intents,
 * and the approval gate for model-authored code. Extracted verbatim from
 * App.tsx (behavior-preserving split — bodies and dep arrays unchanged).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { useEagle, routerConfig } from '../state/store';
import { runAgentTurn } from '../lib/agentLoop';
import {
  saveFact, recallFacts, findPlaybook, loadThread, appendThread, loadTasks, saveTasks,
  taskOutcomeSummary, hydrateFacts, hydratePlaybooks, renderMemoryBlock, type AgentTask,
} from '../lib/agentMemory';
import { remember, memoryBlock } from '../lib/memory';
import { renderFeasibilityBlock, checkFeasibility, suggestCapabilities } from '../lib/feasibility';
import { catalogBlock, listCapabilities, unknownCapabilitySummary, nearestIds, type KeyContext } from '../lib/actionSpace';
import { issueCodePermit, CODE_CAP_ID } from '../lib/codeCapability';
import { semanticLayout } from '../lib/workflows';
import { queryTables, listTables, describeTable } from '../lib/duckdb';
import { events } from '../lib/events';
import { jobs } from '../lib/jobs';
import type { ActionRequest, WorkspaceSelection } from '@eagle/contracts';
import type { FileKind } from '../lib/detect';

export function useAgentCopilot({
  objective, mediaFile, selection, ingestedKindsRef, currentKeys, ensureServerProbe,
  buildWorkspace, dispatchAction, runCapabilityChip,
  runVoiceProfile, runLoudness, runContactSheet, runDescribeFrames,
  setKeyPanel, setSuggested, addLog,
}: {
  objective: string;
  mediaFile: File | null;
  selection: WorkspaceSelection | null;
  ingestedKindsRef: RefObject<FileKind[]>;
  currentKeys: () => KeyContext;
  ensureServerProbe: () => Promise<boolean>;
  buildWorkspace: (objectiveOverride?: string) => Promise<string | null>;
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
  const { plan, world, registry, modelStatus } = useEagle();
  const [lastReasoning, setLastReasoning] = useState<{ model: string; intent: string; dataFit: string; tools: string[]; sketch?: string } | null>(null);
  const [agentStream, setAgentStream] = useState<{ phase: string; model: string; intent: string; dataFit: string; tools: string[]; sketch?: string } | null>(null);
  const [agentMessages, setAgentMessages] = useState<Array<{ id: number; role: 'you' | 'agent' | 'tool'; text: string }>>([]);
  const agentAbortRef = useRef<AbortController | null>(null); // stop plumbing — the loop + tools see this signal
  const [agentBusy, setAgentBusy] = useState(false);
  const [taskTree, setTaskTree] = useState<AgentTask[]>([]); // L2 task state — persisted per session
  const [memTick, setMemTick] = useState(0); // re-render tick after async memory hydration
  const [agentInput, setAgentInput] = useState('');
  const threadIdRef = useRef(0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const pushMsg = useCallback((role: 'you' | 'agent' | 'tool', m: string) => {
    setAgentMessages((prev) => [...prev.slice(-40), { id: threadIdRef.current++, role, text: m }]);
  }, []);
  const copilotDownRef = useRef(false); // session-sticky: one network failure parks the loop, recovery on model-available
  /**
   * Approval gate for model-authored code (eagle.code.run.v1) — audit P0-06.
   * There is NO session-wide "approved" flag: every proposal is its own pending
   * payload, and approving it issues a ONE-SHOT permit bound to the exact code +
   * input tables (enforced inside the capability, so no path bypasses it).
   */
  const pendingCodeRef = useRef<{ id: string; input: Record<string, unknown>; label: string } | null>(null);

  useEffect(() => { threadEndRef.current?.scrollIntoView({ block: 'nearest' }); }, [agentMessages]);
  useEffect(() => { if (modelStatus === 'available') copilotDownRef.current = false; }, [modelStatus]);
  // Restore the agent's persisted state (L0 thread + L2 task tree + L2 facts + L3 playbooks)
  // after a reload — unfinished tasks reappear so "continue" picks up mid-task.
  useEffect(() => {
    const sid = world.sessionId || 'session';
    let alive = true;
    void (async () => {
      const [tree] = await Promise.all([loadTasks(sid), hydrateFacts(world.workspaceId || 'workspace'), hydratePlaybooks()]);
      if (alive) {
        setTaskTree(tree.filter((x) => x.status === 'pending' || x.status === 'running' || x.status === 'blocked'));
        setMemTick((t) => t + 1); // re-render the Memory panel once durable state is hydrated
      }
    })();
    return () => { alive = false; };
  }, [world.sessionId, world.workspaceId]);

  /** Approval-gated code run — the human-approved invocation lands OUTSIDE the loop. */
  const runApprovedCode = useCallback(async (capId: string, input: Record<string, unknown>) => {
    pushMsg('tool', '⏳ approved — running sandboxed code…');
    try {
      const r = await registry.invoke(capId, input, { workspaceId: useEagle.getState().world.workspaceId, sessionId: useEagle.getState().world.sessionId, runId: crypto.randomUUID(), nodeId: 'code-approved', credentials: { apiBase: routerConfig.apiBase } });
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
    const reply = (m: string) => pushMsg('agent', m);
    pushMsg('you', t);
    const ws = plan?.workspaceId ?? '';

    // ── deterministic loop-control intents — no model call, always available ──
    const sid = world.sessionId || 'session';
    const wId = useEagle.getState().world.workspaceId || 'workspace';
    if (/^stop\b/i.test(t)) {
      if (agentAbortRef.current) { agentAbortRef.current.abort(); reply('Stopping — the run will report what completed.'); }
      else reply('Nothing is running right now.');
      return;
    }
    if (/what did you do|what have you done|what.*(completed|finished)|task status|where are we/i.test(t)) {
      const tree = await loadTasks(sid);
      const s = useEagle.getState();
      reply([
        tree.length ? `Task tree — ${taskOutcomeSummary(tree)}` : 'No active task tree.',
        s.snapshot ? `Last run: ${s.snapshot.runId.slice(0, 8)} · execution ${s.snapshot.executionVerified ? 'verified' : 'incomplete'} · business ${s.snapshot.businessVerification ?? 'n/a'} · ${Object.keys(s.snapshot.nodeStatuses).length} nodes` : 'No runs yet.',
        `Recent events: ${events.log().slice(0, 5).map((e) => e.type).join(', ') || 'none'}.`,
      ].join('\n'));
      return;
    }
    if (/what can (you|i) do with (this|the|it)|what are (my|the) options|show.*(options|capabilities)/i.test(t)) {
      const kind = ingestedKindsRef.current[0];
      if (!kind) {
        reply('No file ingested yet — drop audio, video, a table, a PDF or an archive, and I will offer the exact capability options (you click, or I run them).');
        return;
      }
      await ensureServerProbe(); // decide on probed truth, not assumptions
      const suggestions = suggestCapabilities(registry, kind, currentKeys(), 8);
      if (!suggestions.length) { reply(`No registered capabilities match this ${kind} yet — the compose path can still adapt honestly.`); return; }
      const mark = (tier: string) => (tier === 'local' ? '▶ executable now' : tier === 'needs-key' ? '🔑 needs a key' : tier === 'gateway' ? '🛰 gateway env' : '🧩 ui-only');
      reply([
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
      if (!tree.some((x) => x.status === 'pending' || x.status === 'running')) { reply('Nothing pending — the task tree is complete. What next?'); return; }
      loopQuestion = 'Continue the task tree from the first pending/running task. Mark progress with update_tasks (done/failed + note) as you go.';
    }
    if (/\bgo back\b|backtrack|re-?plan\b|redo\b/i.test(t)) {
      const tree = await loadTasks(sid);
      const target = tree.find((x) => x.status === 'running') ?? [...tree].reverse().find((x) => x.status === 'done');
      if (!target) { reply('Nothing to backtrack — no task has run yet.'); return; }
      loopQuestion = `Backtrack: the step "${target.title}" was rejected by the user. Mark it failed (update_tasks op=update), re-plan the remaining steps (op=replace), and continue.`;
    }

    // ── agentic tool loop when a model may be reachable; deterministic otherwise ──
    const canLoop = !copilotDownRef.current;
    if (canLoop) {
      const abort = new AbortController();
      agentAbortRef.current = abort;
      setAgentBusy(true);
      const jobA = jobs.begin('agent loop — ' + t.slice(0, 40), 'agent');
      try {
      reply('Operating the kernel…');
      // Layered memory: L0 thread (persisted) · L1 episodic · L2 facts + tree · L3 playbook
      const [hist, tree, facts, playbooks] = await Promise.all([
        loadThread(sid), loadTasks(sid), hydrateFacts(wId), hydratePlaybooks(),
      ]);
      setTaskTree(tree);
      const memoryText = renderMemoryBlock({
        episodic: memoryBlock(world.sessionId, 6),
        facts: recallFacts(facts, loopQuestion),
        playbook: findPlaybook(playbooks, loopQuestion),
      });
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
        workspaceBrief: (() => {
          const s = useEagle.getState();
          return [
            `title: ${s.workspaceSpec?.title ?? 'none'} · workspaceId: ${s.plan?.workspaceId ?? 'none'} · rev: ${s.workspaceSpec?.revision ?? 0}`,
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
          if (name === 'compose_workspace') { await buildWorkspace(String(args.objective ?? t)); return { ok: true, summary: 'workspace rebuilt through the kernel — stage A committed; stage B runs only when a model is reachable' }; }
          if (name === 'dispatch_action') {
            // REAL outcome (audit P0-05): resolves when the kernel has applied
            // (or rejected) the action — never a blind "dispatched".
            const r = await dispatchAction({ actionId: crypto.randomUUID(), workspaceId: useEagle.getState().world.workspaceId, baseRevision: Number(args.baseRevision ?? 0), actionType: String(args.actionType) as never, arguments: (args.arguments ?? {}) as Record<string, unknown> });
            return r;
          }
          if (name === 'run_capability') {
            const capId = String(args.capabilityId ?? '');
            // CLOSED VOCABULARY GUARD — an unknown id never reaches invoke; the
            // loop gets did-you-mean over the REAL registry and self-corrects.
            const guard = unknownCapabilitySummary(registry, capId);
            if (guard) return { ok: false, summary: guard, data: { nearest: nearestIds(registry, capId) } };
            // APPROVAL GATE (audit P0-06) — every model-authored code proposal
            // needs its OWN one-shot approval of the exact payload. There is no
            // reusable "approved" state; the permit is enforced in the capability.
            if (capId === CODE_CAP_ID) {
              const input = (args.input ?? {}) as Record<string, unknown>;
              const code = String(input.code ?? '');
              if (!code) return { ok: false, summary: 'eagle.code.run.v1 needs input.code — propose the exact function body first' };
              pendingCodeRef.current = { id: capId, input, label: 'code run' };
              setSuggested((prev) => [...prev, { label: '✅ Approve THIS code payload (one-shot)', run: () => {
                const p = pendingCodeRef.current;
                pendingCodeRef.current = null;
                if (!p) return;
                void issueCodePermit(String(p.input.code ?? ''), p.input.inputTables as Record<string, unknown> | undefined).then(() => runApprovedCode(p.id, p.input));
              } }]);
              return { ok: false, summary: 'eagle.code.run.v1 requires user APPROVAL of THIS exact payload (the code is model-authored). An approval button was shown — do not re-attempt until the user approves; an approved permit is one-shot and bound to this code + tables.', data: { codePreview: code.slice(0, 400) } };
            }
            try {
              const r = await registry.invoke(capId, (args.input ?? {}) as Record<string, unknown>, { workspaceId: useEagle.getState().world.workspaceId, sessionId: useEagle.getState().world.sessionId, runId: crypto.randomUUID(), nodeId: 'copilot', credentials: { apiBase: routerConfig.apiBase, eagleGatewayUrl: `${routerConfig.apiBase}/eagle`, ...(loopKeys.hasFireworksKey && routerConfig.fireworksKey ? { sttKey: routerConfig.fireworksKey } : {}) } });
              return { ok: true, summary: `${capId} executed + validated`, data: r.output };
            } catch (e) {
              // honest failure — the compiler already gave the loop the unlock sentence
              return { ok: false, summary: `${capId} failed: ${(e as Error).message} — run check_feasibility before any retry.` };
            }
          }
          if (name === 'propose_actions') {
            const actions = (args.actions as Array<{ label: string; actionType: string; arguments?: Record<string, unknown> }>) ?? [];
            setSuggested(actions.filter((a) => a.label && a.actionType).map((a) => ({ label: a.label, run: () => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: useEagle.getState().world.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType: a.actionType as never, arguments: (a.arguments ?? {}) as Record<string, unknown> }) })));
            return { ok: true, summary: `${actions.length} suggested actions shown to the user` };
          }
          if (name === 'save_memory') {
            const kind = String(args.kind ?? 'fact');
            const text = String(args.text ?? '');
            const list = await saveFact(wId, kind, text);
            remember(world.sessionId, kind, text.slice(0, 220));
            return { ok: true, summary: `saved [${kind}] — ${list.length} durable facts on this workspace` };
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
      for (const tr of outcome.toolTrace) pushMsg('tool', `${tr.ok ? '✓' : '✗'} ${tr.name} — ${tr.summary}`);
      if (outcome.servedModel) remember(useEagle.getState().world.sessionId, 'compose', `copilot loop via ${outcome.servedModel}`);
      // L0 thread persistence — the conversation survives reloads
      void appendThread(sid, 'you', t);
      for (const r of outcome.replies) void appendThread(sid, 'agent', r);
      if (outcome.proposedActions.length) {
        const seenA = new Set<string>();
        setSuggested(outcome.proposedActions.filter((a) => { if (seenA.has(a.label)) return false; seenA.add(a.label); return true; }).map((a) => ({ label: a.label, run: () => dispatchAction({ actionId: crypto.randomUUID(), workspaceId: useEagle.getState().world.workspaceId, baseRevision: useEagle.getState().workspaceSpec?.revision ?? 0, actionType: a.actionType as never, arguments: a.arguments }) })));
      }
      for (const r of outcome.replies) reply(r);
      if (!outcome.replies.length && outcome.proposedActions.length) reply('Done — pick a next step below.');
      if (!outcome.replies.length && !outcome.proposedActions.length) reply('No tool path found — the deterministic chips below still work.');
      if (outcome.stopped) jobs.cancel(jobA, 'stopped by user'); else jobs.done(jobA, `${outcome.toolTrace.length} tools · ${outcome.reflections} re-plan(s)`);
      return;
      } catch (loopError) {
        jobs.fail(jobA, (loopError as Error).message);
        copilotDownRef.current = true; // park the loop — recovers when the model returns
        pushMsg('tool', `✗ copilot loop — ${(loopError as Error).message}`);
        addLog(`⚠ copilot loop unavailable (${(loopError as Error).message}) — deterministic answers continue`);
      } finally {
        setAgentBusy(false);
        agentAbortRef.current = null;
      }
    }

    // ── AUDIO studio: audio-scoped actions, answers from the audio snapshot ──
    if (ws === 'audio-studio' && mediaFile) {
      if (/profile|pitch|delivery|voice|psychometric|analyse|analyze/i.test(t)) {
        reply('Running the voice profile — local WebAudio DSP, nothing uploaded.');
        await runVoiceProfile(mediaFile);
        return;
      }
      if (/loud|energy|volume|bars/i.test(t)) {
        reply('Computing the loudness profile per second.');
        await runLoudness(mediaFile);
        return;
      }
      reply('Reading this audio\'s analysis…');
      await agentExplain(t, ws);
      return;
    }

    // ── VIDEO studio ──
    if (ws === 'video-inspector' && mediaFile) {
      if (/sheet|thumbnail|frames/i.test(t)) {
        reply('Sampling frames for the contact sheet.');
        await runContactSheet(mediaFile);
        return;
      }
      if (/describe|vision|see|ai/i.test(t)) {
        reply('Describing key frames with the vision model.');
        await runDescribeFrames(mediaFile);
        return;
      }
      reply('Reading this video\'s inspection…');
      await agentExplain(t, ws);
      return;
    }

    // ── DOCUMENT studio: answers from the extracted text ──
    if (ws === 'document-studio') {
      reply('Reading the extracted document…');
      await agentExplain(t, ws);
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
        const r = await dispatchAction({ actionId: crypto.randomUUID(), workspaceId: s.world.workspaceId, baseRevision: s.workspaceSpec.revision, actionType: 'component.add', arguments: { component: added } });
        reply(r.ok ? `Added a ${chart} to this workspace — bound to the same committed result, nothing rebuilt.` : `The kernel rejected that chart: ${r.summary}`);
        return;
      }
      reply(`Recomposing with a ${chart} — the deterministic kernel executes it.`);
      await buildWorkspace(`${objective}, as a ${chart}`);
      return;
    }
    if (/^explain|^why|^what does|^read the/i.test(t) || ws === 'document-studio') {
      reply('Reading the committed snapshot…');
      await agentExplain(t, ws);
      return;
    }
    reply('Recomposing the workspace with your words — stage A lands instantly, the model upgrades it.');
    await buildWorkspace(t);
  }, [plan, objective, mediaFile, buildWorkspace, runVoiceProfile, runLoudness, runContactSheet, runDescribeFrames, modelStatus, selection, registry, currentKeys, runCapabilityChip, ensureServerProbe]); // dispatchAction/agentExplain are later consts — safe at call time

  /** The agent reads the CURRENT studio's committed outputs and answers. */
  const agentExplain = useCallback(async (question: string, ws: string) => {
    const st = useEagle.getState();
    const outputs = JSON.stringify(st.snapshot?.outputs ?? {}).slice(0, 1200);
    const meta = ws === 'audio-studio' ? 'This is an AUDIO workspace — answer about the audio analysis.' : ws === 'video-inspector' ? 'This is a VIDEO workspace — answer about the video inspection.' : ws === 'document-studio' ? 'This is a DOCUMENT workspace — answer from the extracted text.' : 'This is a TABLE workspace — answer from the aggregated rows.';
    const { understandDocument } = await import('../lib/workflows');
    const ai = await understandDocument({ name: `${st.workspaceSpec?.title ?? 'workspace'} — ${ws}`, pages: 1, words: outputs.length, excerpt: `${meta}\nCommitted outputs: ${outputs}\nQuestion: ${question}` });
    remember(useEagle.getState().world.sessionId, 'compose', `agent answered about ${ws} via ${ai.servedModel ?? 'model'}`);
    pushMsg('agent', ai.summary || 'could not read the snapshot right now');
  }, [pushMsg]);

  return {
    agentStream, setAgentStream, agentMessages, pushMsg, agentBusy, taskTree, memTick,
    agentInput, setAgentInput, lastReasoning, setLastReasoning, threadEndRef, agentAbortRef, agentAct,
  };
}
