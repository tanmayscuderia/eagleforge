import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE = 'https://srv1300765.hstgr.cloud/eagleforge/';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const OUT = '/Users/tanmaytiwari/Development/eagle-live/quality/raw/live-verify';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.getByText(/✦ AI ·/).click();
await page.locator('#hub-provider').selectOption('zai-coding');
await page.locator('#hub-key').fill(KEY);
await page.locator('#hub-connect').click();
await page.getByText(/models loaded/i).first().waitFor({ timeout: 45_000 });
await page.getByRole('button', { name: 'glm-5.4', exact: true }).click();
await page.getByTitle('Close').click();
console.log('pill after pin:', await page.getByText(/✦ AI ·/).innerText());
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/citadel_securities_80_roles_nov_2026.csv');
const t0 = Date.now();
try {
  await page.getByText(/analytics studio/i).first().waitFor({ state: 'visible', timeout: 150_000 });
  console.log('analytics studio appeared after', Date.now() - t0, 'ms');
} catch {
  console.log('analytics studio NEVER appeared in 150s');
}
console.log('pill now:', await page.getByText(/✦ AI ·/).innerText().catch(() => 'n/a'));
const body = await page.evaluate(() => document.body.innerText);
for (const l of body.split('\n')) if (/ingest|studio|skip|⚠|✓|composed|fallback|validated/i.test(l)) console.log('APP>', l.slice(0, 140));
await page.screenshot({ path: OUT + '/05-csv-state.png' });
await b.close();
