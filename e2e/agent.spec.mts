/**
 * Browser E2E — agent v2: deterministic loop-control intents (no model), the
 * task tree (plan → proceed → backtrack-ready) with durable persistence, and
 * the stop button (AbortController through the loop). Titles embed their
 * stable catalog IDs (quality/test-catalog.json).
 */
import { test, expect, type Page, type Route } from '@playwright/test';

/** Build the deterministic pricing studio (stage A — no model needed). */
async function buildPricing(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('agent-trace-toggle').click(); // diagnostics (event names, cache markers, jobs) sit behind the trace toggle - UI-CONTRACT 3.7
}

async function ask(page: Page, text: string): Promise<void> {
  await page.getByPlaceholder(/Tell the agent/).fill(text);
  await page.keyboard.press('Enter');
}

const modelOk = (route: Route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'ok' } }] }) });

test('AGENT-E2E-001: deterministic loop-control intents — inspect and stop answer without a model', async ({ page }) => {
  let modelCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (body.includes('EagleForge copilot')) modelCalls += 1;
    await modelOk(route);
  });
  await buildPricing(page);
  // inspect — ground truth from the task tree + snapshot, zero model calls
  await ask(page, 'what did you do');
  await expect(page.getByTestId('copilot-thread').getByText(/No active task tree/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('copilot-thread').getByText(/Last run:/)).toBeVisible();
  // stop with nothing running — honest
  await ask(page, 'stop');
  await expect(page.getByTestId('copilot-thread').getByText('Nothing is running right now.')).toBeVisible({ timeout: 10_000 });
  expect(modelCalls).toBe(0); // the control intents never touch the model
});

test('AGENT-E2E-002: task tree + durable memory — update_tasks plans, renders, and survives a reload', async ({ page }) => {
  test.setTimeout(180_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) {
      // turn 1: plan the tree + save a durable preference fact
      const message = { tool_calls: [
        { id: 'c-task', function: { name: 'update_tasks', arguments: JSON.stringify({ op: 'add', tasks: [{ title: 'inspect the snapshot' }, { title: 'query the margin table' }] }) } },
        { id: 'c-mem', function: { name: 'save_memory', arguments: JSON.stringify({ kind: 'preference', text: 'user prefers red charts in this pricing workspace' }) } },
      ] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message }] }) });
      return;
    }
    if (copilotCalls === 2) {
      // turn 2: echo the REAL generated task id out of the tool result in the replay
      const result = JSON.parse(body) as { messages: Array<{ role: string; content: string }> };
      const toolMsg = result.messages.find((m) => m.role === 'tool');
      const idMatch = /\[\w+\] (t[0-9a-z]+)/.exec(toolMsg ? String(toolMsg.content) : '');
      const message = { tool_calls: [{ id: 'c-done', function: { name: 'update_tasks', arguments: JSON.stringify({ op: 'update', id: idMatch?.[1] ?? '', status: 'done', note: 'snapshot read' }) } }] };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message }] }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'Planned 2 steps, finished the first — the tree shows live progress and persists.' } }] }) });
  });
  await buildPricing(page);
  await ask(page, 'inspect the snapshot then query margins');
  // the task tree renders live from onTasks
  await expect(page.getByTestId('task-tree')).toBeVisible({ timeout: 25_000 });
  await expect(page.getByTestId('task-tree').getByText('inspect the snapshot')).toBeVisible();
  await expect(page.getByTestId('task-tree').getByText('query the margin table')).toBeVisible();
  // the loop finished; the tree + the durable fact survive a REAL reload (IndexedDB agent store)
  await expect(page.getByTestId('copilot-thread').getByText(/Planned 2 steps/)).toBeVisible({ timeout: 25_000 });
  await page.reload();
  // restore is manual (Vault/home flow) — brings back the committed snapshot with zero model calls
  await expect(page.getByRole('button', { name: 'Restore workspace' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Restore workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('task-tree').getByText('query the margin table')).toBeVisible({ timeout: 15_000 }); // unfinished task restored
  await expect(page.getByTestId('task-tree').getByText('inspect the snapshot')).toHaveCount(0); // completed history stays hidden after reload
  await expect(page.getByText(/durable facts/)).toBeVisible({ timeout: 15_000 }); // L2 preference fact restored
  // the persisted tree answers "what did you do" honestly after reload
  await ask(page, 'what did you do');
  await expect(page.getByTestId('copilot-thread').getByText(/query the margin table/)).toBeVisible({ timeout: 10_000 });
});

test('AGENT-E2E-003: stop button aborts the loop — honest "what completed" reply, job cancelled', async ({ page }) => {
  test.setTimeout(120_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) {
      // plain timer — NOT page.waitForTimeout (a page call after test end throws)
      await new Promise((r) => setTimeout(r, 30_000)); // a long "model call" — the user stops it
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'too late' } }] }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'unused' } }] }) });
  });
  await buildPricing(page);
  await ask(page, 'think about this for a long time');
  const stop = page.getByTestId('agent-stop');
  await expect(stop).toBeVisible({ timeout: 15_000 }); // visible while the loop runs
  await stop.click();
  // honest stop: the loop unwinds and reports what completed — not "too late"
  await expect(page.getByTestId('copilot-thread').getByText(/Stopped — here is what completed/)).toBeVisible({ timeout: 30_000 });
  // abort may land before the model call starts (probe/memory window) or mid-call —
  // either is honest; what must NEVER happen is a further turn after abort
  expect(copilotCalls).toBeLessThan(2);
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // the delayed fulfill may outlive the test
});

/**
 * AGENT-E2E-004 — the capability-id incident, as a permanent regression:
 * the model hallucinates `jellykit.audio.transcribe.v1` (exactly what the
 * old oracle taught it to do). The loop must (1) answer feasibility
 * key-class honestly (needs a FIREWORKS key, not "now"), (2) reject the
 * unknown id WITHOUT executing anything, handing back the REAL nearest id,
 * (3) self-correct through list_capabilities — and never fake a transcript.
 */
test('AGENT-E2E-004: closed capability vocabulary — hallucinated STT id is rejected with did-you-mean, oracle resolves the keyless path', async ({ page }) => {
  test.setTimeout(120_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    const toolCall = (id: string, name: string, args: Record<string, unknown>) =>
      ({ model: 'glm-mock', choices: [{ message: { tool_calls: [{ id, function: { name, arguments: JSON.stringify(args) } }] } }] });
    if (copilotCalls === 1) {
      // the honest ask: the oracle now resolves the KEYLESS path — local in-browser whisper
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(toolCall('c-feas', 'check_feasibility', { ask: 'transcribe this call recording' })) });
      return;
    }
    if (copilotCalls === 2) {
      // the incident: the hallucinated id from the old hand-written matrix
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(toolCall('c-run', 'run_capability', { capabilityId: 'jellykit.audio.transcribe.v1', input: {} })) });
      return;
    }
    if (copilotCalls === 3) {
      // self-correction — browse the REAL inventory
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(toolCall('c-list', 'list_capabilities', { query: 'transcribe audio' })) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'I can transcribe it right now with eagle.audio.transcribe.local.v1 — whisper runs in your browser, no key needed. I did not fake a transcript.' } }] }) });
  });
  await buildPricing(page);
  await ask(page, 'transcribe this call recording');
  const thread = page.getByTestId('copilot-thread');
  // the oracle resolves the KEYLESS path — now, never a fake "can't do it"
  await expect(thread.getByText(/feasibility: now \(eagle\.audio\.transcribe\.local\.v1\)/)).toBeVisible({ timeout: 25_000 });
  // the hallucinated id is REJECTED with the real nearest id attached
  await expect(thread.getByText(/✗ run_capability — unknown capability "jellykit\.audio\.transcribe\.v1"/)).toBeVisible({ timeout: 25_000 });
  await expect(thread.getByText(/closest registered ids:.*eagle\.audio\.transcribe\.v1/s)).toBeVisible({ timeout: 25_000 });
  // self-correction happened through the real inventory
  await expect(thread.getByText(/✓ list_capabilities — \d+ capabilities listed/)).toBeVisible({ timeout: 25_000 });
  // and NOTHING faked success
  await expect(thread.getByText('executed + validated')).toHaveCount(0);
  await expect(thread.getByText(/did not fake a transcript/)).toBeVisible({ timeout: 25_000 });
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

// ─── Audit P0 — identity, ownership, approval exactness, validation, honest compose ───
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const FIX = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));
type Identity = { workspaceId: string; sessionId: string; artifacts: string[]; runId: string | null };
const identity = (page: Page): Promise<Identity> =>
  page.evaluate(() => (window as unknown as { __eagleforge: { identity: () => Identity } }).__eagleforge.identity());
const toolCall = (id: string, name: string, args: Record<string, unknown>) => ({ model: 'glm-mock', choices: [{ message: { tool_calls: [{ id, function: { name, arguments: JSON.stringify(args) } }] } }] });
const said = (content: string) => ({ model: 'glm-mock', choices: [{ message: { content } }] });
const fulfill = (route: Route, body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

test('AGENT-E2E-005: transcript + verified facts survive a reload; + New chat recalls the workspace fact without the old history', async ({ page }) => {
  test.setTimeout(150_000);
  const briefs: string[] = [];
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    briefs.push(body);
    // the mock answers from what the BRIEF actually carries — it cannot invent a recall
    const reply = !body.includes('RECALL') ? 'A reply that must survive the reload — 6f1c2d.'
      : body.includes('Enterprise Pricing Studio: run') ? 'RECALLED-THE-PRICING-FACT' : 'NO-PRICING-FACT-HERE';
    await fulfill(route, said(reply));
  });
  await buildPricing(page);
  const before = await identity(page);
  await ask(page, 'hello there');
  const thread = page.getByTestId('copilot-thread');
  await expect(thread.getByText(/6f1c2d/)).toBeVisible({ timeout: 25_000 });
  // MEM-01 — a REAL reload: the persisted chat id brings the transcript back with the restored workspace
  await page.reload();
  await page.getByRole('button', { name: 'Restore workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio').first()).toBeVisible({ timeout: 30_000 });
  await expect(thread.getByText('hello there')).toBeVisible({ timeout: 15_000 });
  await expect(thread.getByText(/6f1c2d/)).toBeVisible({ timeout: 15_000 });
  // AGENT-01 — a NEW chat in the SAME workspace: fresh history, same verified facts
  await page.getByTestId('agent-new-chat').click();
  await expect(thread).toHaveCount(0); // history does not carry over
  const after = await identity(page);
  expect(after.workspaceId).toBe(before.workspaceId); // same workspace
  expect(after.sessionId).not.toBe(before.sessionId); // new chat
  await ask(page, 'RECALL: what was the verified margin');
  await expect(thread.getByText('RECALLED-THE-PRICING-FACT')).toBeVisible({ timeout: 25_000 });
  const brief = briefs[briefs.length - 1];
  expect(brief).toContain('VERIFIED by kernel run'); // the kernel-recorded fact rides the brief
  expect(brief).toContain('Enterprise Pricing Studio: run');
  expect(brief).not.toContain('6f1c2d'); // the other chat's history is NOT merged
  // ANOTHER workspace recalls nothing of this one — facts are workspace-scoped (MEM-02)
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByTestId('template-data-intelligence').click();
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('EXECUTED').first()).toBeVisible({ timeout: 30_000 }); // committed — its verified fact is recorded only after the commit
  await ask(page, 'RECALL: what was the verified margin here');
  await expect(thread.getByText('NO-PRICING-FACT-HERE')).toBeVisible({ timeout: 25_000 });
  const other = briefs[briefs.length - 1];
  expect(other).not.toContain('Enterprise Pricing Studio: run');
  expect(other).toContain('Analytics Studio: run'); // only its own verified fact
});

test('AGENT-E2E-006: approval exactness — an old approval button can never approve a newer code payload', async ({ page }) => {
  test.setTimeout(150_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) return fulfill(route, toolCall('c-x', 'run_capability', { capabilityId: 'eagle.code.run.v1', input: { code: "return { value: 'X-RAN' }" } }));
    if (copilotCalls === 2) return fulfill(route, said('Proposed X — its approval button is below.'));
    if (copilotCalls === 3) return fulfill(route, toolCall('c-y', 'run_capability', { capabilityId: 'eagle.code.run.v1', input: { code: "return { value: 'Y-RAN' }" } }));
    return fulfill(route, said('Proposed Y — its approval button is below.'));
  });
  await buildPricing(page);
  const actions = page.getByTestId('suggested-actions');
  const thread = page.getByTestId('copilot-thread');
  await ask(page, 'propose code X');
  await expect(actions.getByRole('button', { name: /X-RAN/ })).toBeVisible({ timeout: 25_000 }); // the button shows the EXACT payload
  await expect(thread.getByText(/Proposed X/)).toBeVisible({ timeout: 25_000 });
  await ask(page, 'propose code Y');
  await expect(actions.getByRole('button', { name: /Y-RAN/ })).toBeVisible({ timeout: 25_000 });
  await expect(thread.getByText(/Proposed Y/)).toBeVisible({ timeout: 25_000 });
  // the OLD button (X) is clicked AFTER Y superseded it — it must not run anything
  await actions.getByRole('button', { name: /X-RAN/ }).click();
  await expect(thread.getByText('approval rejected — a newer code proposal replaced the one this button was shown for; nothing ran')).toBeVisible({ timeout: 10_000 });
  await expect(thread.getByText(/✓ eagle\.code\.run\.v1/)).toHaveCount(0);
  // the CURRENT proposal's button still works — and runs exactly the payload it shows
  await actions.getByRole('button', { name: /Y-RAN/ }).click();
  await expect(thread.getByText(/^✓ eagle\.code\.run\.v1 — \{"value":\{"value":"Y-RAN"\}\}$/)).toBeVisible({ timeout: 20_000 });
  await expect(thread.getByText(/X-RAN/)).toHaveCount(0);
});

test('AGENT-E2E-007: output validation is the truth — an invalid tool output is never success (loop + execute-tool)', async ({ page }) => {
  test.setTimeout(120_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) return fulfill(route, toolCall('c-bad', 'run_capability', { capabilityId: 'eagle.data.import.v1', input: { text: 'sku,qty\n' } })); // header only → no rows → INVALID output
    return fulfill(route, said('The import produced no rows — nothing is credited.'));
  });
  await buildPricing(page);
  await ask(page, 'import an empty table');
  const thread = page.getByTestId('copilot-thread');
  await expect(thread.getByText('✗ run_capability — eagle.data.import.v1 ran but OUTPUT VALIDATION failed (eagle.data.import.check: no rows parsed) — the result is not credited')).toBeVisible({ timeout: 25_000 });
  await expect(thread.getByText('executed + validated')).toHaveCount(0);
  // the SAME truth on the execute-tool action path: ok:false · tool.failed event · no ✓ line
  const result = await page.evaluate(async () => {
    const w = (window as unknown as { __eagleforge: { dispatchAction: (r: unknown) => Promise<{ ok: boolean; summary: string }>; state: () => { revision: number } } }).__eagleforge;
    return w.dispatchAction({ actionId: crypto.randomUUID(), workspaceId: 'x', baseRevision: w.state().revision, actionType: 'execute-tool', arguments: { capabilityId: 'eagle.data.import.v1', input: { text: 'sku,qty\n' } } });
  });
  expect(result.ok).toBe(false);
  expect(result.summary).toContain('output validation failed');
  expect(await page.evaluate(() => (window as unknown as { __eagleforgeLastToolResult: { valid: boolean } }).__eagleforgeLastToolResult.valid)).toBe(false);
  await expect(page.getByText('tool.failed').first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/✓ tool eagle\.data\.import\.v1/)).toHaveCount(0);
});

test('AGENT-E2E-008: switch isolation — a late agent turn is stopped on a workspace switch and cannot touch the new workspace', async ({ page }) => {
  test.setTimeout(150_000);
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) {
      await new Promise((r) => setTimeout(r, 8000)); // a slow model — the user switches workspace meanwhile
      return fulfill(route, toolCall('c-late', 'dispatch_action', { actionType: 'compute', baseRevision: 1, arguments: { key: 'discount', value: 20 } }));
    }
    return fulfill(route, said('LATE REPLY MUST NOT PAINT'));
  });
  await buildPricing(page);
  const a = await identity(page);
  await ask(page, 'take your time and change the discount');
  await expect(page.getByTestId('agent-stop')).toBeVisible({ timeout: 15_000 }); // the loop is running
  // the user drops an audio file — a NEW workspace (+ chat); the pending turn belongs to the old one
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.locator('#global-file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText('Audio Studio').first()).toBeVisible({ timeout: 45_000 });
  const b = await identity(page);
  expect(b.workspaceId).not.toBe(a.workspaceId);
  expect(b.sessionId).not.toBe(a.sessionId);
  expect(b.artifacts).toEqual(['tone-5s.wav']);
  await expect(page.getByTestId('agent-stop')).toHaveCount(0, { timeout: 30_000 }); // the switch STOPPED the loop
  await page.waitForTimeout(9000); // the slow model "returns" now — nothing may land anywhere
  await expect(page.getByText('LATE REPLY MUST NOT PAINT')).toHaveCount(0);
  await expect(page.getByText('✓ dispatch_action')).toHaveCount(0);
  await expect(page.getByTestId('copilot-thread')).toHaveCount(0); // the NEW chat stays untouched
  // back in the ORIGINAL workspace (its own chat): the turn was stopped honestly — and nothing executed
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: /Enterprise Pricing Studio/ }).first().click();
  await expect(page.getByText('Enterprise Pricing Studio').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('copilot-thread').getByText(/Stopped — here is what completed/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('copilot-thread').getByText('LATE REPLY MUST NOT PAINT')).toHaveCount(0);
  await expect(page.locator('input[type=range]').first()).toHaveValue('12'); // the late compute never ran
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // the delayed fulfill may outlive the test
});

test('AGENT-E2E-009: compose honesty — compose_workspace without a dataset reports the REAL outcome, never a blind ok', async ({ page }) => {
  test.setTimeout(90_000);
  let copilotCalls = 0;
  const toolResults: string[] = [];
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    copilotCalls += 1;
    if (copilotCalls === 1) return fulfill(route, toolCall('c-compose', 'compose_workspace', { objective: 'a dashboard over my sales' }));
    const parsed = JSON.parse(body) as { messages: Array<{ role: string; content?: string }> };
    toolResults.push(String(parsed.messages.find((m) => m.role === 'tool')?.content ?? ''));
    return fulfill(route, said('No dataset yet — drop a file first.'));
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Canvas', exact: true }).click();
  await ask(page, 'build me a dashboard');
  await expect(page.getByTestId('copilot-thread').getByText('✗ compose_workspace — no dataset ingested — drop a CSV/Excel first, then compose again (nothing was built)')).toBeVisible({ timeout: 25_000 });
  expect(toolResults[0]).toContain('"ok":false'); // the model is told the truth too
  expect(toolResults[0]).toContain('no-dataset');
});
/**
 * AGENT-E2E-010 — the panel is the Copilot at rest and the Agent at work.
 * The loop asks the wire to STREAM (SSE); while the turn is in flight the
 * heading reads Agent and the thinking panel is up; the reply then lands
 * WHOLE (never token-by-token) and the reasoning is never painted as a reply.
 * Keyless: the model endpoint is mocked with an SSE body, delivered late so
 * the in-flight state is observable. The live token stream itself is pinned by
 * AGENT-UNIT-032/037 and measured against the real model after deploy.
 */
test('AGENT-E2E-010: Copilot at rest, Agent at work — the turn streams on the wire, the thinking panel shows while busy, the reply lands whole', async ({ page }) => {
  test.setTimeout(120_000);
  let streamed = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return modelOk(route);
    const wire = JSON.parse(body) as { stream?: boolean };
    if (wire.stream === true) streamed += 1;
    await new Promise((r) => setTimeout(r, 1_500)); // a slow turn — the in-flight state must be visible meanwhile
    const sse = [
      'data: ' + JSON.stringify({ model: 'glm-mock', choices: [{ index: 0, delta: { reasoning_content: 'REASONING-MUST-STAY-PRIVATE: comparing the committed margin with the target' } }] }),
      'data: ' + JSON.stringify({ model: 'glm-mock', choices: [{ index: 0, delta: { content: 'The margin is ' } }] }),
      'data: ' + JSON.stringify({ model: 'glm-mock', choices: [{ index: 0, delta: { content: '25.97% against a 25% target — PASS.' } }] }),
      'data: [DONE]',
      '',
    ].join('\n\n');
    await route.fulfill({ status: 200, contentType: 'text/event-stream', body: sse });
  });
  await buildPricing(page);
  const heading = page.getByTestId('copilot-heading');
  const thread = page.getByTestId('copilot-thread');
  await expect(heading).toHaveText('Copilot'); // at rest
  await ask(page, 'explain the margin check');
  // at work — Agent in the heading, the thinking stream up, no reply yet
  await expect(heading).toHaveText('Agent', { timeout: 15_000 });
  await expect(page.getByTestId('agent-thinking')).toBeVisible();
  await expect(page.getByTestId('agent-thinking')).toHaveAttribute('data-phase', 'thinking');
  await expect(thread.getByText('PASS.', { exact: false })).toHaveCount(0); // nothing partial while streaming
  // the reply lands whole — once — and the panel returns to rest
  await expect(thread.getByText('The margin is 25.97% against a 25% target — PASS.')).toBeVisible({ timeout: 20_000 });
  await expect(thread.getByText('25.97% against a 25% target — PASS.')).toHaveCount(1);
  await expect(heading).toHaveText('Copilot');
  await expect(page.getByTestId('agent-thinking')).toHaveCount(0);
  // the model's reasoning is a stream, never a conversation turn
  await expect(thread.getByText('REASONING-MUST-STAY-PRIVATE')).toHaveCount(0);
  expect(streamed).toBe(1); // the copilot turn asked the wire for SSE
});
