/**
 * Browser E2E — the audit's P0 list: build from fixture → slider recompute →
 * badge states → session restore across reload — plus the file-ingestion
 * pipeline (CSV/XLSX → Analytics Studio, PDF → Document Studio, honest skip).
 * Runs against the live deploy (override with E2E_BASE_URL).
 */
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fixture = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

test('home loads with the studio shell', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('What are we working on today?')).toBeVisible();
  await expect(page.getByText('Build workspace')).toBeVisible();
});

test('sample data → build → verified pricing studio', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  // deterministic pricing studio renders with real computed metrics
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Discounted revenue')).toBeVisible();
  // the badge reflects the committed snapshot (VERIFIED at 12%/25% defaults)
  await expect(page.getByText('VERIFIED', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
});

test('slider change recomputes and flips the constraint badge', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  // push discount past the compliant max (13.13%) → constraint must fail honestly
  const slider = page.locator('input[type=range]').first();
  await slider.fill('20');
  await expect(page.getByText('CONSTRAINT FAILED').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('BELOW TARGET')).toBeVisible();
});

test('session restores after reload without rebuilding', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.reload();
  // Recent sessions shelf shows the saved studio; restore brings back committed outputs
  await page.getByRole('button', { name: /Enterprise Pricing Studio/ }).first().click();
  await expect(page.getByText('Discounted revenue')).toBeVisible({ timeout: 15_000 });
});

test('CSV upload → analytics studio grouped by role family', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.csv'));
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  // deterministic fallback picked meaningful columns: Role family × avg base pay
  await expect(page.getByText('Grouped by')).toBeVisible();
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible();
  await expect(page.getByText('Breakdown')).toBeVisible();
});

test('XLSX upload → same analytics pipeline as CSV', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.xlsx'));
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible();
});

test('PDF upload → document studio extracts text locally', async ({ page }) => {
  await page.goto('./');
  // generate a real PDF at test time — nothing binary committed, nothing personal
  const pdfPath = fixture('../e2e/.tmp/generated.pdf');
  const p2 = await page.context().newPage();
  await p2.setContent(
    '<h1>EagleForge PDF extraction test</h1>' +
    '<p>Interaction regarding Sandbox Providers, dated 14 August. ' +
    'Deterministic extraction — these bytes never leave the device.</p>',
  );
  await p2.pdf({ path: pdfPath, format: 'A4' });
  await p2.close();
  await page.locator('#file-input').setInputFiles(pdfPath);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Extracted text (per page)')).toBeVisible();
  await expect(page.getByText('Sandbox Providers').first()).toBeVisible();
});

test('unsupported file type → honest skip, no crash', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('plain text — not a supported type'),
  }]);
  await expect(page.getByText('no supported files found').first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('What are we working on today?')).toBeVisible();
});
