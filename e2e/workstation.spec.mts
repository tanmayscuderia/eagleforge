/**
 * Browser E2E — Workstation plan Phase 1/2: three layout modes over ONE
 * workspace spec, the EagleEvent bus (typed, correlated envelopes), the
 * one-dispatcher action trail, and stale-recompose supersede (epoch guard).
 * Titles embed their stable catalog IDs (quality/test-catalog.json).
 */
import { test, expect, type Page } from '@playwright/test';

/** Build the deterministic pricing studio (stage A — no model needed). */
async function buildPricing(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
}

const switchTo = (page: Page, mode: 'liquid' | 'workstation' | 'focus') =>
  page.locator('[data-testid="mode-switcher"] button', { hasText: mode }).click();

test('UI-01: layout mode switcher renders workstation over the same spec', async ({ page }) => {
  await buildPricing(page);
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
    const content = body.includes('deepseek') ? composition : reasonJson; // compose lane vs reason lane
    await new Promise((r) => setTimeout(r, 4000));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: JSON.stringify(content) } }] }),
    });
  });
  const composeDone = page.waitForResponse((r) => r.url().includes('chat/completions') && (r.request().postData() ?? '').includes('deepseek'));
  await buildPricing(page);
  await page.locator('input[type=range]').first().fill('17'); // the user moves first
  await composeDone;
  await page.waitForTimeout(800); // let the kernel run the supersede guard
  await expect(page.getByText('recomposed ✓')).toHaveCount(0); // the late plan was NOT swapped in
  await expect(page.getByText('rev 1', { exact: true })).toBeVisible(); // the stage-A commit stands
  await expect(page.locator('input[type=range]').first()).toHaveValue('17'); // the user's edit stands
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


