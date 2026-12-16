/**
 * Browser E2E — the audit's P0 list: build from fixture → slider recompute →
 * badge states → session restore across reload. Runs against the live deploy.
 */
import { test, expect } from '@playwright/test';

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
