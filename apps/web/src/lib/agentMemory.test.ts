import { describe, it, expect } from 'vitest';
import {
  addTasks, updateTask, nextRunnable, taskTreeSummary, taskOutcomeSummary,
  saveFact, listFacts, recallFacts, scoreFact, findPlaybook, savePlaybook,
  renderMemoryBlock, appendThread, loadThread,
} from './agentMemory';

describe('AGENT-UNIT: layered agent memory', () => {
  it('AGENT-UNIT-010: task tree — add plans with the first runnable task running; update advances work', () => {
    let tree = addTasks([], [{ title: 'profile the data' }, { title: 'chart the margin' }]);
    expect(tree.length).toBe(2);
    expect(tree[0].status).toBe('running');
    expect(tree[1].status).toBe('pending');
    tree = updateTask(tree, tree[0].id, { status: 'done' });
    expect(tree[0].status).toBe('done');
    expect(tree[1].status).toBe('running'); // auto-advance
  });

  it('AGENT-UNIT-011: backtrack semantics — a failed task stops auto-run; summary is honest about what completed', () => {
    let tree = addTasks([], [{ title: 'step 1' }, { title: 'step 2' }]);
    tree = updateTask(tree, tree[0].id, { status: 'failed', note: 'wrong column' });
    expect(nextRunnable(tree)).toBeNull(); // replanning decides after a failure
    const summary = taskOutcomeSummary(tree);
    expect(summary).toContain('nothing completed yet');
    expect(summary).toContain('step 1 (failed)');
    expect(taskTreeSummary(tree)).toContain('[failed]');
  });

  it('AGENT-UNIT-012: replace keeps completed history and re-plans the rest', () => {
    let tree = addTasks([], [{ title: 'done part' }, { title: 'wrong part' }]);
    tree = updateTask(tree, tree[0].id, { status: 'done' });
    const doneCount = tree.filter((t) => t.status === 'done').length;
    tree = addTasks(tree.filter((t) => t.status === 'done'), [{ title: 'corrected part' }]);
    expect(tree.filter((t) => t.status === 'done').length).toBe(doneCount);
    expect(tree.some((t) => t.title === 'corrected part' && t.status === 'running')).toBe(true);
  });

  it('AGENT-UNIT-013: deterministic recall — keyword overlap + recency, preferences always ride along', () => {
    const now = Date.now();
    const facts = [
      { at: new Date(now - 1000).toISOString(), kind: 'dataset' as const, text: 'revenue column is monthly usd' },
      { at: new Date(now - 3_600_000).toISOString(), kind: 'preference' as const, text: 'user prefers red charts' },
      { at: new Date(now - 86_400_000).toISOString(), kind: 'result' as const, text: 'margin verified at 40 percent' },
    ];
    const picked = recallFacts(facts, 'make the margin chart red', 2);
    expect(picked.some((f) => f.kind === 'preference')).toBe(true); // preference rides
    expect(scoreFact(facts[0], 'revenue column', now)).toBeGreaterThan(scoreFact(facts[2], 'revenue column', now)); // recency + overlap
  });

  it('AGENT-UNIT-014: save_fact persists to the in-page fallback (node-safe) and is bounded/cleaned', async () => {
    const wId = 'ws-test-1';
    await saveFact(wId, 'preference', '  talks in   hinglish  ');
    await saveFact(wId, 'weird-kind', 'falls back to fact');
    let facts = listFacts(wId);
    // newest first
    expect(facts[0].kind).toBe('fact');
    expect(facts[0].text).toBe('falls back to fact');
    expect(facts[1].kind).toBe('preference');
    expect(facts[1].text).toBe('talks in hinglish');
    // bounded — oldest dropped, newest kept
    for (let i = 0; i < 60; i++) await saveFact(wId, 'fact', `bulk ${i}`);
    facts = listFacts(wId);
    expect(facts.length).toBeLessThanOrEqual(50);
    expect(facts[0].text).toBe('bulk 59');
  });

  it('AGENT-UNIT-015: playbooks recall by objective keyword overlap; memory block renders bounded sections', async () => {
    await savePlaybook('audio profiling pipeline', ['spectrogram', 'voice profile', 'loudness']);
    const pb = findPlaybook(await import('./agentMemory').then((m) => m.listPlaybooks()), 'profiling the audio call');
    expect(pb?.objective).toContain('audio profiling');
    expect(findPlaybook([], 'nothing')).toBeNull();
    const block = renderMemoryBlock({
      episodic: [{ at: new Date().toISOString(), kind: 'compose', text: 'composed pricing' }],
      facts: [{ at: new Date().toISOString(), kind: 'result', text: 'margin 40%' }],
      playbook: pb,
    });
    expect(block).toContain('WORKSPACE FACTS');
    expect(block).toContain('margin 40%');
    expect(block).toContain('PLAYBOOK');
    expect(block).toContain('UNTRUSTED DATA');
  });

  it('AGENT-UNIT-016: thread persists via the in-page fallback and stays bounded', async () => {
    const sid = 'thread-test-1';
    for (let i = 0; i < 25; i++) await appendThread(sid, i % 2 ? 'agent' : 'you', `msg ${i}`);
    const thread = await loadThread(sid);
    expect(thread.length).toBeLessThanOrEqual(20);
    expect(thread[thread.length - 1].text).toBe('msg 24');
  });
});