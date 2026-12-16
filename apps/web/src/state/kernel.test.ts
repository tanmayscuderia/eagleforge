/**
 * Kernel integration tests — the state store itself (no React).
 * Covers the audit P0 table: stale commits, badge matrix, export gating,
 * dispatch wiring, workspace isolation.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { useEagle } from './store';
import { verificationBadge } from '@eagle/contracts';

function reset() {
  useEagle.setState({
    snapshot: null, inputVersion: 0, inputs: {}, plan: null,
    workspaceSpec: null, receipt: null, nodeStatuses: {},
    pricingRows: [], pricingCsvText: '', recomputeTick: 0, buildRequest: null,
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
