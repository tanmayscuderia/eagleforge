#!/usr/bin/env node
/**
 * Visual goldens — capture the app at the baseline viewports and compare
 * against the committed baselines in apps/web/design-baseline/.
 *
 *   pnpm test:visual                  # capture → compare → report (exit 1 on drift)
 *   pnpm test:visual -- --update      # refresh the committed baselines
 *
 * Requires a running preview: E2E_BASE_URL or the default local preview
 * (pnpm --filter @eagle/web build && pnpm --filter @eagle/web exec vite preview).
 * PNGs are compared byte-for-byte (sha256). Headless Chromium rendering is
 * deterministic per machine, so this is a LOCAL gate (font rasterization
 * drifts across machines — CI runs the functional suite instead). Re-baseline
 * intentionally: drift is a review signal, not noise to be auto-accepted.
 */
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const UPDATE = process.argv.includes('--update');
const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173/eagleforge/';
const BASELINE = new URL('../../apps/web/design-baseline/', import.meta.url);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'eagle-visual-'));

const SHOTS = [
  ...['light', 'dark'].flatMap((scheme) =>
    [[390, 844], [768, 1024], [1440, 900]].map(([width, height]) => ({
      name: `home-${scheme}-${width}.png`, scheme, width, height, workspace: false,
    })),
  ),
  ...['light', 'dark'].flatMap((scheme) =>
    [[1440, 900], [390, 844]].map(([width, height]) => ({
      name: `workspace-${scheme}-${width}.png`, scheme, width, height, workspace: true,
    })),
  ),
];

console.log(`visual goldens · ${UPDATE ? 'UPDATE' : 'verify'} mode · ${SHOTS.length} shots · ${BASE}`);
const browser = await chromium.launch();
let captured = 0;
const failed = [];
for (const shot of SHOTS) {
  const ctx = await browser.newContext({
    colorScheme: shot.scheme,
    viewport: { width: shot.width, height: shot.height },
  });
  const page = await ctx.newPage();
  try {
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30_000 });
    if (shot.workspace) {
      await page.getByRole('button', { name: 'Try sample data' }).click();
      await page.getByRole('button', { name: 'Build workspace' }).click();
      await page.getByText('Enterprise Pricing Studio').waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1_200);
    } else {
      await page.waitForTimeout(600);
    }
    const out = path.join(UPDATE ? BASELINE.pathname : TMP, shot.name);
    await page.screenshot({ path: out, fullPage: true });
    captured++;
    console.log(`  ✓ ${shot.name}`);
  } catch (err) {
    failed.push(shot.name);
    console.log(`  ✗ ${shot.name} — ${String(err).split('\n')[0]}`);
  } finally {
    await ctx.close();
  }
}
await browser.close();

if (captured === 0) {
  console.error('\nNo shots captured — is the preview running? (E2E_BASE_URL or 127.0.0.1:4173)');
  process.exit(2);
}
if (UPDATE) {
  console.log(`\n${captured} baselines refreshed in apps/web/design-baseline/ (${failed.length} failed)`);
  process.exit(failed.length ? 1 : 0);
}

let match = 0;
const drift = [];
const missing = [];
for (const shot of SHOTS) {
  const a = path.join(BASELINE.pathname, shot.name);
  const b = path.join(TMP, shot.name);
  if (!fs.existsSync(a)) { missing.push(shot.name); console.log(`  ? ${shot.name} — no committed baseline`); continue; }
  if (!fs.existsSync(b)) continue; // capture failure already reported
  const ha = createHash('sha256').update(fs.readFileSync(a)).digest('hex').slice(0, 12);
  const hb = createHash('sha256').update(fs.readFileSync(b)).digest('hex').slice(0, 12);
  if (ha === hb) { match++; console.log(`  = ${shot.name} ${ha}`); }
  else { drift.push(shot.name); console.log(`  ≠ ${shot.name} baseline ${ha} → current ${hb}`); }
}

console.log(`\nvisual goldens: ${match} match · ${drift.length} drift · ${missing.length} missing · ${failed.length} failed (of ${SHOTS.length})`);
if (drift.length || missing.length || failed.length) {
  console.error('Visual goldens NOT green — inspect the drift, then re-baseline intentionally with: pnpm test:visual -- --update');
  process.exit(1);
}
console.log('Visual goldens green.');