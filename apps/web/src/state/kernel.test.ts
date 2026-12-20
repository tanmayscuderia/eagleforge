/**
 * Kernel integration tests — the state store itself (no React).
 * Covers the audit P0 table: stale commits, badge matrix, export gating,
 * dispatch wiring, workspace isolation.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useEagle } from './store';
import { verificationBadge } from '@eagle/contracts';

function reset() {
  useEagle.setState({
    snapshot: null, inputVersion: 0, inputs: {}, plan: null,
    workspaceSpec: null, receipt: null, nodeStatuses: {},
    pricingRows: [], pricingCsvText: '', recomputeTick: 0, buildRequest: null,
    activeRunId: null, runSeq: {},
  });
  useEagle.getState().setDispatcher(null);
}

function snap(inputVersion: number, runId: string, opts: Partial<Parameters<typeof Object>[0]> = {}) {
  return {
    workspaceId: 'w', revision: 1, inputVersion, runId,
    status: 'completed' as const, inputs: {}, outputs: {}, nodeStatuses: {},
    executionVerified: true, businessVerification: 'passed' as const,
    validationResults: [], cachedNodes: [], startedAt: 0, completedAt: 1,
    ...opts,
  };
}

describe('commitSnapshot CAS guards', () => {
  beforeEach(reset);

  it('commits when guard matches current inputVersion', () => {
    useEagle.setState({ inputVersion: 3 });
    const ok = useEagle.getState().commitSnapshot(snap(3, 'run-1'), { inputVersion: 3, revision: 1, runId: 'run-1' });
    expect(ok).toBe(true);
    expect(useEagle.getState().snapshot?.runId).toBe('run-1');
  });

  it('REJECTS a stale run whose inputVersion is behind (audit race)', () => {
    useEagle.setState({ inputVersion: 5, snapshot: snap(5, 'run-new') });
    const ok = useEagle.getState().commitSnapshot(snap(4, 'old-run'), { inputVersion: 4, revision: 1, runId: 'old-run' });
    expect(ok).toBe(false);
    expect(useEagle.getState().snapshot?.runId).not.toBe('old-run');
  });

  it('markRunning cannot overwrite a different run’s snapshot', () => {
    useEagle.setState({ inputVersion: 5 });
    useEagle.getState().commitSnapshot(snap(5, 'run-A'), { inputVersion: 5, revision: 1, runId: 'run-A' });
    useEagle.getState().markRunning(snap(5, 'run-B', { status: 'running', outputs: { poison: true } }));
    expect(useEagle.getState().snapshot?.runId).toBe('run-A');
    expect(useEagle.getState().snapshot?.outputs).not.toHaveProperty('poison');
  });
});

describe('dispatch wiring', () => {
  beforeEach(reset);

  it('dispatch routes to the registered dispatcher', () => {
    const seen: string[] = [];
    useEagle.getState().setDispatcher((a) => seen.push(a.type));
    useEagle.getState().dispatch({ type: 'input.update', key: 'discount', value: 13 });
    expect(seen).toEqual(['input.update']);
    useEagle.getState().setDispatcher(null);
  });

  it('dispatch without dispatcher does not throw', () => {
    useEagle.getState().setDispatcher(null);
    expect(() => useEagle.getState().dispatch({ type: 'input.update', key: 'x', value: 1 })).not.toThrow();
  });

  it('input.update bumps inputVersion (stale-commit protection)', async () => {
    useEagle.setState({ inputs: { discount: 12 }, inputVersion: 1 });
    useEagle.getState().setInputs({ discount: 18 });
    expect(useEagle.getState().inputVersion).toBe(2);
  });
});

describe('verification badge matrix (audit P0 table)', () => {
  const cases: Array<[string, ReturnType<typeof verificationBadge>['label'], boolean]> = [
    ['completed + passed', 'VERIFIED', true],
    ['completed + failed', 'CONSTRAINT FAILED', false],
    ['completed + unknown', 'UNVERIFIED', false],
    ['completed + n/a', 'EXECUTED', true],
    ['running', 'COMPUTING', false],
    ['failed', 'EXECUTION FAILED', false],
  ];
  for (const [state, label, exportAllowed] of cases) {
    it(`${state} → ${label}`, () => {
      const map: Record<string, { status: 'completed' | 'running' | 'failed'; businessVerification: 'passed' | 'failed' | 'unknown' | 'not-applicable' }> = {
        'completed + passed': { status: 'completed', businessVerification: 'passed' },
        'completed + failed': { status: 'completed', businessVerification: 'failed' },
        'completed + unknown': { status: 'completed', businessVerification: 'unknown' },
        'completed + n/a': { status: 'completed', businessVerification: 'not-applicable' },
        'running': { status: 'running', businessVerification: 'unknown' },
        'failed': { status: 'failed', businessVerification: 'unknown' },
      };
      const b = verificationBadge(map[state]);
      expect(b.label).toBe(label);
      expect(b.exportAllowed).toBe(exportAllowed);
    });
  }
});

it('workspace isolation: two workspaces never share outputs', () => {
  reset();
  useEagle.setState({ inputVersion: 1 });
  useEagle.getState().commitSnapshot(snap(1, 'run-ws1', { workspaceId: 'ws-1', outputs: { a: { secret: 'ws1' } } }));
  const other = snap(1, 'run-ws2', { workspaceId: 'ws-2', outputs: { b: {} } });
  useEagle.getState().commitSnapshot(other, { inputVersion: 1, revision: 1, runId: 'run-ws2' });
  expect(useEagle.getState().snapshot?.outputs).toEqual({ b: {} });
  expect(useEagle.getState().snapshot?.outputs).not.toHaveProperty('a');
});

describe('run ownership + atomic candidate commit (audit P0-01 / P0-02)', () => {
  beforeEach(reset);

  it('an OBSOLETE announced run cannot publish over a newer run at the SAME inputVersion', () => {
    useEagle.setState({ inputVersion: 7 });
    // run-1 announces (running) then stalls; run-2 announces later at the same version
    expect(useEagle.getState().commitSnapshot(snap(7, 'run-1', { status: 'running' }), { inputVersion: 7, revision: 1, runId: 'run-1' })).toBe(true);
    expect(useEagle.getState().commitSnapshot(snap(7, 'run-2', { status: 'running' }), { inputVersion: 7, revision: 1, runId: 'run-2' })).toBe(true);
    // run-1's late FINAL arrives with a self-consistent guard — still rejected
    expect(useEagle.getState().commitSnapshot(snap(7, 'run-1'), { inputVersion: 7, revision: 1, runId: 'run-1' })).toBe(false);
    expect(useEagle.getState().snapshot?.runId).toBe('run-2');
    // the newer run's final publishes
    expect(useEagle.getState().commitSnapshot(snap(7, 'run-2'), { inputVersion: 7, revision: 1, runId: 'run-2' })).toBe(true);
    expect(useEagle.getState().snapshot?.runId).toBe('run-2');
  });

  it('the newer run still wins when the inputVersion differs (classic CAS)', () => {
    useEagle.setState({ inputVersion: 3 });
    useEagle.getState().commitSnapshot(snap(3, 'run-1', { status: 'running' }), { inputVersion: 3, revision: 1, runId: 'run-1' });
    useEagle.setState({ inputVersion: 4 });
    expect(useEagle.getState().commitSnapshot(snap(3, 'run-1'), { inputVersion: 3, revision: 1, runId: 'run-1' })).toBe(false);
  });

  it('commitCandidateWorkspace lands plan + spec + inputs + snapshot + receipt in ONE update', () => {
    useEagle.setState({ inputVersion: 2 });
    useEagle.getState().commitSnapshot(snap(2, 'run-A'), { inputVersion: 2, revision: 1, runId: 'run-A' });
    const plan = { planId: 'p', workspaceId: 'w', revision: 2, nodes: [], inputs: {}, createdAt: '' } as never;
    const spec = { schema: 'eagle.workspace.v1', revision: 2, title: 'B', layout: { type: 'grid', columns: 12 }, components: [] } as never;
    const receipt = { verified: true, businessVerified: true, nodes: [], startedAt: 0, completedAt: 1 } as never;
    const ok = useEagle.getState().commitCandidateWorkspace({
      plan, spec, inputs: { discount: 18 }, snapshot: snap(2, 'run-B', { revision: 2 }), receipt,
      nodeStatuses: { n: 'completed' } as never, expectedInputVersion: 2, expectedSnapshotRunId: 'run-A',
    });
    expect(ok).toBe(true);
    const st = useEagle.getState();
    expect(st.plan).toBe(plan);
    expect(st.workspaceSpec).toBe(spec);
    expect(st.inputs).toEqual({ discount: 18 });
    expect(st.receipt).toBe(receipt);
    expect(st.snapshot?.runId).toBe('run-B');
    expect(st.snapshot?.inputVersion).toBe(3); // rebased onto the candidate's new input version
    expect(st.inputVersion).toBe(3);
  });

  it('commitCandidateWorkspace REJECTS when the workspace changed after the candidate was computed', () => {
    useEagle.setState({ inputVersion: 2 });
    useEagle.getState().commitSnapshot(snap(2, 'run-A'), { inputVersion: 2, revision: 1, runId: 'run-A' });
    const payload = {
      plan: { planId: 'p', workspaceId: 'w', revision: 2, nodes: [], inputs: {}, createdAt: '' } as never,
      spec: { schema: 'eagle.workspace.v1', revision: 2, title: 'B', layout: { type: 'grid', columns: 12 }, components: [] } as never,
      inputs: { discount: 18 }, snapshot: snap(2, 'run-B', { revision: 2 }),
      receipt: { verified: true, businessVerified: true, nodes: [], startedAt: 0, completedAt: 1 } as never,
      nodeStatuses: {} as never,
    };
    // (a) the user touched an input → inputVersion moved on
    useEagle.setState({ inputVersion: 3 });
    expect(useEagle.getState().commitCandidateWorkspace({ ...payload, expectedInputVersion: 2, expectedSnapshotRunId: 'run-A' })).toBe(false);
    // (b) a different run published since (restore / another studio)
    useEagle.setState({ inputVersion: 2 });
    useEagle.getState().commitSnapshot(snap(2, 'run-OTHER'), { inputVersion: 2, revision: 1, runId: 'run-OTHER' });
    expect(useEagle.getState().commitCandidateWorkspace({ ...payload, expectedInputVersion: 2, expectedSnapshotRunId: 'run-A' })).toBe(false);
    // nothing leaked: the prior workspace is intact
    expect(useEagle.getState().workspaceSpec).toBeNull();
    expect(useEagle.getState().snapshot?.runId).toBe('run-OTHER');
  });
});

// ─── Identity (audit P1) — persisted chat + workspace ids ───────────────────
function localStorageShim() {
  const mem = new Map<string, string>();
  return {
    mem,
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
  };
}

describe('IDENT-UNIT: stable chat + workspace identity', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('IDENT-UNIT-01: ids survive a "reload" — a freshly loaded store re-reads the persisted chat + workspace', async () => {
    const shim = localStorageShim();
    vi.stubGlobal('localStorage', shim);
    vi.resetModules();
    const first = await import('./store');
    const world = first.useEagle.getState().world;
    expect(shim.mem.get(first.IDENTITY_KEYS.chat)).toBe(world.sessionId);
    expect(shim.mem.get(first.IDENTITY_KEYS.workspace)).toBe(world.workspaceId);
    vi.resetModules();
    const again = await import('./store'); // what a page reload does
    expect(again.useEagle.getState().world.sessionId).toBe(world.sessionId);
    expect(again.useEagle.getState().world.workspaceId).toBe(world.workspaceId);
  });

  it('IDENT-UNIT-02: newWorkspace rotates BOTH ids and clears artifacts; newChat rotates only the chat and keeps the workspace', async () => {
    const shim = localStorageShim();
    vi.stubGlobal('localStorage', shim);
    vi.resetModules();
    const { useEagle, IDENTITY_KEYS } = await import('./store');
    const before = useEagle.getState().world;
    useEagle.getState().setWorld({ artifacts: [{ id: 'a1', kind: 'table', name: 'orders.csv' }] });
    useEagle.getState().newChat();
    const afterChat = useEagle.getState().world;
    expect(afterChat.sessionId).not.toBe(before.sessionId);
    expect(afterChat.workspaceId).toBe(before.workspaceId); // facts + tables stay reachable
    expect(afterChat.artifacts.length).toBe(1);
    expect(shim.mem.get(IDENTITY_KEYS.chat)).toBe(afterChat.sessionId);
    useEagle.getState().newWorkspace();
    const afterWs = useEagle.getState().world;
    expect(afterWs.workspaceId).not.toBe(before.workspaceId);
    expect(afterWs.sessionId).not.toBe(afterChat.sessionId);
    expect(afterWs.artifacts.length).toBe(0);
    expect(shim.mem.get(IDENTITY_KEYS.workspace)).toBe(afterWs.workspaceId);
    // a restore re-adopts a session's own ids (setWorld persists identity patches)
    useEagle.getState().setWorld({ sessionId: before.sessionId, workspaceId: before.workspaceId });
    expect(shim.mem.get(IDENTITY_KEYS.chat)).toBe(before.sessionId);
    expect(shim.mem.get(IDENTITY_KEYS.workspace)).toBe(before.workspaceId);
  });
});
