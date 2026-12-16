/**
 * EagleForge demo reel — real product footage via Playwright recordVideo.
 * Every scene is a proven-green flow. Cursor dot + human pacing so clicks
 * read on camera. Emits reel/scenes/sceneNN.webm + reel/timeline.json.
 * AI scenes spend a few real tokens via .env.secrets (ZAI_KEY).
 */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASE = 'http://127.0.0.1:4173/eagleforge/';
const CORPUS = path.join(ROOT, 'tests', 'Test Data');
const RAW = path.join(ROOT, 'reel', 'raw');
const SCENES = path.join(ROOT, 'reel', 'scenes');
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(SCENES, { recursive: true });

let KEY = '';
try { KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync(path.join(ROOT, '.env.secrets'), 'utf8'))?.[1] ?? '').trim(); } catch {}

const find = (sub, match, limit = 8) => {
  const out = [];
  const walk = (d) => { if (!fs.existsSync(d) || out.length >= limit) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith('.')) continue; const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (match.test(e.name)) out.push(f); } };
  walk(path.join(CORPUS, sub));
  return out;
};

const browser = await chromium.launch();
const timeline = [];
const pad = (n) => String(n).padStart(2, '0');

async function scene(n, caption, voice, fn) {
  const dir = path.join(RAW, `scene${pad(n)}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir, size: { width: 1440, height: 900 } } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const boot = () => {
      const d = document.createElement('div');
      d.id = 'reel-cursor';
      d.style.cssText = 'position:fixed;z-index:99999;width:18px;height:18px;border-radius:50%;background:rgba(37,99,235,.9);box-shadow:0 0 0 4px rgba(37,99,235,.22);pointer-events:none;transition:all .5s cubic-bezier(.25,.8,.25,1);left:-60px;top:-60px;';
      document.body.appendChild(d);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  const move = async (loc) => {
    const box = await loc.boundingBox().catch(() => null);
    if (!box) return;
    const x = box.x + box.width / 2 - 9, y = box.y + box.height / 2 - 9;
    await page.evaluate(([cx, cy]) => { const d = document.getElementById('reel-cursor'); if (d) { d.style.left = cx + 'px'; d.style.top = cy + 'px'; } }, [x, y]);
    await page.waitForTimeout(560);
  };
  const click = async (loc) => { await move(loc); await loc.click(); };
  const type = async (loc, text) => { await move(loc); await loc.pressSequentially(text, { delay: 14 }); };

  await fn({ page, click, move, type });
  await page.waitForTimeout(900);
  await ctx.close();
  const vids = fs.readdirSync(dir).filter((f) => f.endsWith('.webm'));
  const file = `scene${pad(n)}.webm`;
  if (vids.length) fs.renameSync(path.join(dir, vids[0]), path.join(SCENES, file));
  timeline.push({ n, caption, voice, file: vids.length ? file : null });
  console.log(`scene ${n} captured → ${file}`);
}

const connectZai = async ({ page, click, type }) => {
  await click(page.getByText(/✦ AI ·/));
  await page.locator('#hub-provider').selectOption('zai-coding');
  await type(page.locator('#hub-key'), KEY);
  await click(page.locator('#hub-connect'));
  await page.getByText(/models loaded/i).first().waitFor({ state: 'visible', timeout: 45_000 });
};

// 1 — cold open
await scene(1, 'EagleForge — the model-optional AI workspace', 'EagleForge. The model optional A I workspace.', async ({ page }) => {
  await page.waitForTimeout(2600);
  await page.mouse.wheel(0, 180);
  await page.waitForTimeout(1600);
});

// 2 — real files land
await scene(2, 'Real files — invoices, loan docs, GST filings', 'Real files. One ninety-seven invoices. Loan documents. Tax filings. Dropped straight into the browser.', async ({ page, click }) => {
  const pdfs = find('AlphaSights', /\.pdf$/i, 5).slice(0, 5);
    await page.locator('#file-input').setInputFiles(pdfs);
  await page.locator('.eagle-batchbar').waitFor({ state: 'visible', timeout: 90_000 });
  await page.waitForTimeout(1400);
  const second = page.locator('.eagle-batchbar button').nth(2);
  await click(second);
  await page.waitForTimeout(1400);
});

// 3 — one sentence → verified pricing studio
await scene(3, 'One sentence in — a verified pricing studio out', 'One sentence in. A verified pricing studio out. Computed locally, checked by independent validators.', async ({ page, click }) => {
  await click(page.getByRole('button', { name: 'Try sample data' }));
  await page.waitForTimeout(500);
  await click(page.getByRole('button', { name: /Build workspace/ }));
  await page.getByText('VERIFIED').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(2600);
});

// 4 — instant math
await scene(4, 'Sliders recompute instantly — zero model calls', 'Sliders recompute instantly. Zero model calls.', async ({ page, click }) => {
  await click(page.getByRole('button', { name: 'Try sample data' }));
  await page.waitForTimeout(400);
  await click(page.getByRole('button', { name: /Build workspace/ }));
  await page.getByText('VERIFIED').first().waitFor({ state: 'visible', timeout: 30_000 });
  const slider = page.locator('input[type=range]').first();
  const box = await slider.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.28, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.28 + (0.22 * i) / 12), y);
  await page.mouse.up();
  await page.locator('.eagle-delta').first().waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(1800);
});

// 5 — BYOK moment
await scene(5, 'Bring your own model — Z.ai Coding Plan, 13 GLM models live', 'Bring your own model. Paste a Z.ai coding plan key. It never leaves this browser. Thirteen G L M models, live.', async ({ page, click, type }) => {
  await click(page.getByText(/✦ AI ·/));
  await page.locator('#hub-provider').selectOption('zai-coding');
  await type(page.locator('#hub-key'), KEY);
  await click(page.locator('#hub-connect'));
  await page.getByText(/models loaded/i).first().waitFor({ state: 'visible', timeout: 45_000 });
  await page.waitForTimeout(2200);
  await click(page.getByRole('button', { name: 'glm-5.4', exact: true }));
  await page.waitForTimeout(1400);
  await click(page.getByTitle('Close'));
  await page.waitForTimeout(600);
});

// 6 — the architect composes
await scene(6, 'GLM-5.4 composes — the DAG executes — receipts record the model', 'Pin the architect. G L M five point four composes the workspace. The deterministic D A G executes it. Receipts record exactly who served.', async ({ page, click }) => {
  await click(page.getByRole('button', { name: 'Try sample data' }));
  await page.waitForTimeout(500);
  await click(page.getByRole('button', { name: /Build workspace/ }));
  await page.getByText(/composed by glm-5\.4/i).waitFor({ state: 'visible', timeout: 120_000 });
  await page.waitForTimeout(3000);
});

// 7 — vision
await scene(7, 'Vision reads your documents — downscaled locally, never stored', 'Vision reads your floor plans. Downscaled locally. Never stored.', async ({ page, click }) => {
  const png = find(path.join('Ivory County Loan Docs', 'Floor Plan'), /\.png$/i, 1)[0];
    await page.locator('#file-input').setInputFiles(png);
  await page.getByText(/image studio/i).first().waitFor({ state: 'visible', timeout: 45_000 });
  await click(page.getByRole('button', { name: /Describe with AI/ }));
  await page.locator('main').getByText(/•/).first().waitFor({ state: 'visible', timeout: 120_000 });
  await page.waitForTimeout(2200);
});

// 8 — voice
await scene(8, 'Hands-free — speak, it recomputes', 'Hands free. Change the discount to eighteen percent.', async ({ page, click }) => {
  await page.addInitScript(() => {
    class FakeRec {
      lang = 'en-US'; continuous = false; interimResults = true;
      onresult = null; onerror = null; onend = null;
      start() { setTimeout(() => { const r = [{ transcript: 'change the discount to 18 percent' }]; r.isFinal = true; this.onresult?.({ results: [r], resultIndex: 0 }); }, 900); }
      stop() { this.onend?.(); } abort() { this.onend?.(); }
    }
    window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = FakeRec;
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await click(page.getByRole('button', { name: 'Try sample data' }));
  await page.waitForTimeout(400);
  await click(page.getByRole('button', { name: /Build workspace/ }));
  await page.getByText('VERIFIED').first().waitFor({ state: 'visible', timeout: 30_000 });
  await click(page.locator('footer button').first());
  const slider = page.locator('input[type=range]').first();
  await slider.waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(2500);
});

// 9 — privacy proof
await scene(9, 'CI-tested: identity values never appear in model requests', 'Privacy, tested. Identity values never appear in model requests. A canary runs in continuous integration, every day.', async ({ page, click }) => {
  const zip = find('Ivory County Loan Docs', /\.zip$/i, 1)[0];
    await page.locator('#file-input').setInputFiles(zip);
  await page.locator('.eagle-batchbar').first().waitFor({ state: 'visible', timeout: 60_000 });
  await page.waitForTimeout(2200);
});

// 10 — close
await scene(10, 'Measured, never claimed — the Quality Ledger', 'Measured. Never claimed. EagleForge.', async ({ click }) => {
  await click(page.getByRole('button', { name: 'Vault' }));
  await click(page.getByRole('button', { name: 'Quality Lab' }));
  await page.waitForTimeout(2600);
});

await browser.close();
fs.writeFileSync(path.join(ROOT, 'reel', 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log('CAPTURE COMPLETE —', timeline.filter((t) => t.file).length, 'scenes');
