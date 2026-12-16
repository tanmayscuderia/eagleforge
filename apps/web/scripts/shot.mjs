/**
 * Screenshot + console-capture helper for visual double-checks.
 * Usage: node scripts/shot.mjs <url> <out.png> [clickSelector...] [--wait=ms]
 */
import { chromium } from '@playwright/test';

const [, , url, out, ...rest] = process.argv;
const waitArg = rest.find((a) => a.startsWith('--wait='));
const extraWait = waitArg ? Number(waitArg.split('=')[1]) : 800;
const clicks = rest.filter((a) => !a.startsWith('--'));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(extraWait);
for (const sel of clicks) {
  try {
    await page.click(sel, { timeout: 5000 });
    await page.waitForTimeout(extraWait);
  } catch (e) {
    logs.push(`[shot] click failed: ${sel} — ${e.message.split('\n')[0]}`);
  }
}
await page.screenshot({ path: out, fullPage: false });
console.log(JSON.stringify({ out, logs: logs.slice(-25) }, null, 2));
await browser.close();
