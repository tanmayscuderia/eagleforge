/**
 * Browser E2E — the audit's P0 list: build from fixture → slider recompute →
 * badge states → session restore across reload — plus the file-ingestion
 * pipeline (CSV/XLSX → Analytics Studio, PDF → Document Studio, honest skip).
 * Runs against the live deploy (override with E2E_BASE_URL).
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const fixture = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

test('home loads with the studio shell', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText(/get a working app/i)).toBeVisible();
  await expect(page.getByText('Build workspace')).toBeVisible();
});

test('sample data → build → verified pricing studio', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  // deterministic pricing studio renders with real computed metrics
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Discounted revenue')).toBeVisible();
  // the badge reflects the committed snapshot (VERIFIED at 12%/25% defaults)
  await expect(page.getByText('VERIFIED', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
});

test('slider change recomputes and flips the constraint badge', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  // push discount past the compliant max (13.13%) → constraint must fail honestly
  const slider = page.locator('input[type=range]').first();
  await slider.fill('20');
  await expect(page.getByText('CONSTRAINT FAILED').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('⚠ FAIL').first()).toBeVisible();
  // dynamic feedback: metric delta chip vs the previous committed snapshot
  await expect(page.locator('.eagle-delta').first()).toBeVisible({ timeout: 15_000 });
});

test('session restores after reload without rebuilding', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.reload();
  // Recent sessions shelf shows the saved studio; restore brings back committed outputs
  await page.getByRole('button', { name: /Enterprise Pricing Studio/ }).first().click();
  await expect(page.getByText('Discounted revenue')).toBeVisible({ timeout: 15_000 });
});

test('CSV upload → analytics studio grouped by role family', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.csv'));
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  // deterministic fallback picked meaningful columns: Role family × avg base pay
  await expect(page.getByText('Grouped by', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible();
  await expect(page.getByText('Breakdown', { exact: true })).toBeVisible();
});

test('XLSX upload → same analytics pipeline as CSV', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.xlsx'));
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible();
});

test('PDF upload → document studio extracts text locally', async ({ page }) => {
  await page.goto('./');
  // generate a real PDF at test time — nothing binary committed, nothing personal
  const pdfPath = fixture('../e2e/.tmp/generated.pdf');
  const p2 = await page.context().newPage();
  await p2.setContent(
    '<h1>EagleForge PDF extraction test</h1>' +
    '<p>Interaction regarding Sandbox Providers, dated 14 August. ' +
    'Deterministic extraction — these bytes never leave the device.</p>',
  );
  await p2.pdf({ path: pdfPath, format: 'A4' });
  await p2.close();
  await page.locator('#file-input').setInputFiles(pdfPath);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Extracted text (per page)')).toBeVisible({ timeout: 20_000 }); // the title renders before the extraction commits
  await expect(page.getByText('Sandbox Providers').first()).toBeVisible({ timeout: 20_000 }); // real PDF parsing — document-studio E2E needs ~20 s (AGENTS.md)
});

test('plain TXT upload → document studio (text is a format now)', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Meeting notes from the sandbox provider call.\n\nSecond paragraph with details.'),
  }]);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  // the title renders before the extraction commits — under a parallel run the pages table can land a beat later
  await expect(page.getByText('Meeting notes from the sandbox provider call.').first()).toBeVisible({ timeout: 20_000 });
});

test('ZIP bundle → inner files routed per format', async ({ page }) => {
  await page.goto('./');
  const { zipSync, strToU8 } = await import('fflate');
  const fs = await import('node:fs');
  const csv = fs.readFileSync(fileURLToPath(new URL('../fixtures/citadel_roles_sample.csv', import.meta.url)));
  const zip = zipSync({
    'notes.md': strToU8('# Bundle notes\n\nHello from markdown.'),
    'data.json': strToU8(JSON.stringify([{ city: 'NYC', pay: 175000 }, { city: 'Miami', pay: 125000 }])),
    'roles.csv': new Uint8Array(csv),
  });
  await page.locator('#file-input').setInputFiles([{ name: 'bundle.zip', mimeType: 'application/zip', buffer: Buffer.from(zip) }]);
  // inner files all route: md → Document Studio, json → table import, csv last → Analytics Studio
  // (.first() may match the JSON studio's title — the CSV build lands last and auto-switches the view)
  await expect(page.getByText('Analytics Studio').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible({ timeout: 45_000 });
  // every inner format produced a persisted workspace — verify on the session shelf
  await page.reload();
  await expect(page.getByText('Recent sessions')).toBeVisible();
  await expect(page.getByText('Document Studio').first()).toBeVisible();
  await expect(page.getByText('Analytics Studio').first()).toBeVisible();
});

test('JSON upload → analytics studio', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'deals.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ city: 'NYC', pay: 175000 }, { city: 'Miami', pay: 125000 }])),
  }]);
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Grouped by', { exact: true }).first()).toBeVisible();
});

test('PPTX upload → document studio extracts slides', async ({ page }) => {
  await page.goto('./');
  const { zipSync, strToU8 } = await import('fflate');
  const pptx = zipSync({
    '[Content_Types].xml': strToU8('<Types/>'),
    'ppt/presentation.xml': strToU8('<p/>'),
    'ppt/slides/slide1.xml': strToU8('<p:sld><a:p><a:t>EagleForge slide text</a:t></a:p></p:sld>'),
  });
  await page.locator('#file-input').setInputFiles([{ name: 'deck.pptx', mimeType: '', buffer: Buffer.from(pptx) }]);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('EagleForge slide text')).toBeVisible({ timeout: 20_000 }); // the title renders before the extraction commits
});

test('EXE upload → honest refusal, no crash', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'tool.exe',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('MZ' + 'x'.repeat(64)),
  }]);
  await expect(page.getByText('no supported files found').first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/get a working app/i)).toBeVisible();
});

test('Parquet upload → analytics studio', async ({ page }) => {
  await page.goto('./');
  const fs = await import('node:fs');
  const pq = fs.readFileSync(fileURLToPath(new URL('../fixtures/parquet_plain.parquet', import.meta.url)));
  await page.locator('#file-input').setInputFiles([{ name: 'data.parquet', mimeType: '', buffer: Buffer.from(pq) }]);
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Rows ingested')).toBeVisible();
});

test('Scanned PDF (image-only) → local OCR extraction', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  // canvas-rendered text embedded as an image → page.pdf yields a PDF with NO text layer
  const pdfPath = fileURLToPath(new URL('.tmp/scanned.pdf', import.meta.url));
  const p2 = await page.context().newPage();
  await p2.setContent(`<html><body style="margin:0"><img id="i"></body><script>
    const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#000000';
    g.font = '700 72px Helvetica';
    g.fillText('EAGLEFORGE OCR TEST', 100, 300);
    g.font = '700 56px Helvetica';
    g.fillText('Sandbox providers memo', 100, 440);
    document.getElementById('i').src = c.toDataURL('image/png');
  </script></html>`);
  await p2.waitForTimeout(600);
  await p2.pdf({ path: pdfPath, format: 'A4' });
  await p2.close();
  await page.locator('#file-input').setInputFiles(pdfPath);
  await expect(page.getByText('Document Studio')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/\[ocr\]/).first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/EAGLEFORGE/i).first()).toBeVisible({ timeout: 30_000 });
});

test('bento canvas: trust rings, dark hero, collapse override', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  // bento hierarchy: a dark hero card and the four trust rings
  await expect(page.locator('.eagle-hero').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Execution', { exact: true })).toBeVisible();
  await expect(page.getByText('Cache', { exact: true })).toBeVisible();
  // manual override: collapsing a card hides its body, keeps its header — the trust card's OWN chevron
  // (the first chevron in DOM order depends on the layout mode: the bottom region renders last in workstation)
  const trustCard = page.locator('.eagle-panel.eagle-tint', { hasText: 'Execution' }).first();
  await trustCard.locator('.eagle-collapse').click();
  await expect(page.getByText('Execution', { exact: true })).toBeHidden({ timeout: 5_000 });
  // the header (and its chevron, now "Expand card") survives the collapse — that is the control to click
  await page.locator('button.eagle-collapse[title="Expand card"]').click();
  await expect(page.getByText('Execution', { exact: true })).toBeVisible({ timeout: 5_000 });
});

test('PRICING-E2E-004: Lens repair → compliant discount → export gating → model-free restore', async ({ page }) => {
  const modelCalls: string[] = [];
  await page.route('**/eagleforge/api/fw/**', (route) => { modelCalls.push(route.request().url()); return route.abort(); });
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.locator('input[type=range]').first().fill('18');
  await expect(page.getByText('⚠ FAIL').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Export' })).toBeDisabled();
  // deterministic repair from Lens — the maximum compliant discount
  await page.getByRole('button', { name: 'Lens' }).click();
  await expect(page.getByRole('button', { name: /Apply 13\.13% discount/ })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /Apply 13\.13% discount/ }).click();
  await page.getByRole('button', { name: 'Canvas' }).click();
  await expect(page.getByText('VERIFIED').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Export' })).toBeEnabled();
  // restore must bring back the same verified state with ZERO model calls
  modelCalls.length = 0; // count only post-reload calls (the initial build may attempt composition)
  await page.reload();
  await page.getByRole('button', { name: /Enterprise Pricing Studio/ }).first().click();
  await expect(page.getByText('VERIFIED').first()).toBeVisible({ timeout: 15_000 });
  expect(modelCalls).toHaveLength(0);
});

test('ISOLATION-E2E-001: sequential datasets never cross-contaminate the shared query alias', async ({ page }) => {
  await page.goto('./');
  await page.locator('#file-input').setInputFiles([{
    name: 'deals.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ city: 'NYC', pay: 175000 }, { city: 'Miami', pay: 125000 }])),
  }]);
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('NYC').first()).toBeVisible();
  // the upload input lives on Home — navigate back before the second drop
  await page.getByRole('button', { name: 'Home' }).click();
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.csv'));
  await expect(page.getByText('Average Minimum base pay by Role family')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('NYC')).toHaveCount(0);
  await expect(page.getByText('Software engineering').first()).toBeVisible();
});

test('STRESS-E2E-001: rapid slider interaction — export matches the displayed snapshot', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  const slider = page.locator('input[type=range]').first();
  for (let i = 0; i < 25; i++) await slider.fill(String((i * 7) % 31));
  await slider.fill('12');
  await expect(page.getByText('VERIFIED').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('₹2,41,62,160')).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  const scenario = JSON.parse(fs.readFileSync(path, 'utf8'));
  expect(scenario.verified).toBe(true);
  expect(scenario.inputs.discount).toBe(12);
});

test('AUDIO-E2E-001: synthetic WAV → audio studio with correct duration', async ({ page }) => {
  await page.goto('./');
  const wav = fs.readFileSync(fileURLToPath(new URL('../fixtures/generated/tone-5s.wav', import.meta.url)));
  await page.locator('#file-input').setInputFiles([{ name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) }]);
  await expect(page.getByText('Audio Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Duration (s)')).toBeVisible();
  await expect(page.locator('.eagle-num', { hasText: /^5$/ }).first()).toBeVisible({ timeout: 10_000 });
});

test('VIDEO-E2E-001: synthetic WebM → video inspector duration + thumbnails', async ({ page }) => {
  await page.goto('./');
  const webmPath = fileURLToPath(new URL('../fixtures/generated/clip-10s.webm', import.meta.url));
  if (!fs.existsSync(webmPath)) test.skip(true, 'ffmpeg unavailable at fixture-generation time');
  await page.locator('#file-input').setInputFiles([{ name: 'clip-10s.webm', mimeType: 'video/webm', buffer: fs.readFileSync(webmPath) }]);
  await expect(page.getByText('Video Inspector')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('img').first()).toBeVisible({ timeout: 20_000 });
  expect(await page.locator('img').count()).toBeGreaterThanOrEqual(4);
});

test('MULTI-DROP-E2E-001: 7 mixed files in one drop → batch bar + switching', async ({ page }) => {
  await page.goto('./');
  const fs = await import('node:fs');
  const G = (n: string) => fileURLToPath(new URL(`../fixtures/generated/${n}`, import.meta.url));
  const csv = fs.readFileSync(fileURLToPath(new URL('../fixtures/citadel_roles_sample.csv', import.meta.url)));
  await page.locator('#file-input').setInputFiles([
    { name: 'products-sheet.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(G('products-sheet.pdf')) },
    { name: 'policy.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(G('policy.pdf')) },
    { name: 'citadel.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) },
    { name: 'products.json', mimeType: 'application/json', buffer: fs.readFileSync(G('products.json')) },
    { name: 'products.pptx', mimeType: '', buffer: fs.readFileSync(G('products.pptx')) },
    { name: 'tone-5s.wav', mimeType: 'audio/wav', buffer: fs.readFileSync(G('tone-5s.wav')) },
    { name: 'products.docx', mimeType: '', buffer: fs.readFileSync(G('products.docx')) },
  ]);
  await expect(page.locator('.eagle-batchbar')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.eagle-batchbar button')).toHaveCount(7);
  // switch into one of the document studios by filename
  await page.locator('.eagle-batchbar button', { hasText: 'policy.pdf' }).click();
  await expect(page.getByRole('heading', { name: 'Document Studio' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('policy.pdf — extracted locally').first()).toBeVisible();
});

test('PASTE-E2E-001: pasted file (Ctrl+V) routes like a drop', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File([JSON.stringify([{ city: 'Rome', pay: 90000 }])], 'pasted.json', { type: 'application/json' }));
    const target = (document.querySelector('main') ?? document.body) as HTMLElement;
    target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
});

test('OBJECTIVE-E2E-001: objective shapes the deterministic analytics (pie + avg)', async ({ page }) => {
  await page.goto('./');
  await page.locator('textarea').first().fill('Show me the average pay by Role family as a pie');
  await page.locator('#file-input').setInputFiles(fixture('citadel_roles_sample.csv'));
  await expect(page.getByText('Analytics Studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Asked: Show me the average pay by Role family as a pie')).toBeVisible();
  await expect(page.locator('svg[class*="rotate-90"]').first()).toBeVisible();
});

test('BYOK-E2E-001: hub slot live via /fw/v1/models catalog, key encrypted at rest, removal clears vault', async ({ page }) => {
  await page.route('**/eagleforge/api/fw/v1/models', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [{ id: 'accounts/fireworks/models/kimi-k2-instruct' }, { id: 'accounts/fireworks/models/glm-4p6' }] }) }));
  await page.goto('./');
  await page.getByRole('button', { name: /✦ AI ·/ }).click();
  await page.locator('#hub-provider').selectOption('fireworks');
  await page.locator('#hub-key').fill('fw_e2e_test_key_0123456789abcdef');
  await page.locator('#hub-remember').check();
  await page.locator('#hub-connect').click();
  await expect(page.locator('#model-hub')).toContainText('models loaded: 2');
  await expect(page.getByText(/✦ AI · auto · fireworks/)).toBeVisible({ timeout: 15_000 });
  // 'remember' stores ONLY AES-GCM ciphertext in localStorage (never plaintext)
  const enc = await page.evaluate(() => localStorage.getItem('eagleforge.keys.enc') ?? '');
  expect(enc).not.toContain('fw_e2e_test_key');
  expect(enc.length).toBeGreaterThan(50);
  expect(await page.evaluate(() => sessionStorage.getItem('eagleforge.keys.session'))).not.toBeNull(); // session copy is the documented design
  // pin a model from the catalog → chip reflects pinned routing
  await page.locator('.hub-model', { hasText: 'kimi-k2-instruct' }).click();
  await expect(page.getByText(/✦ AI · kimi-k2-instruct/)).toBeVisible();
  // remove the slot → vault + session cleared, back to server fallback
  await page.getByTitle('Remove Fireworks key').click();
  await expect(page.getByText(/deterministic\/server mode/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('eagleforge.keys.enc'))).toBeNull();
  const session = JSON.parse((await page.evaluate(() => sessionStorage.getItem('eagleforge.keys.session'))) ?? '{}');
  expect(session.fireworks ?? null).toBeNull();
});

test('BYOK-HUB-E2E-001: z.ai Coding Plan slot — plan badge, glm catalog, pin model, routing chip', async ({ page }) => {
  await page.route('**/eagleforge/api/zai/v1/models**', (route) => {
    const plan = route.request().url().includes('plan=api') ? 'api' : 'coding';
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [{ id: plan === 'coding' ? 'glm-4.6' : 'glm-4.5-air' }] }) });
  });
  await page.goto('./');
  await page.getByRole('button', { name: /✦ AI ·/ }).click();
  await page.locator('#hub-provider').selectOption('zai-coding');
  await expect(page.locator('#hub-connect')).toContainText('Coding Plan');
  await page.locator('#hub-key').fill('abcd1234efgh5678.secret.part-09');
  await page.locator('#hub-connect').click();
  await expect(page.locator('#model-hub')).toContainText('models loaded: 1');
  await page.locator('.hub-model', { hasText: 'glm-4.6' }).click();
  await expect(page.getByText(/✦ AI · glm-4\.6/)).toBeVisible();
  await expect(page.locator('header')).toContainText('✦ AI · glm-4.6 · zai-coding');
});


/**
 * BYOK-E2E-002 / 003 — WHOSE key serves. A key added in the browser is used for
 * that user's own calls (it travels as the bearer on EVERY model request; the
 * proxy prefers it — apps/api resolveUpstreamKey); the deployment's env key only
 * serves when nobody brought one. The header names the source either way.
 */
test('BYOK-E2E-002: the browser-stored key travels on every model request (BYOK bearer on the wire) and the header names it "your key"', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('**/eagleforge/api/fw/v1/models', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [{ id: 'accounts/fireworks/models/glm-5p3-flash' }] }) }));
  const bearers: Array<string | undefined> = [];
  const streamed: boolean[] = [];
  await page.route('**/chat/completions*', async (route) => {
    const body = route.request().postData() ?? '';
    bearers.push(route.request().headers()['authorization']);
    streamed.push((JSON.parse(body) as { stream?: boolean }).stream === true);
    const content = body.includes('EagleForge copilot') ? 'Served with your key — 7c1e.' : 'ok';
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-5p3-flash', choices: [{ message: { content } }] }) });
  });
  await page.goto('./');
  await page.getByRole('button', { name: /✦ AI ·/ }).click();
  await page.locator('#hub-provider').selectOption('fireworks');
  await page.locator('#hub-key').fill('fw_e2e_byok_wire_key_0123456789abcdef');
  await page.locator('#hub-connect').click();
  await expect(page.getByText(/✦ AI · auto · fireworks/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('ai-key-source')).toContainText('your key');
  await expect(page.getByRole('button', { name: /✦ AI ·/ })).toHaveAttribute('data-key-source', 'byok');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.getByPlaceholder(/Tell the agent/).fill('hello from my own key');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('copilot-thread').getByText('Served with your key — 7c1e.')).toBeVisible({ timeout: 25_000 });
  expect(bearers.length).toBeGreaterThan(0);
  for (const b of bearers) expect(b).toBe('Bearer fw_e2e_byok_wire_key_0123456789abcdef'); // every model request — never the env key
  expect(streamed.some(Boolean)).toBe(true); // the copilot turn streams (AGENT-E2E-010)
});

test('BYOK-E2E-003: with no browser key the header names the deployment key "server key" honestly and no bearer is sent — the proxy resolves its own', async ({ page }) => {
  test.setTimeout(120_000);
  // GET /fw/v1/models without a bearer answers for the DEPLOYMENT (the lazy server-key probe)
  await page.route('**/eagleforge/api/fw/v1/models', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [{ id: 'accounts/fireworks/models/glm-5p3-flash' }] }) }));
  const bearers: Array<string | undefined> = [];
  await page.route('**/chat/completions*', async (route) => {
    bearers.push(route.request().headers()['authorization']);
    const content = (route.request().postData() ?? '').includes('EagleForge copilot') ? 'Served by the deployment key — 91bd.' : 'ok';
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: 'glm-5p3-flash', choices: [{ message: { content } }] }) });
  });
  await page.goto('./');
  // at rest the lazy boot probe has answered for the deployment — the pill names whose key this is
  await expect(page.getByText(/✦ AI · auto · fireworks/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('ai-key-source')).toContainText('server key');
  await expect(page.getByRole('button', { name: /✦ AI ·/ })).toHaveAttribute('data-key-source', 'server');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await page.getByPlaceholder(/Tell the agent/).fill('which key is serving me');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('copilot-thread').getByText('Served by the deployment key — 91bd.')).toBeVisible({ timeout: 25_000 });
  expect(bearers.length).toBeGreaterThan(0);
  for (const b of bearers) expect(b).toBeUndefined(); // nothing claimed to be the user's key
});

/**
 * BYOK-E2E-004 — a PUBLIC deployment is BYOK-only: the proxy never hands its
 * env key to a visitor (503 without a bearer — apps/api resolveUpstreamKey,
 * SERVER_KEY_FALLBACK unset). The header says so honestly, nothing is
 * fabricated on the wire, and the deterministic product still works keyless.
 */
test('BYOK-E2E-004: public deployment is BYOK-only — the header says "off — add a key", no key is implied or fabricated, and the deterministic studio still verifies keyless', async ({ page }) => {
  test.setTimeout(120_000);
  const noKey = { error: { message: 'No Fireworks key on this request — this deployment is BYOK-only: add your own key in the Model Access panel.' } };
  await page.route('**/eagleforge/api/fw/v1/models', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify(noKey) }));
  const bearers: Array<string | undefined> = [];
  await page.route('**/chat/completions*', async (route) => {
    bearers.push(route.request().headers()['authorization']);
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify(noKey) });
  });
  await page.goto('./');
  const pill = page.getByRole('button', { name: /✦ AI ·/ });
  await expect(page.getByText(/✦ AI · off — add a key/)).toBeVisible({ timeout: 20_000 });
  await expect(pill).toHaveAttribute('data-key-source', 'none');
  await expect(page.getByTestId('ai-key-source')).toHaveCount(0); // neither "your key" nor "server key" is implied
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('button', { name: 'Build workspace' }).click();
  await expect(page.getByText('Enterprise Pricing Studio')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('VERIFIED').first()).toBeVisible({ timeout: 30_000 }); // model-optional: keyless still verifies
  // once the app has probed (503) it names the honest keyless state — and never implies a server key,
  // even though this deployment HAS one configured: the proxy refused to serve it to a visitor
  await expect(page.getByText(/✦ AI · (off — add a key|deterministic fallback)/)).toBeVisible();
  await expect(pill).toHaveAttribute('data-key-source', 'none');
  await expect(page.getByTestId('ai-key-source')).toHaveCount(0);
  for (const b of bearers) expect(b).toBeUndefined(); // the app never invents a key to unlock the server one
});
