/**
 * Browser E2E — business recipes (Final Pack V2): the gallery over 60
 * declarative launchers, readiness DERIVED from real inputs + the registry,
 * the explicit launch (sample only when nothing real is loaded — never over a
 * real dataset), and recipe follow-ups as agent intents. Titles embed their
 * stable catalog IDs (quality/test-catalog.json).
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const FIX = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));
type Identity = { workspaceId: string; sessionId: string; artifacts: string[]; runId: string | null; recipeId: string | null };
const identity = (page: Page): Promise<Identity> =>
  page.evaluate(() => (window as unknown as { __eagleforge: { identity: () => Identity } }).__eagleforge.identity());

const keyless = (page: Page) => page.route('**/fw/v1/models*', (route: Route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));

test('RECIPE-E2E-001: recipe gallery — 60 recipes with derived readiness; explicit launch; a real dataset is never overwritten', async ({ page }) => {
  test.setTimeout(180_000);
  await keyless(page);
  await page.goto('./');
  await page.getByTestId('template-business-recipes').click();
  const gallery = page.getByTestId('recipe-gallery');
  const list = gallery.getByTestId('recipe-list').locator(':scope > button');
  await expect(gallery).toBeVisible();
  await expect(list).toHaveCount(60); // every descriptor made it into the product
  // honest readiness with NOTHING ingested: table recipes need a table, declared previews stay previews
  await expect(page.getByTestId('recipe-finance.invoice-reconciliation')).toHaveAttribute('data-level', 'needs-input');
  await expect(page.getByTestId('recipe-general.screen-copilot')).toHaveAttribute('data-level', 'preview');
  await page.getByTestId('recipe-search').fill('invoice');
  await expect(page.getByTestId('recipe-finance.invoice-reconciliation')).toBeVisible();
  expect(await list.count()).toBeLessThan(60);
  await page.getByTestId('recipe-finance.invoice-reconciliation').click();
  const sheet = page.getByTestId('recipe-launch');
  await expect(sheet.getByText('Needs a table')).toBeVisible();
  await expect(sheet.getByTestId('recipe-launch-current')).toHaveCount(0); // nothing to build over → no "use what is here"
  await expect(sheet.getByText(/Nothing is loaded over your data/)).toBeVisible();
  await sheet.getByTestId('recipe-launch-sample').click(); // the EXPLICIT choice
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('EXECUTED').first()).toBeVisible({ timeout: 45_000 }); // committed — the launch then applies the recipe context
  const banner = page.getByTestId('recipe-banner');
  await expect(banner).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('recipe-banner').getByText('finance.invoice-reconciliation')).toBeVisible();
  await expect(page.getByTestId('recipe-sample-note')).toBeVisible(); // the sample is labeled on the workspace itself, never passed off as data
  expect(await page.getByTestId('recipe-steps').locator('li').count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId('recipe-followups').getByRole('button').first()).toBeVisible();
  expect((await identity(page)).recipeId).toBe('finance.invoice-reconciliation');
  // ── never overwrite a REAL dataset by choosing a recipe ──
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.locator('#file-input').setInputFiles(FIX('generated/products.csv'));
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('EXECUTED').first()).toBeVisible({ timeout: 30_000 });
  const real = await identity(page);
  expect(real.artifacts).toEqual(['products.csv']);
  expect(real.recipeId).toBeNull(); // a plain drop leaves the recipe context
  await page.getByRole('button', { name: 'Home', exact: true }).click(); // the drop moved to the canvas
  await page.getByTestId('template-business-recipes').click();
  await page.getByTestId('recipe-search').fill('kpi');
  await page.getByTestId('recipe-executive.kpi-explorer').click();
  await expect(page.getByTestId('recipe-launch')).toBeVisible();
  await expect(page.getByTestId('recipe-launch-current')).toContainText('products.csv'); // "Use what is here — products.csv"
  await expect(page.getByTestId('recipe-launch-sample')).toHaveCount(0); // a real table is loaded → no sample offer
  await expect(page.getByTestId('recipe-launch-detail')).toContainText('Columns not found'); // honest about the gap
  await page.getByTestId('recipe-launch-current').click();
  await expect(page.getByTestId('recipe-banner').getByText('executive.kpi-explorer')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('recipe-sample-note')).toHaveCount(0); // launched over the REAL table — no sample label
  const after = await identity(page);
  expect(after.artifacts).toEqual(['products.csv']); // the same artifact is retained
  expect(after.workspaceId).toBe(real.workspaceId); // the same workspace — nothing was replaced
  expect(after.recipeId).toBe('executive.kpi-explorer');
});

test('RECIPE-E2E-002: recipe follow-ups are intents — the click reaches the copilot with the recipe steps in its brief', async ({ page }) => {
  test.setTimeout(150_000);
  await keyless(page);
  const briefs: string[] = [];
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    if (!body.includes('EagleForge copilot')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: 'ok' } }] }) });
    briefs.push(body);
    // the mock answers from what the BRIEF carries — it cannot pretend to know the recipe
    const aware = body.includes('recipe steps (guided');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-mock', choices: [{ message: { content: aware ? 'ACK-RECIPE-AWARE: I will resolve each step to a real tool.' : 'ACK-NO-RECIPE' } }] }) });
  });
  await page.goto('./');
  await page.getByTestId('template-business-recipes').click();
  await page.getByTestId('recipe-search').fill('dataset explorer');
  await page.getByTestId('recipe-data.dataset-explorer').click();
  await page.getByTestId('recipe-launch-sample').click();
  await expect(page.getByTestId('recipe-banner').getByText('data.dataset-explorer')).toBeVisible({ timeout: 45_000 });
  const firstFollowUp = page.getByTestId('recipe-followups').getByRole('button').first();
  const followUpText = (await firstFollowUp.innerText()).trim();
  await firstFollowUp.click();
  const thread = page.getByTestId('copilot-thread');
  await expect(thread.getByText(followUpText)).toBeVisible({ timeout: 15_000 }); // the intent is the user's message
  await expect(thread.getByText('ACK-RECIPE-AWARE')).toBeVisible({ timeout: 25_000 }); // answered through the kernel, with the recipe in the brief
  const brief = briefs[briefs.length - 1];
  expect(brief).toContain('recipe steps (guided');
  expect(brief).toContain('Dataset explorer'); // the objective the workspace runs under
  await expect(page.getByTestId('recipe-banner')).toBeVisible(); // the banner survives the turn
});