import { chromium } from '@playwright/test';
import fs from 'node:fs';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const pngB64 = fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png').toString('base64');
const b = await chromium.launch();
for (let i = 0; i < 2; i++) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4173/eagleforge/');
  const t = await page.evaluate(async ({ b64, key }) => {
    const blob = await (await fetch('data:image/png;base64,' + b64)).blob();
    const file = new File([blob], 'plan.png', { type: 'image/png' });
    const bmp = await createImageBitmap(file);
    const draw = (side, q) => { const s = Math.min(1, side / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * Math.min(1, s)); c.height = Math.round(bmp.height * Math.min(1, s)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
    let side = 1024, q = 0.75, d = draw(side, q), g = 0;
    while (d.length > 180000 && g++ < 6) { if (q > 0.4) q -= 0.15; else side = Math.round(side * 0.7); d = draw(side, q); }
    const t0 = Date.now();
    const r = await fetch('/eagleforge/api/zai/v1/chat/completions?plan=coding', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ model: 'glm-5.4', thinking: { type: 'disabled' }, messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: d } }, { type: 'text', text: '3 bullets.' }] }] }) });
    const text = await r.text();
    return { ms: Date.now() - t0, status: r.status, len: text.length, served: (() => { try { return JSON.parse(text).model; } catch { return null; } })() };
  }, { b64: pngB64, key: KEY }).catch((e) => ({ err: String(e).slice(0, 100) }));
  console.log('run', i + 1, JSON.stringify(t));
  await page.close();
}
await b.close();
