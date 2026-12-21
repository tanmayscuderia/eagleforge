/**
 * Browser E2E — Workstation plan Phase 1/2: three layout modes over ONE
 * workspace spec, the EagleEvent bus (typed, correlated envelopes), the
 * one-dispatcher action trail, and stale-recompose supersede (epoch guard).
 * Titles embed their stable catalog IDs (quality/test-catalog.json).
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const FIX = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

/**
 * Model access for mocked-model tests (audit P0-03): a keyless build now SKIPS
 * stage B honestly instead of firing a doomed request. These tests model an
 * "authorized server inference" deployment — the zero-token /models probe
 * answers "serving" — so stage B runs legitimately against the chat mock.
 */
const enableServerModel = (page: Page) =>
  page.route('**/fw/v1/models*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [{ id: 'accounts/fireworks/models/glm-mock' }] }) }));

/** Build the deterministic pricing studio (stage A — no model needed). */
async function buildPricing(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('agent-trace-toggle').click(); // diagnostics (event names, cache markers, jobs) sit behind the trace toggle - UI-CONTRACT 3.7
}

const switchTo = (page: Page, mode: 'liquid' | 'workstation' | 'focus') =>
  page.locator('[data-testid="mode-switcher"] button', { hasText: mode }).click();

test('UI-01: layout mode switcher renders workstation over the same spec', async ({ page }) => {
  await buildPricing(page);
  await switchTo(page, 'liquid'); // workstation is the DEFAULT — start the round-trip from an explicit liquid
  await page.setViewportSize({ width: 1100, height: 800 }); // below xl — liquid hides the copilot aside
  await expect(page.locator('aside')).not.toBeVisible();
  await switchTo(page, 'workstation');
  // SAME spec in the dense pro surface — title, hero metric and cards survive
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible();
  await expect(page.getByText('Discounted revenue')).toBeVisible();
  await expect(page.locator('div[data-mode="workstation"]')).toBeVisible();
  await expect(page.locator('aside')).toBeVisible(); // the copilot stays docked
  // the chosen mode persists as a preference
  await page.reload();
  await expect(page.evaluate(() => localStorage.getItem('eagleforge.mode'))).resolves.toBe('workstation');
});

test('UI-02: workspace state survives liquid → workstation → focus round-trip', async ({ page }) => {
  await buildPricing(page);
  await switchTo(page, 'liquid'); // workstation is the DEFAULT — the round-trip starts from liquid
  await expect(page.locator('div[data-mode="liquid"]')).toBeVisible();
  const slider = page.locator('input[type=range]').first();
  await slider.fill('15');
  await switchTo(page, 'workstation');
  await expect(page.locator('div[data-mode="workstation"]')).toBeVisible();
  await expect(page.locator('input[type=range]').first()).toHaveValue('15');
  await switchTo(page, 'focus');
  // one primary card (the hero) + a rail that promotes any other card
  await expect(page.locator('div[data-mode="focus"]')).toBeVisible();
  await expect(page.locator('div[data-mode="focus"] .eagle-label').filter({ hasText: 'Discounted revenue' })).toBeVisible();
  await page.locator('div[data-mode="focus"] button', { hasText: 'Customer discount' }).click();
  await expect(page.locator('div[data-mode="focus"] input[type=range]').first()).toHaveValue('15');
  await switchTo(page, 'liquid');
  await expect(page.locator('input[type=range]').first()).toHaveValue('15'); // nothing lost anywhere
});

test('UI-03: build emits correlated kernel events into the copilot panel', async ({ page }) => {
  await buildPricing(page);
  await expect(page.getByText('workspace.committed').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('dataset.loaded').first()).toBeVisible({ timeout: 30_000 });
});

test('UI-04: slider action emits ui.action.invoked through the one dispatcher', async ({ page }) => {
  await buildPricing(page);
  await expect(page.getByText('ui.action.invoked')).toHaveCount(0);
  await page.locator('input[type=range]').first().fill('18');
  await expect(page.getByText('ui.action.invoked').first()).toBeVisible({ timeout: 15_000 });
});

test('DAG-03: late model recompose is superseded by a user edit (epoch guard)', async ({ page }) => {
  await enableServerModel(page);
  // Registry-true stand-in composition, delivered LATE on purpose: the reason
  // lane (fast model) answers promptly, the compose lane (orchestrator) waits
  // 4s — long enough for the user to touch the workspace first.
  const reasonJson = { intent: 'pricing calculator', dataFit: 'table supports it', tools: ['eagle.data.compute.v1', 'eagle.data.aggregate.v1'], sketch: 'mocked reason lane' };
  const composition = {
    intent: { goal: 'mocked pricing recompose' },
    plan: {
      planId: 'mock-plan-1',
      workspaceId: 'pricing-studio',
      revision: 99,
      inputs: {
        discount: { type: 'number', value: 12, min: 0, max: 30, label: 'Customer discount %' },
        marginTarget: { type: 'number', value: 25, min: 0, max: 60, label: 'Margin target %' },
        totalListRevenue: { type: 'number', value: 0 },
        totalCost: { type: 'number', value: 0 },
        rows: { type: 'array', value: [] },
      },
      nodes: [
        {
          id: 'discountedRevenue',
          capabilityId: 'eagle.data.compute.v1',
          dependencies: [],
          validators: [],
          input: {
            a: { source: 'input', ref: 'totalListRevenue' },
            b: { source: 'input', ref: 'discount' },
            op: { source: 'literal', value: 'discMul' },
          },
          timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        },
        {
          id: 'grossProfit',
          capabilityId: 'eagle.data.compute.v1',
          dependencies: ['discountedRevenue'],
          validators: [],
          input: {
            a: { source: 'node', ref: 'node.discountedRevenue.output.value' },
            b: { source: 'input', ref: 'totalCost' },
            op: { source: 'literal', value: 'sub' },
          },
          timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        },
        {
          id: 'grossMargin',
          capabilityId: 'eagle.data.compute.v1',
          dependencies: ['grossProfit', 'discountedRevenue'],
          validators: [],
          input: {
            a: { source: 'node', ref: 'node.grossProfit.output.value' },
            b: { source: 'node', ref: 'node.discountedRevenue.output.value' },
            op: { source: 'literal', value: 'pct' },
          },
          timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        },
        {
          id: 'byCategory',
          capabilityId: 'eagle.data.aggregate.v1',
          dependencies: [],
          validators: [],
          input: {
            rows: { source: 'input', ref: 'rows' },
            groupBy: { source: 'literal', value: 'category' },
            valueColumn: { source: 'literal', value: 'monthly_units' },
            op: { source: 'literal', value: 'sum' },
          },
          timeoutMs: 5000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        },
      ],
      createdAt: new Date().toISOString(),
    },
    workspace: {
      schema: 'eagle.workspace.v1',
      revision: 99,
      title: 'Mock Composed Pricing Studio',
      layout: { type: 'grid', columns: 12 },
      components: [
        { id: 'm1', type: 'stattile', span: 7, props: { label: 'Discounted revenue', format: 'currency-inr', prominence: 'hero' }, bindings: { value: { source: 'node', ref: 'node.discountedRevenue.output.value' } } },
        { id: 's1', type: 'slider', span: 5, props: { label: 'Customer discount', min: 0, max: 30, suffix: '%' }, bindings: { value: { source: 'input', ref: 'discount' } } },
        { id: 't1', type: 'text', span: 12, props: { label: 'Intent', text: 'mocked composition — validation must pass' }, bindings: {} },
      ],
    },
  };
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    // lane discrimination: BOTH reason and compose ride the orchestration
    // model — tell them apart by the system prompt, never by the model name
    const isReason = body.includes('Reason about this composition request');
    const content = isReason ? reasonJson : composition;
    await new Promise((r) => setTimeout(r, isReason ? 0 : 4000)); // compose lands late
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: JSON.stringify(content) } }] }),
    });
  });
  const composeDone = page.waitForResponse((r) => r.url().includes('chat/completions') && (r.request().postData() ?? '').includes('workspace') && !(r.request().postData() ?? '').includes('Reason about this composition request'));
  await buildPricing(page);
  await page.locator('input[type=range]').first().fill('17'); // the user moves first
  await composeDone;
  await page.waitForTimeout(800); // let the kernel run the supersede guard
  await expect(page.getByText('recomposed ✓')).toHaveCount(0); // the late plan was NOT swapped in
  await expect(page.getByText('rev 1', { exact: true })).toBeVisible(); // the stage-A commit stands
  await expect(page.locator('input[type=range]').first()).toHaveValue('17'); // the user's edit stands
  // QUEUE-03 — the superseded operation shows honestly in the jobs panel
  await expect(page.getByText(/superseded/i).first()).toBeVisible({ timeout: 15_000 });
});

test('DAG-01: content-addressed cache — identical recompute hits the cache', async ({ page }) => {
  await buildPricing(page);
  const slider = page.locator('input[type=range]').first();
  await slider.fill('20');
  await expect(page.locator('.eagle-delta').first()).toBeVisible({ timeout: 15_000 });
  await slider.fill('12'); // exactly the committed inputs — the executor serves from cache
  await expect(page.getByText('·c').first()).toBeVisible({ timeout: 20_000 });
});

test('UI-05: cross-component selection — table rows and chart bars publish one selection', async ({ page }) => {
  await buildPricing(page);
  await expect(page.locator('[data-selected="true"]')).toHaveCount(0);
  await page.locator('table tbody tr').first().click();
  await expect(page.getByText('dataset.selected').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-selected="true"]')).toHaveCount(1); // exactly one selection
  // picking a chart bar moves the single selection across components
  await page.locator('div[title^="Select"]').first().click();
  await expect(page.locator('[data-selected="true"]')).toHaveCount(1);
});

test('UI-06: ActionRequest — stale baseRevision rejected, fresh request applied', async ({ page }) => {
  await buildPricing(page);
  const dispatch = (req: Record<string, unknown>) =>
    page.evaluate((r) => (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction(r), req);
  // stale request — the workspace sits at rev 1, this claims rev 99
  await dispatch({ actionId: crypto.randomUUID(), workspaceId: 'pricing-studio', baseRevision: 99, actionType: 'compute', arguments: { key: 'discount', value: 21 } });
  await page.waitForTimeout(600);
  await expect(page.locator('input[type=range]').first()).toHaveValue('12'); // untouched — rejected
  // fresh request at the true revision applies through the ONE dispatcher
  await dispatch({ actionId: crypto.randomUUID(), workspaceId: 'pricing-studio', baseRevision: 1, actionType: 'compute', arguments: { key: 'discount', value: 15 } });
  await expect(page.locator('input[type=range]').first()).toHaveValue('15', { timeout: 15_000 });
  await expect(page.getByText('dataset.updated').first()).toBeVisible({ timeout: 15_000 }); // recompute committed through the kernel
});

test('DAG-02: input change emits dataset.updated — the invalidation trail', async ({ page }) => {
  await buildPricing(page);
  await expect(page.getByText('dataset.updated')).toHaveCount(0);
  await page.locator('input[type=range]').first().fill('14');
  await expect(page.getByText('dataset.updated').first()).toBeVisible({ timeout: 15_000 });
});

test('DATA-01: multi-dataset join — two CSVs, one shared key, local DuckDB', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'regions.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('region,pay\nNYC,180000\nMiami,120000\nAustin,140000'),
  }]);
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  // the join chip routes through the ONE dispatcher: node + input + card together
  await page.locator('#join-input').setInputFiles([{
    name: 'bonuses.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('region,bonus\nNYC,9000\nMiami,4000'),
  }]);
  await expect(page.getByText('Joined datasets (inner)')).toBeVisible({ timeout: 45_000 });
  // inner join keeps only matched keys — NYC and Miami, not Austin
  const joined = page.locator('div.eagle-panel', { hasText: 'Joined datasets (inner)' }).locator('table');
  await expect(joined.getByText('NYC')).toBeVisible({ timeout: 15_000 });
  await expect(joined.getByText('Austin')).toHaveCount(0);
  // the join node committed — execution badge honest again
  await expect(page.getByText('EXECUTION FAILED')).toHaveCount(0, { timeout: 15_000 });
});

test('DOC-02: create-artifact writes an artifact from the committed snapshot', async ({ page }) => {
  await buildPricing(page);
  const dl = page.waitForEvent('download');
  await page.evaluate(() =>
    (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction({
      actionId: crypto.randomUUID(),
      workspaceId: 'pricing-studio',
      baseRevision: 1,
      actionType: 'create-artifact',
      arguments: {},
    }));
  const download = await dl;
  expect(download.suggestedFilename()).toContain('eagle-artifact');
});

test('DOC-01: plain TXT → document studio extracts text locally', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'workstation-notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Workstation plan notes — deterministic extraction, nothing uploaded.'),
  }]);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Workstation plan notes — deterministic extraction, nothing uploaded.').first()).toBeVisible({ timeout: 20_000 }); // the title renders before the extraction commits
});

test('DATA-02: artifact v2 — committed outputs ride in the export', async ({ page }) => {
  await buildPricing(page);
  const dl = page.waitForEvent('download');
  await page.evaluate(() =>
    (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction({
      actionId: crypto.randomUUID(),
      workspaceId: 'pricing-studio',
      baseRevision: 1,
      actionType: 'create-artifact',
      arguments: {},
    }));
  const download = await dl;
  const artifact = JSON.parse(fs.readFileSync((await download.path())!, 'utf8')) as { runId?: string; outputs?: Record<string, unknown> };
  expect(artifact.runId).toBeTruthy();
  expect(Object.keys(artifact.outputs ?? {}).length).toBeGreaterThan(0); // v2: outputs are verifiable
});

test('LLM-01: bounded repair — persistently invalid plans fall back honestly', async ({ page }) => {
  await enableServerModel(page);
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    const content = body.includes('Reason about this composition request')
      ? { intent: 'x', dataFit: 'y', tools: [], sketch: 'z' }
      : { intent: { goal: 'x' }, plan: { planId: 'p1', workspaceId: 'w1', revision: 1, inputs: {}, nodes: [{ id: 'n1', capabilityId: 'bogus.capability.v1', dependencies: [], validators: [], input: {}, timeoutMs: 1000, retryLimit: 0, cachePolicy: 'none', approvalRequired: false }], createdAt: new Date().toISOString() }, workspace: { schema: 'eagle.workspace.v1', revision: 1, title: 'Bad plan', layout: { type: 'grid', columns: 12 }, components: [] } };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: JSON.stringify(content) } }] }) });
  });
  await buildPricing(page);
  await page.waitForTimeout(3000); // compose + both bounded repairs, all invalid
  await expect(page.getByText('recomposed ✓')).toHaveCount(0); // never presented as model success
  await expect(page.getByText('rev 1', { exact: true })).toBeVisible(); // deterministic base stands
});

test('LLM-02: served-model telemetry — proposal event + honest recompose swap', async ({ page }) => {
  await enableServerModel(page);
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    const content = body.includes('Reason about this composition request')
      ? { intent: 'pricing calculator', dataFit: 'table supports it', tools: [], sketch: 'mocked' }
      : {
          plan: {
            planId: 'mock-plan-1', workspaceId: 'pricing-studio', revision: 99,
            inputs: {
              discount: { type: 'number', value: 12, min: 0, max: 30, label: 'Customer discount %' },
              marginTarget: { type: 'number', value: 25, min: 0, max: 60, label: 'Margin target %' },
              totalListRevenue: { type: 'number', value: 0 },
              totalCost: { type: 'number', value: 0 },
              rows: { type: 'array', value: [] },
            },
            nodes: [{
              id: 'discountedRevenue',
              capabilityId: 'eagle.data.compute.v1',
              dependencies: [],
              validators: [],
              input: { a: { source: 'input', ref: 'totalListRevenue' }, b: { source: 'input', ref: 'discount' }, op: { source: 'literal', value: 'discMul' } },
              timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
            }],
            createdAt: new Date().toISOString(),
          },
          workspace: {
            schema: 'eagle.workspace.v1', revision: 99, title: 'Telemetry Recompose', layout: { type: 'grid', columns: 12 },
            components: [
              { id: 'm1', type: 'stattile', span: 7, props: { label: 'Discounted revenue', format: 'currency-inr', prominence: 'hero' }, bindings: { value: { source: 'node', ref: 'node.discountedRevenue.output.value' } } },
              { id: 's1', type: 'slider', span: 5, props: { label: 'Customer discount', min: 0, max: 30, suffix: '%' }, bindings: { value: { source: 'input', ref: 'discount' } } },
            ],
          },
        };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: JSON.stringify(content) } }] }) });
  });
  await buildPricing(page);
  await expect(page.getByText('recomposed ✓').first()).toBeVisible({ timeout: 30_000 });
  // telemetry trail: the proposal (with the served model) is on the event stream
  await expect(page.getByText('model.plan.proposed').first()).toBeVisible({ timeout: 15_000 });
});

test('SEC-01: failed model compose never presents as model success', async ({ page }) => {
  await enableServerModel(page);
  await page.route('**/chat/completions*', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"upstream down"}}' }));
  await buildPricing(page);
  await page.waitForTimeout(2500);
  await expect(page.getByText('recomposed ✓')).toHaveCount(0);
  await expect(page.getByText('model.plan.proposed')).toHaveCount(0); // no proposal, no pretense
  await expect(page.getByText('rev 1', { exact: true })).toBeVisible(); // deterministic base stands, labeled
});

test('MEMORY-01: session memory is inspectable and revocable (MEMORY-02 revoke)', async ({ page }) => {
  await buildPricing(page);
  await page.getByRole('button', { name: 'Vault' }).click();
  const panel = page.locator('div.eagle-panel', { hasText: 'What this workspace remembers' });
  await expect(panel).toBeVisible();
  const rows = panel.locator('.eagle-row');
  await expect(rows.first()).toBeVisible({ timeout: 20_000 }); // MEMORY-01: inspectable
  const before = await rows.count();
  await rows.first().locator('button[title^="Forget"]').click(); // MEMORY-02: revocable
  await expect(rows).toHaveCount(before - 1);
});

test('AUDIO-01: spectrogram renders locally from a synthetic WAV', async ({ page }) => {
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText(/audio studio/i).first()).toBeVisible({ timeout: 45_000 });
  const mediaCard = page.locator('.eagle-card', { hasText: 'What can I do with this audio' });
  await mediaCard.getByRole('button', { name: /Spectrogram/ }).click();
  await expect(page.getByText(/Spectrogram — 5s/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('img[alt="spectrogram heatmap"]').first()).toBeVisible();
});

test('AUDIO-02: transcript via gateway STT — mocked provider, honest labels', async ({ page }) => {
  await page.route('**/audio/transcriptions*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ text: 'Can we go eighteen percent discount on the enterprise tier?', model: 'whisper-v3' }) }));
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText(/audio studio/i).first()).toBeVisible({ timeout: 45_000 });
  const mediaCard = page.locator('.eagle-card', { hasText: 'What can I do with this audio' });
  await mediaCard.getByRole('button', { name: /Transcribe/ }).click();
  await expect(page.getByText('Can we go eighteen percent discount on the enterprise tier?').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Transcript — via whisper-v3/).first()).toBeVisible();
});

test('AUDIO-03: clip editor — trim bounds export a local WAV', async ({ page }) => {
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText(/audio studio/i).first()).toBeVisible({ timeout: 45_000 });
  await page.locator('#clip-end').fill('2');
  await page.getByRole('button', { name: /Export clip/ }).click();
  await expect(page.getByText(/Clip 0–2s/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('audio').first()).toBeVisible();
});

test('IMAGE-01: compare — side-by-side, observable properties only', async ({ page }) => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: png }]);
  await expect(page.getByText(/image studio/i).first()).toBeVisible({ timeout: 45_000 });
  await page.locator('#compare-input').setInputFiles([{ name: 'b.png', mimeType: 'image/png', buffer: png }]);
  await expect(page.getByText('A · a.png (0KB)').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('B · b.png (0KB)').first()).toBeVisible();
  await expect(page.getByText(/observable properties only/).first()).toBeVisible();
});

test('VIDEO-01: contact sheet — sampled frames land as cards, fully local', async ({ page }) => {
  const webmPath = FIX('generated/clip-10s.webm');
  test.skip(!fs.existsSync(webmPath), 'ffmpeg unavailable at fixture-generation time');
  const webm = fs.readFileSync(webmPath);
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'clip-10s.webm', mimeType: 'video/webm', buffer: webm }]);
  await expect(page.getByText(/video inspector/i).first()).toBeVisible({ timeout: 45_000 });
  const videoCard = page.locator('.eagle-card', { hasText: 'What can I do with this video' });
  await videoCard.getByRole('button', { name: /Contact sheet/ }).click();
  await expect(page.getByText(/contact sheet/i).first()).toBeVisible({ timeout: 30_000 });
});

test.use({ launchOptions: { args: ['--use-fake-ui-for-media-stream', '--auto-select-desktop-capture-source=Entire screen'] } });
test('SEC-02: consent screen capture shows a visible live indicator', async ({ page }) => {
  await page.goto('./');
  const supported = await page.evaluate(() => !!navigator.mediaDevices?.getDisplayMedia);
  test.skip(!supported, 'getDisplayMedia unavailable in this browser');
  await page.getByRole('button', { name: 'Lens' }).click();
  await page.getByRole('button', { name: /Capture screen/ }).click();
  await page.waitForTimeout(3000); // auto-grant needs the fake UI flags
  const granted = await page.evaluate(() => document.body.innerText.includes('screen capture LIVE'));
  test.skip(!granted, 'display-capture auto-grant unavailable in this browser — consent capture verified manually');
  await expect(page.getByText('screen capture LIVE').first()).toBeVisible();
  await page.getByRole('button', { name: /Stop screen capture/ }).click();
  await expect(page.getByText('screen capture LIVE')).toHaveCount(0);
});

test('CHAT-01: copilot thread — bubbles, flow checklist, deterministic answers', async ({ page }) => {
  await buildPricing(page);
  await expect(page.getByTestId('flow-checklist').getByText('Studio committed')).toBeVisible();
  await page.getByPlaceholder(/Tell the agent/).fill('make it a pie');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('copilot-thread')).toBeVisible();
  await expect(page.getByText(/Recomposing with a pie/).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-testid="copilot-thread"] .eagle-chip', { hasText: 'make it a pie' })).toBeVisible();
});

test('CHAT-02: tool call — the copilot acts through the ONE dispatcher', async ({ page }) => {
  test.setTimeout(180_000); // the loop makes 2 model calls — needs headroom under parallel load
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (body.includes('EagleForge copilot')) {
      copilotCalls += 1;
      const message = copilotCalls === 1
        ? { tool_calls: [{ id: 'c1', function: { name: 'dispatch_action', arguments: JSON.stringify({ actionType: 'compute', baseRevision: 1, arguments: { key: 'discount', value: 16 } }) } }] }
        : { content: 'Discount set to 16 — applied through the kernel dispatcher.' };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message }] }) });
      return;
    }
    if (body.includes('"max_tokens":1')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'ok' } }] }) });
      return;
    }
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"stage-b down"}}' });
  });
  await buildPricing(page);
  await page.getByPlaceholder(/Tell the agent/).fill('set the discount to 16');
  await page.keyboard.press('Enter');
  await expect(page.getByText('✓ dispatch_action').first()).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('input[type=range]').first()).toHaveValue('16', { timeout: 25_000 });
  await expect(page.getByText('Discount set to 16 — applied through the kernel dispatcher.').first()).toBeVisible({ timeout: 25_000 });
});

test('CHAT-03: propose_actions — one-click buttons render and act', async ({ page }) => {
  let copilotCalls = 0;
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (body.includes('EagleForge copilot')) {
      copilotCalls += 1;
      const message = copilotCalls === 1
        ? { tool_calls: [{ id: 'c1', function: { name: 'propose_actions', arguments: JSON.stringify({ actions: [{ label: '⎘ Artifact from snapshot', actionType: 'create-artifact', arguments: {} }] }) } }] }
        : { content: 'I suggested an artifact export — one click away.' };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message }] }) });
      return;
    }
    if (body.includes('"max_tokens":1')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'ok' } }] }) });
      return;
    }
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"stage-b down"}}' });
  });
  await buildPricing(page);
  await page.getByPlaceholder(/Tell the agent/).fill('give me an artifact');
  await page.keyboard.press('Enter');
  const btn = page.locator('[data-testid="suggested-actions"] button', { hasText: 'Artifact from snapshot' });
  await expect(btn).toBeVisible({ timeout: 25_000 });
  const dl = page.waitForEvent('download');
  await btn.click();
  const download = await dl;
  expect(download.suggestedFilename()).toContain('eagle-artifact');
});

test('FLOW-01: linked views — a chart selection filters the linked table', async ({ page }) => {
  await buildPricing(page);
  await expect(page.locator('.eagle-panel', { hasText: '· linked to selection' })).toHaveCount(0);
  await page.locator('div[title^="Select"]').first().click(); // a barchart bar publishes its selection
  await expect(page.locator('.eagle-panel', { hasText: '· linked to selection' }).first()).toBeVisible();
  const linkedRows = page.locator('.eagle-panel', { hasText: '· linked to selection' }).locator('tbody tr');
  await expect(linkedRows).toHaveCount(1); // exactly the selected category flows through
});

test('FLOW-02: mixed drop → combine into ONE linked workstation', async ({ page }) => {
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([
    { name: 'tone.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) },
    { name: 'policy.txt', mimeType: 'text/plain', buffer: Buffer.from('Policy: minimum margin 25 percent on enterprise deals.') },
  ]);
  await expect(page.locator('.eagle-batchbar')).toBeVisible({ timeout: 60_000 }); // 2 studios from the mixed drop
  await page.getByRole('button', { name: /Combine into one workstation/ }).click();
  await expect(page.getByRole('heading', { name: /Combined Workstation — 2 sources/ })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/Waveform — tone\.wav/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/policy\.txt/i).first()).toBeVisible();
});

test('UI-07: workstation docks cards by props.region', async ({ page }) => {
  await buildPricing(page);
  await page.locator('[data-testid="mode-switcher"] button', { hasText: 'workstation' }).click();
  await expect(page.locator('div[data-region="main"]')).toBeVisible();
  await expect(page.locator('div[data-region="right"]').getByText('Customer discount').first()).toBeVisible();
  await expect(page.locator('div[data-region="bottom"]').getByText('Export verified scenario').first()).toBeVisible();
});

test('PIVOT-01: Perspective boots for real with cross-origin isolation', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'citadel_roles_sample.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(fs.readFileSync(FIX('citadel_roles_sample.csv'))),
  }]);
  await expect(page.getByText(/Analytics Studio/i).first()).toBeVisible({ timeout: 45_000 });
  // the preview/deploy origin sends COOP+COEP — the page is cross-origin isolated
  await expect(page.evaluate(() => window.crossOriginIsolated)).resolves.toBe(true);
  // the pivot host mounts the REAL viewer (cold wasm load — generous window;
  // the host first shows the honest "booting…" hint, the viewer lands after)
  await page.waitForFunction(
    () => !!document.querySelector('[data-testid="pivot-host"] perspective-viewer'),
    undefined,
    { timeout: 55_000 },
  );
  // and when boot succeeds, the honest fallback never shows
  await expect(page.getByText(/needs cross-origin isolation/)).toHaveCount(0);
  // Phase 4: the row chip tells the truth about the pivot's BOUND dataset —
  // here the aggregated breakdown (one row per group), not the raw CSV.
  const boundRows = await page.evaluate(() => {
    const tables = [...document.querySelectorAll('table')];
    const t = tables.find((tb) => tb.textContent?.includes('avg_minimum_base_pay'));
    return t ? t.querySelectorAll('tbody tr').length : 0;
  });
  expect(boundRows).toBeGreaterThan(0);
  await expect(page.getByTestId('pivot-rows')).toHaveText(`${boundRows} rows`);
  // Phase 4: the spec's row/value/agg landed as a REAL pivot config — the
  // viewer's save() (5.9 vocabulary) must show a group_by + a bound column
  // with its aggregate after the property-API application.
  const savedConfig = (): Promise<{ group_by: unknown; columns: unknown; aggregates: unknown } | null> =>
    page.evaluate(async () => {
      const v = document.querySelector('perspective-viewer') as unknown as { save?: () => Promise<Record<string, unknown>> } | null;
      if (!v || typeof v.save !== 'function') return null;
      try {
        const cfg = await v.save();
        return { group_by: cfg.group_by ?? null, columns: cfg.columns ?? null, aggregates: cfg.aggregates ?? null };
      } catch {
        return null; // no panel yet — poll again
      }
    });
  await expect
    .poll(async () => {
      const cfg = await savedConfig();
      return !!cfg && Array.isArray(cfg.group_by) && cfg.group_by.length > 0 && Array.isArray(cfg.columns) && cfg.columns.length > 0 && !!cfg.aggregates && Object.keys(cfg.aggregates).length > 0;
    }, { timeout: 20_000 })
    .toBe(true);
  const cfg = await savedConfig();
  expect(cfg?.group_by).toContain('category'); // the spec's pivot dimension, applied
  expect(Object.keys(cfg?.aggregates ?? {})).toContain('avg_minimum_base_pay');
});

test('JIT-01: the full EagleKit vocabulary registers (845 tools, headless subset executable)', async ({ page }) => {
  await page.goto('./');
  await expect.poll(
    () => page.evaluate(() => (window as unknown as { __eagleforgeJellykit?: { total: number; headless: number } }).__eagleforgeJellykit?.total ?? 0),
    { timeout: 30_000 },
  ).toBe(845);
  const counts = await page.evaluate(() => (window as unknown as { __eagleforgeJellykit?: { total: number; headless: number } }).__eagleforgeJellykit);
  expect((counts?.headless ?? 0)).toBeGreaterThanOrEqual(50);
});

test('JIT-02: a JellyKit calculator executes headlessly through the dispatcher', async ({ page }) => {
  await buildPricing(page);
  await expect.poll(
    () => page.evaluate(() => (window as unknown as { __eagleforgeJellykit?: { total: number } }).__eagleforgeJellykit?.total ?? 0),
    { timeout: 30_000 },
  ).toBe(845); // the JIT vocabulary must be registered before acting
  await page.evaluate(() =>
    (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction({
      actionId: crypto.randomUUID(),
      workspaceId: 'pricing-studio',
      baseRevision: 1,
      actionType: 'execute-tool',
      arguments: { capabilityId: 'jellykit.business.cagr-calculator', input: { startValue: 100, endValue: 200, period: 1 } },
    }));
  await expect.poll(() =>
    page.evaluate(() => (window as unknown as { __eagleforgeLastToolResult?: { output?: { rate?: number }; valid?: boolean } }).__eagleforgeLastToolResult?.valid),
    { timeout: 20_000 },
  ).toBe(true);
  const out = await page.evaluate(() =>
    (window as unknown as { __eagleforgeLastToolResult?: { output?: { result?: { sections?: Array<{ kind: string; stats?: Array<{ label: string; value: string }> }> } } } }).__eagleforgeLastToolResult?.output,
  );
  const stat = out?.result?.sections?.find((s) => s.kind === 'stats')?.stats?.find((st) => st.label === 'Compound annual growth rate');
  expect(stat?.value).toBe('100%'); // 100 → 200 in 1 year = +100% CAGR, real EagleKit logic
});

test('JIT-03: embed-only EagleKit tools fail honestly — never a fake result', async ({ page }) => {
  await buildPricing(page);
  await page.evaluate(() =>
    (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction({
      actionId: crypto.randomUUID(),
      workspaceId: 'pricing-studio',
      baseRevision: 1,
      actionType: 'execute-tool',
      arguments: { capabilityId: 'jellykit.text.word-counter', input: { text: 'hello world' } },
    }));
  await expect(page.getByText('tool.failed').first()).toBeVisible({ timeout: 20_000 });
});

test('KIT-EMB-01: the kit embed capability runs the vocabulary — or says exactly why not', async ({ page }) => {
  await buildPricing(page);
  const appPresent = await page.evaluate(async () => {
    // Probe the installer's MARKER file, never the app root: SPA fallback
    // servers answer missing paths with 200 + index.html, which would
    // false-positive and turn the run into a 60s iframe timeout.
    let present = false;
    try {
      const res = await fetch('./jellykit/app/kit-export.json', { cache: 'no-store' });
      present = res.ok && ((await res.json()) as { kitExport?: boolean })?.kitExport === true;
    } catch {
      present = false;
    }
    (window as unknown as { __eagleforge: { dispatchAction: (x: unknown) => void } }).__eagleforge.dispatchAction({
      actionId: crypto.randomUUID(),
      workspaceId: 'pricing-studio',
      baseRevision: 1,
      actionType: 'execute-tool',
      arguments: { capabilityId: 'jellykit.embed.run.v1', input: { toolId: 'jellykit.text.word-counter', text: 'hello world from the kit embed' } },
    });
    return present;
  });
  if (appPresent) {
    await expect
      .poll(
        () =>
          page.evaluate(() => !!(window as unknown as { __eagleforgeLastToolResult?: unknown }).__eagleforgeLastToolResult),
        { timeout: 90_000 },
      )
      .toBe(true);
  } else {
    await expect(page.getByText('tool.failed').first()).toBeVisible({ timeout: 60_000 });
  }
});

test('KIT-EMB-02: the kittool card embeds a real tool run — or says exactly why not', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('console', (m) => {
    // Resource-load failures are expected honest noise: the local preview's
    // model proxy refusing connections ('Failed to load resource') and the
    // kit page's worker-scope script notices ('bad HTTP response code') —
    // neither breaks the embed, which the functional assertions above prove.
    if (
      m.type() === 'error' &&
      !m.text().includes('Failed to load resource') &&
      !/bad HTTP response code/i.test(m.text())
    )
      pageErrors.push(`console: ${m.text()} @ ${m.location()?.url ?? '?'}`);
  });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await buildPricing(page);
  const appPresent = await page.evaluate(async () => {
    let present = false;
    try {
      const res = await fetch('./jellykit/app/kit-export.json', { cache: 'no-store' });
      present = res.ok && ((await res.json()) as { kitExport?: boolean })?.kitExport === true;
    } catch {
      present = false;
    }
    // the card arrives through the ONE component gate — same as any agent add
    (window as unknown as { __eagleforge: { dispatchOp: (x: unknown) => void } }).__eagleforge.dispatchOp({
      type: 'component.add',
      component: {
        id: 'kit-card-1',
        type: 'kittool',
        span: 6,
        props: { toolId: 'jellykit.text.word-counter', label: 'word counter (embed)', text: 'hello embedded world from the bridge' },
      },
    });
    return present;
  });
  // the op must actually land in the kernel — poll the committed component list
  await expect
    .poll(
      async () => {
        const s = await page.evaluate(() =>
          (window as unknown as { __eagleforge?: { state?: () => { components: Array<{ type: string }> } } }).__eagleforge?.state?.(),
        );
        return s?.components?.some((c) => c.type === 'kittool') ? 'mounted' : `missing: ${JSON.stringify(s?.components ?? s)}; console: ${pageErrors.slice(0, 4).join(' | ')}`;
      },
      { timeout: 15_000 },
    )
    .toBe('mounted');
  if (appPresent) {
    await expect(page.getByTestId('kittool-done')).toBeVisible({ timeout: 120_000 });
  } else {
    await expect(page.getByTestId('kittool-failed')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('kittool-failed')).toContainText('E_KIT_ABSENT');
    // and the honest road is always named on the card
    await expect(page.getByTestId('kittool-failed')).toContainText('run_capability');
  }
  expect(pageErrors, `page threw: ${pageErrors.slice(0, 3).join(" | ")}`).toEqual([]);
});

test('KIT-LIB-01: the Kit Library panel adds a kittool card through the ONE dispatcher', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await buildPricing(page);
  // the library opens from the header chip and the 845 are searchable
  await page.getByRole('button', { name: /Kit Library/ }).click();
  await expect(page.getByTestId('kit-library')).toBeVisible();
  await page.getByTestId('kit-search').fill('word counter');
  // exact text — the PDF variant ("PDF Word & Character Counter") is a
  // different, file-driven tool that honestly refuses a text-less run
  const counterRow = page
    .getByTestId('kit-row')
    .filter({ has: page.getByText('Word & Character Counter', { exact: true }) })
    .first();
  await expect(counterRow).toBeVisible(); // the 845 narrow to the searched tool
  // + card → dispatchWorkspaceAction({type:'component.add'}) — the same
  // kernel-gated road the agent uses (KIT-EMB-02); poll the committed spec
  await counterRow.getByTestId('kit-add').click();
  await expect
    .poll(
      async () => {
        const s = await page.evaluate(() =>
          (window as unknown as { __eagleforge?: { state?: () => { components: Array<{ id: string; type: string }> } } }).__eagleforge?.state?.(),
        );
        return s?.components?.some((c) => c.type === 'kittool' && c.id.startsWith('kit-')) ? 'mounted' : `missing: ${JSON.stringify(s?.components ?? s)}`;
      },
      { timeout: 15_000 },
    )
    .toBe('mounted');
  await expect(page.getByTestId('kit-library')).not.toBeVisible(); // the panel closes on add
  // the card surface is up and honest about the app export either way
  const appPresent = await page.evaluate(async () => {
    try {
      const res = await fetch('./jellykit/app/kit-export.json', { cache: 'no-store' });
      return res.ok && ((await res.json()) as { kitExport?: boolean })?.kitExport === true;
    } catch {
      return false;
    }
  });
  if (appPresent) {
    await expect(page.getByTestId('kittool-done')).toBeVisible({ timeout: 120_000 });
  } else {
    await expect(page.getByTestId('kittool-failed')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('kittool-failed')).toContainText('E_KIT_ABSENT');
  }
  expect(pageErrors, `page threw: ${pageErrors.slice(0, 3).join(" | ")}`).toEqual([]);
});

test('KIT-OUT-01: a kittool file output routes back through local ingestion — or the card stays honest with nothing to hand off', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await buildPricing(page);
  // barcode generator produces real files (image/png · image/svg+xml) — the
  // handoff road only exists once an output exists, so the test is dual-path
  const appPresent = await page.evaluate(async () => {
    let present = false;
    try {
      const res = await fetch('./jellykit/app/kit-export.json', { cache: 'no-store' });
      present = res.ok && ((await res.json()) as { kitExport?: boolean })?.kitExport === true;
    } catch {
      present = false;
    }
    (window as unknown as { __eagleforge: { dispatchOp: (x: unknown) => void } }).__eagleforge.dispatchOp({
      type: 'component.add',
      component: {
        id: 'kit-out-1',
        type: 'kittool',
        span: 6,
        props: { toolId: 'jellykit.business.barcode-generator', label: 'barcode (embed)', values: { text: 'EAGLE-012345' } },
      },
    });
    return present;
  });
  await expect
    .poll(
      async () => {
        const s = await page.evaluate(() =>
          (window as unknown as { __eagleforge?: { state?: () => { components: Array<{ type: string }> } } }).__eagleforge?.state?.(),
        );
        return s?.components?.some((c) => c.type === 'kittool') ? 'mounted' : 'missing';
      },
      { timeout: 15_000 },
    )
    .toBe('mounted');
  if (appPresent) {
    await expect(page.getByTestId('kittool-done')).toBeVisible({ timeout: 120_000 });
    const use = page.getByTestId(/^kit-use-/).first();
    await expect(use).toBeVisible({ timeout: 30_000 });
    await use.click();
    // The file routes through local ingestion (magic-byte detect → Image
    // Studio) and the workspace commits it — the session shows the PNG. The
    // card's own sent-chip is ephemeral: the commit recomposes the canvas and
    // may evict a hand-added card, so assert the OUTCOME, not the chip.
    await expect(page.getByText(/barcode-code128\.png/i).first()).toBeVisible({ timeout: 30_000 });
  } else {
    await expect(page.getByTestId('kittool-failed')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('kittool-failed')).toContainText('E_KIT_ABSENT');
    // honest absence: no output → no handoff button anywhere
    await expect(page.getByTestId(/^kit-use-/)).toHaveCount(0);
  }
  expect(pageErrors, `page threw: ${pageErrors.slice(0, 3).join(" | ")}`).toEqual([]);
});

test('UI-08: workstation goes full-bleed with auto-regions + applied objective', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'titles.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('title,likes\nThe Pretty Good Roast Show,239\nHow To Deal With Drunk Uncles,136\nDirecting Sonam Kapoor,191'),
  }]);
  await expect(page.getByText(/Analytics Studio/i).first()).toBeVisible({ timeout: 45_000 });
  // the drop's suggested objective replaces the stale sample prompt
  const footerVal = await page.locator('footer input').first().inputValue();
  expect(footerVal.toLowerCase()).not.toContain('enterprise pricing calculator');
  await page.locator('[data-testid="mode-switcher"] button', { hasText: 'workstation' }).click();
  // full-bleed: the shell drops max-w in workstation mode
  const shellHasBleed = await page.evaluate(() => {
    let el = document.querySelector('main')?.parentElement;
    while (el && el !== document.body) {
      if (el.className.includes('max-w-none')) return true;
      if (el.className.includes('max-w-7xl')) return false;
      el = el.parentElement;
    }
    return false;
  });
  expect(shellHasBleed).toBe(true);
  // auto-regions: badges dock right, quote/read docks bottom — no hints needed
  await expect(page.locator('div[data-region="right"]').getByText('Grouped by').first()).toBeVisible();
  await expect(page.locator('div[data-region="bottom"]').getByText(/Read/).first()).toBeVisible();
  // long text truncates with a tooltip instead of wrapping per character
  await expect(page.locator('.eagle-panel table td span[title]').first()).toBeVisible();
});

// ─── Audit P0-01 / P0-02 / Phase 4 — candidate lifecycle, race journeys, templates ───

test('DAG-04: keyless build SKIPS stage B — no outbound model request, no red job, deterministic studio stands', async ({ page }) => {
  let modelRequests = 0;
  await page.route('**/chat/completions*', (route) => { modelRequests += 1; return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"should never be called"}}' }); });
  await page.route('**/fw/v1/models*', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); // deployment serves nothing
  await buildPricing(page);
  await expect(page.getByText(/stage B skipped — no model access/).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  expect(modelRequests, 'a keyless build must not fire a doomed compose request').toBe(0);
  await expect(page.getByText('recomposed ✓')).toHaveCount(0);
  await expect(page.getByText('model.plan.proposed')).toHaveCount(0);
  await expect(page.getByText('rev 1', { exact: true })).toBeVisible(); // stage A is the product
});

test('DAG-05: a media drop during a pending recompose wins — the late plan never replaces the audio studio (audit race journey)', async ({ page }) => {
  await enableServerModel(page);
  const composition = {
    plan: {
      planId: 'late-plan', workspaceId: 'pricing-studio', revision: 99,
      inputs: { discount: { type: 'number', value: 12 }, totalListRevenue: { type: 'number', value: 0 }, totalCost: { type: 'number', value: 0 } },
      nodes: [{ id: 'discountedRevenue', capabilityId: 'eagle.data.compute.v1', dependencies: [], validators: [], input: { a: { source: 'input', ref: 'totalListRevenue' }, b: { source: 'input', ref: 'discount' }, op: { source: 'literal', value: 'discMul' } }, timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false }],
      createdAt: new Date().toISOString(),
    },
    workspace: { schema: 'eagle.workspace.v1', revision: 99, title: 'Late Pricing Recompose', layout: { type: 'grid', columns: 12 }, components: [{ id: 'm1', type: 'stattile', span: 7, props: { label: 'Discounted revenue' }, bindings: { value: { source: 'node', ref: 'node.discountedRevenue.output.value' } } }] },
  };
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    const isReason = body.includes('Reason about this composition request');
    await new Promise((r) => setTimeout(r, isReason ? 0 : 5000)); // compose lands AFTER the user moved on
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: JSON.stringify(isReason ? { intent: 'x', dataFit: 'y', tools: [], sketch: 'z' } : composition) } }] }) });
  });
  const composeDone = page.waitForResponse((r) => r.url().includes('chat/completions') && (r.request().postData() ?? '').includes('workspace') && !(r.request().postData() ?? '').includes('Reason about this composition request'));
  await buildPricing(page);
  // the user goes Home and drops an audio file BEFORE the model's plan arrives
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  const wav = fs.readFileSync(FIX('generated/tone-5s.wav'));
  await page.locator('#file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText('Audio Studio').first()).toBeVisible({ timeout: 45_000 });
  await composeDone;
  await page.waitForTimeout(1500); // let the supersede guard run
  // the audio studio is intact — the late pricing plan never replaced it
  await expect(page.getByText('Audio Studio').first()).toBeVisible();
  await expect(page.getByText('Late Pricing Recompose')).toHaveCount(0);
  await expect(page.getByText('recomposed ✓')).toHaveCount(0);
  await expect(page.getByText(/superseded/i).first()).toBeVisible({ timeout: 15_000 });
});

test('TPL-01: Home template launchers build Decision Studio and Data Intelligence through the SAME kernel', async ({ page }) => {
  await page.route('**/fw/v1/models*', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.goto('./');
  await expect(page.getByTestId('template-launchers')).toBeVisible();
  await page.getByTestId('template-data-intelligence').click();
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('EXECUTED').first()).toBeVisible({ timeout: 30_000 }); // committed through the kernel, not a mock
  await expect(page.getByText('Grouped by').first()).toBeVisible();
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByTestId('template-decision-studio').click();
  await expect(page.getByText('Enterprise Pricing Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('VERIFIED').first()).toBeVisible({ timeout: 30_000 });
});

/* ── Sketch round: workstation by default · resizable panes · the document on stage · local PDF merge ── */

test('DOCVIEW-E2E-001: a PDF drop lands in workstation by default — the real page on stage, the Analysis rail, a copilot that drags and stays', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{ name: 'policy.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(FIX('generated/policy.pdf')) }]);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  // no mode click: a fresh profile IS the workstation (the default, not a stored choice)
  await expect(page.locator('div[data-mode="workstation"]')).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => localStorage.getItem('eagleforge.mode'))).toBeNull();
  // the document itself — a rasterized page, rendered locally
  const viewer = page.locator('[data-testid="doc-viewer"]');
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText('policy.pdf');
  await expect(page.locator('[data-testid="doc-page"] canvas').first()).toBeVisible({ timeout: 30_000 });
  // the analysis rail is named and sits under the stage with the verification + export
  const rail = page.locator('[data-testid="analysis-rail"]');
  await expect(rail).toBeVisible();
  await expect(rail).toContainText('Analysis');
  await expect(rail).toContainText('Export extracted text');
  // the copilot's left rule is a separator carrying its width; a drag left widens it and the width is kept
  const handle = page.getByRole('separator', { name: 'Resize the copilot' });
  await expect(handle).toHaveAttribute('aria-valuenow', '320');
  const hb = (await handle.boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 - 80, hb.y + hb.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow', '400');
  // the separator lives inside the copilot aside — measure that element directly
  const copilotWidth = () => handle.evaluate((el) => Math.round((el.parentElement as HTMLElement).getBoundingClientRect().width));
  await expect.poll(copilotWidth).toBe(400);
  expect(await page.evaluate(() => localStorage.getItem('eagleforge.copilotW'))).toBe('400');
});

test('DOCMERGE-E2E-001: two PDFs in one drop → the options bar → merge into ONE PDF → a single Document Studio carrying every page', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([
    { name: 'products-sheet.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(FIX('generated/products-sheet.pdf')) },
    { name: 'policy.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(FIX('generated/policy.pdf')) },
  ]);
  const options = page.locator('[data-testid="doc-options"]');
  await expect(options).toBeVisible({ timeout: 90_000 }); // two studios from one drop → the options bar
  await expect(options).toContainText('2 workspaces');
  await expect(options).toContainText('Combine into one workstation');
  await page.getByRole('button', { name: /Merge 2 PDFs into one/ }).click();
  const viewer = page.locator('[data-testid="doc-viewer"]');
  await expect(viewer).toContainText('products-sheet +1 merged.pdf', { timeout: 60_000 });
  await expect(viewer).toContainText('2 pages'); // one page per source — nothing lost, nothing re-rendered
  await expect(page.locator('[data-testid="doc-page"] canvas')).toHaveCount(2, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Document Studio' })).toBeVisible();
  await expect(page.locator('[data-testid="analysis-rail"]')).toBeVisible();
});


