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
  expect(copilotCalls).toBe(1); // no further turns after abort
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // the delayed fulfill may outlive the test
});