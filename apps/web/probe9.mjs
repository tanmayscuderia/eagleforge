import { chromium } from '@playwright/test';
import fs from 'node:fs';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGE-ERR:', m.text().slice(0, 160)); });
const calls = [];
await page.route('**/eagleforge/api/zai/**', async (route) => {
  const req = route.request();
  let info = { url: req.url().slice(-70), model: null, thinking: null, hasImage: false, status: null, served: null, contentLen: null };
  try { const body = req.postDataJSON(); info.model = body.model; info.thinking = JSON.stringify(body.thinking); const last = body.messages?.at(-1)?.content; info.hasImage = Array.isArray(last) && last.some((p) => p.type === 'image_url'); } catch {}
  const resp = await route.fetch();
  info.status = resp.status();
  const text = await resp.text();
  try { const j = JSON.parse(text); info.served = j.model; const c = j.choices?.[0]?.message?.content ?? ''; info.contentLen = c.length; info.head = c.slice(0, 100).replace(/\n/g, ' '); } catch { info.head = text.slice(0, 120); }
  calls.push(info);
  await route.fulfill({ response: resp });
});
await page.goto('http://127.0.0.1:4173/eagleforge/');
await page.getByText(/✦ AI ·/).click();
await page.locator('#hub-provider').selectOption('zai-coding');
await page.locator('#hub-key').fill(KEY);
await page.locator('#hub-connect').click();
await page.waitForTimeout(6000);
await page.getByRole('button', { name: 'glm-5.4', exact: true }).click();
await page.getByTitle('Close').click();
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png');
await expect2(page, /image studio/i);
await page.getByRole('button', { name: /Describe with AI/ }).click();
await page.waitForTimeout(30000);
console.log('CALLS:', JSON.stringify(calls, null, 1));
const body = await page.evaluate(() => document.body.innerText);
for (const l of body.split('\n')) if (/vision|⚠|describe/i.test(l)) console.log('APP>', l.slice(0, 130));
await b.close();
function expect2(page, re) { return page.getByText(re).first().waitFor({ state: 'visible', timeout: 45000 }).catch((e) => console.log('WAIT-FAIL', re)); }
