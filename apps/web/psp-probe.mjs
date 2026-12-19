import { chromium } from '@playwright/test';
import fs from 'node:fs';

const csv = fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/fixtures/citadel_roles_sample.csv');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:4173/eagleforge/');
await page.locator('#file-input').setInputFiles([{ name: 'citadel_roles_sample.csv', mimeType: 'text/csv', buffer: csv }]);
await page.getByText(/Analytics Studio/i).first().waitFor({ timeout: 45_000 });
await page.waitForFunction(() => !!document.querySelector('[data-testid="pivot-host"] perspective-viewer'), undefined, { timeout: 55_000 });
const cfg = await page.evaluate(async () => {
  const v = document.querySelector('perspective-viewer');
  const out = {};
  // 1. property writes materialize the panel ASYNC — write, then wait for save() to work
  v.groupBy = [];
  for (let i = 0; i < 20 && out.panel !== 'exists'; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try { await v.save(); out.panel = 'exists'; } catch { /* panel not ready yet */ }
  }
  // 2. panel exists → NOW restore the view config
  try { await v.restore({ group_by: ['category'], columns: ['avg_minimum_base_pay'], aggregates: { avg_minimum_base_pay: 'avg' } }); out.restore = 'ok'; } catch (e) { out.restore = String(e).slice(0, 90); }
  await new Promise((r) => setTimeout(r, 1200));
  // 3. did it take?
  try { const s = await v.save(); out.group_by = JSON.stringify(s.group_by); out.aggregates = JSON.stringify(s.aggregates); } catch (e) { out.saved = 'SAVE-ERR: ' + String(e).slice(0, 50); }
  return out;
});
console.log(JSON.stringify(cfg, null, 2));
await browser.close();
