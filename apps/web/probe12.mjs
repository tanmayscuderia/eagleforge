import { chromium } from '@playwright/test';
import fs from 'node:fs';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto('http://127.0.0.1:4173/eagleforge/');
await page.getByText(/✦ AI ·/).click();
await page.locator('#hub-provider').selectOption('zai-coding');
await page.locator('#hub-key').fill(KEY);
await page.locator('#hub-connect').click();
await page.getByText(/models loaded/i).first().waitFor({ timeout: 45_000 });
await page.getByRole('button', { name: 'glm-5.4', exact: true }).click();
await page.waitForTimeout(1200);
await page.getByTitle('Close').click();
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png');
await page.getByText(/image studio/i).first().waitFor({ timeout: 45_000 });
await page.waitForTimeout(1500);
const state = await page.evaluate(() => ({
  hasStrip: !!Array.from(document.querySelectorAll('button')).find((x) => /Describe with AI/.test(x.innerText)),
  pill: Array.from(document.querySelectorAll('button,span')).map((x) => x.innerText).find((t) => t.includes('✦ AI')),
}));
console.log('STATE:', JSON.stringify(state)); console.log('reloaded?', await page.evaluate(() => performance.getEntriesByType('navigation').length));
await page.screenshot({ path: '/tmp/scene7-state.png' });
await b.close();
