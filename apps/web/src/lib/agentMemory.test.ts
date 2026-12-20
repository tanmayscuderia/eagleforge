import { describe, it, expect } from 'vitest';
import {
  addTasks, updateTask, nextRunnable, taskTreeSummary, taskOutcomeSummary,
  saveFact, listFacts, recallFacts, scoreFact, findPlaybook, savePlaybook,
  renderMemoryBlock, appendThread, loadThread, redactSecrets, forgetWorkspace, forgetChat,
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

  it('AGENT-UNIT-016: thread persists via the in-page fallback, stays bounded (40 turns) and keeps FULL replies (2,000 chars, not the old 220 clamp)', async () => {
    const sid = 'thread-test-1';
    for (let i = 0; i < 45; i++) await appendThread(sid, i % 2 ? 'agent' : 'you', `msg ${i}`);
    const thread = await loadThread(sid);
    expect(thread.length).toBeLessThanOrEqual(40);
    expect(thread[thread.length - 1].text).toBe('msg 44');
    // a long deterministic reply survives whole — it is what the user reads back after a reload
    const long = 'Deterministic answer. '.repeat(60); // 1,380 chars — the old fact clamp cut it at 220
    await appendThread(sid, 'agent', long.trim());
    const again = await loadThread(sid);
    expect(again[again.length - 1].text.length).toBeGreaterThan(1000);
    expect(again[again.length - 1].text.length).toBeLessThanOrEqual(2000);
  });

  it('AGENT-UNIT-017: fact provenance — only the kernel marks verified; a newer verified fact supersedes by subject; drafts and stale datasets are labeled', async () => {
    const wId = 'ws-provenance';
    await saveFact(wId, 'result', 'margin 25.97 at discount 12', { verified: true, runId: '11111111-aaaa-4bbb-8ccc-000000000001', datasetHash: 'ds1', subject: 'Pricing' });
    await saveFact(wId, 'result', 'the margin is probably fine', { verified: false }); // model-stated → draft
    await saveFact(wId, 'result', 'margin 20.55 at discount 18', { verified: true, runId: '22222222-bbbb-4ccc-8ddd-000000000002', datasetHash: 'ds1', subject: 'Pricing' });
    const facts = listFacts(wId);
    const verified = facts.filter((f) => f.verified === true);
    expect(verified.length).toBe(1); // one current truth per subject
    expect(verified[0].runId).toBe('22222222-bbbb-4ccc-8ddd-000000000002');
    expect(facts.find((f) => f.text.includes('probably'))?.verified).toBe(false);
    const block = renderMemoryBlock({ episodic: [], facts, playbook: null }, { currentDatasetHash: 'ds2' });
    expect(block).toContain('VERIFIED by kernel run 22222222');
    expect(block).toContain('draft (model-stated, not verified)');
    expect(block).toContain('FROM AN EARLIER DATASET VERSION'); // ds1 ≠ ds2 → the verified number must not pose as current
    const fresh = renderMemoryBlock({ episodic: [], facts, playbook: null }, { currentDatasetHash: 'ds1' });
    expect(fresh).not.toContain('EARLIER DATASET');
  });

  it('AGENT-UNIT-018: credentials never become memory — provider keys are redacted from facts and transcript turns', async () => {
    expect(redactSecrets('use fw_abc1234567890abcdef for the proxy')).toBe('use fw_…[redacted] for the proxy');
    expect(redactSecrets('Authorization: Bearer sk-abcdefgh12345678')).toBe('Authorization: Bearer [redacted]');
    expect(redactSecrets('the margin is 25.97')).toBe('the margin is 25.97');
    await saveFact('ws-secrets', 'fact', 'fireworks key fw_abc1234567890abcdef works');
    expect(listFacts('ws-secrets')[0].text).not.toContain('fw_abc1234567890abcdef');
    await appendThread('chat-secrets', 'you', 'my key is fw_abc1234567890abcdef');
    expect((await loadThread('chat-secrets'))[0].text).not.toContain('fw_abc1234567890abcdef');
  });

  it('AGENT-UNIT-019: forget — a workspace loses its facts, a chat loses its transcript (MEM-04, in-page fallback)', async () => {
    await saveFact('ws-forget', 'fact', 'temporary truth');
    await appendThread('chat-forget', 'agent', 'temporary reply');
    expect(listFacts('ws-forget').length).toBe(1);
    expect((await loadThread('chat-forget')).length).toBe(1);
    await forgetWorkspace('ws-forget');
    await forgetChat('chat-forget');
    expect(listFacts('ws-forget').length).toBe(0);
    expect((await loadThread('chat-forget')).length).toBe(0);
  });
});