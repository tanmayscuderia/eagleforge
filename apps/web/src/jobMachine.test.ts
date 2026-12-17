import { describe, expect, it } from 'vitest';
import { canTransition, isTerminal, newOperation, transition } from './lib/jobMachine';

describe('job state machine (QUEUE-01/02/03)', () => {
  it('walks queued → running → validating → done (QUEUE-01)', () => {
    let op = newOperation('op1', 'compose', 'test');
    expect(op.state).toBe('queued');
    op = transition(op, 'running');
    op = transition(op, 'validating');
    op = transition(op, 'done');
    expect(op.state).toBe('done');
    expect(op.history.map((h) => h.state)).toEqual(['queued', 'running', 'validating', 'done']);
  });

  it('terminal states absorb late events — history never rewrites (QUEUE-02)', () => {
    let op = newOperation('op2', 'compose', 'test');
    op = transition(op, 'running');
    op = transition(op, 'done');
    const frozen = transition(op, 'failed', 'late redelivery');
    expect(frozen).toBe(op); // absorbed — same record, not a rewrite
    expect(op.history.length).toBe(3);
  });

  it('illegal transitions are honest no-ops', () => {
    let op = newOperation('op3', 'compose', 'test');
    op = transition(op, 'done'); // queued → done is illegal
    expect(op.state).toBe('queued');
    expect(canTransition('queued', 'validating')).toBe(false);
  });

  it('cancellation and supersede are legal from running (QUEUE-03)', () => {
    let op = newOperation('op4', 'compose', 'test');
    op = transition(op, 'running');
    op = transition(op, 'superseded', 'user won');
    expect(isTerminal(op.state)).toBe(true);
    let op2 = transition(newOperation('op5', 'execute', 'y'), 'running');
    op2 = transition(op2, 'cancelled');
    expect(op2.state).toBe('cancelled');
    expect(canTransition('cancelled', 'running')).toBe(false);
  });

  it('waiting-approval gates execution until approved', () => {
    let op = newOperation('op6', 'execute', 'gated');
    op = transition(op, 'running');
    op = transition(op, 'waiting-approval');
    expect(canTransition(op.state, 'done')).toBe(false); // cannot skip the gate
    op = transition(op, 'validating', 'approved');
    op = transition(op, 'done');
    expect(op.state).toBe('done');
  });
});
