import { chromium } from '@playwright/test';
import fs from 'node:fs';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const b = await chromium.launch();
const modes = [
  { name: 'plain', video: false, init: false },
  { name: 'video-only', video: true, init: false },
  { name: 'init-only', video: false, init: true },
  { name: 'video+init', video: true, init: true },
];
for (const m of modes) {
  const ctxOpts = { viewport: { width: 1440, height: 900 } };
  if (m.video) ctxOpts.recordVideo = { dir: '/tmp/reelprobe', size: { width: 1440, height: 900 } };
  const ctx = await b.newContext(ctxOpts);
  const page = await ctx.newPage();
  if (m.init) {
    await page.addInitScript(() => {
      const boot = () => { const d = document.createElement('div'); d.id = 'reel-cursor'; d.style.cssText = 'position:fixed;z-index:99999;width:18px;height:18px;pointer-events:none;left:-60px;top:-60px;'; document.body.appendChild(d); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
    });
  }
  await page.goto('http://127.0.0.1:4173/eagleforge/');
  await page.getByText(/✦ AI ·/).click();
  await page.locator('#hub-provider').selectOption('zai-coding');
  await page.locator('#hub-key').fill(KEY);
  await page.locator('#hub-connect').click();
  await page.getByText(/models loaded/i).first().waitFor({ timeout: 45_000 });
  await page.getByRole('button', { name: 'glm-5.4', exact: true }).click();
  await page.waitForTimeout(900);
  await page.getByTitle('Close').click();
  await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png');
  await page.getByText(/image studio/i).first().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    strip: !!Array.from(document.querySelectorAll('button')).find((x) => /Describe with AI/.test(x.innerText)),
    pill: (Array.from(document.querySelectorAll('button,span')).map((x) => x.innerText).find((t) => t.includes('✦ AI')) ?? '').slice(0, 40),
    navs: performance.getEntriesByType('navigation').length,
  }));
  console.log(m.name, '→', JSON.stringify(state));
  await ctx.close();
}
await b.close();
