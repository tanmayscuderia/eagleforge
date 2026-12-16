import { chromium } from '@playwright/test';
import fs from 'node:fs';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:4173/eagleforge/');
const result = await page.evaluate(async (key) => {
  const png = fsWait;
  async function fsWait() { return null; }
  return null;
}, KEY).catch((e) => 'eval-err: ' + String(e).slice(0, 80));
// do it properly: read file in node, pass bytes to browser, downscale there via canvas
const pngBytes = fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png').toString('base64');
const res = await page.evaluate(async ({ b64, key }) => {
  const blob = await (await fetch('data:image/png;base64,' + b64)).blob();
  const file = new File([blob], 'plan.png', { type: 'image/png' });
  const bmp = await createImageBitmap(file);
  const draw = (side, q) => { const s = Math.min(1, side / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
  const BUDGET = 180000; let side = 1024, q = 0.75, dataUrl = draw(side, q), g = 0;
  const t0 = performance.now();
  while (dataUrl.length > BUDGET && g++ < 6) { if (q > 0.4) q -= 0.15; else side = Math.round(side * 0.7); dataUrl = draw(side, q); }
  const drawMs = Math.round(performance.now() - t0);
  const t1 = performance.now();
  const r = await fetch('/eagleforge/api/zai/v1/chat/completions?plan=coding', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ model: 'glm-5.4', thinking: { type: 'disabled' }, messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: dataUrl } }, { type: 'text', text: 'Describe in 3 bullets.' }] }] }) });
  const text = await r.text();
  let bullets = 0, served = null;
  try { const j = JSON.parse(text); served = j.model; const inner = JSON.parse(j.choices?.[0]?.message?.content ?? '{}'); bullets = (inner.bullets ?? []).length || (j.choices?.[0]?.message?.content ?? '').split('- ').length - 1; } catch (e) {}
  return { drawMs, fetchMs: Math.round(performance.now() - t1), status: r.status, dataUrlLen: dataUrl.length, served, bullets, head: text.slice(0, 120) };
}, { b64: pngBytes, key: KEY });
console.log(JSON.stringify(res, null, 1));
await b.close();
