/**
 * Capture UI baselines — apps/web/design-baseline/*.png
 * Home at 390/768/1440 × light/dark (full page) + the built sample workspace
 * at 1440/390 × light/dark. Requires a running preview (default) or
 * E2E_BASE_URL. Deterministic: no keys needed (honest fallback path).
 *
 *   pnpm exec vite preview --port 4173 --strictPort --host 127.0.0.1 &
 *   node scripts/capture-baseline.mjs
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173/eagleforge/';
const OUT = new URL('../design-baseline/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

const sizes = [
  [390, 844],
  [768, 1024],
  [1440, 900],
];

const browser = await chromium.launch();
for (const colorScheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ colorScheme });
  const page = await ctx.newPage();

  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT.pathname}home-${colorScheme}-${width}.png`, fullPage: true });
    console.log(`home-${colorScheme}-${width}.png`);
  }

  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Try sample data' }).click();
    await page.getByRole('button', { name: 'Build workspace' }).click();
    await page.getByText('Enterprise Pricing Studio').waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_200);
    await page.screenshot({ path: `${OUT.pathname}workspace-${colorScheme}-${width}.png`, fullPage: true });
    console.log(`workspace-${colorScheme}-${width}.png`);
  }
  await ctx.close();
}
await browser.close();
console.log('baseline captured');