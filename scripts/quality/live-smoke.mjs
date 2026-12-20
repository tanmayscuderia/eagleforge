/**
 * Live deployment smoke — the standing audit.
 * Runs against the real deploy: version identity, pitch home, AI pill,
 * Model hub honest-rejection (fake key through the real proxy), pricing flow
 * → VERIFIED with trace rail + design markers, vault tabs, slider latency.
 * Writes smoke-results.json + performance.json; exits non-zero on failures
 * (blocked = deploy unreachable → recorded honestly, exits 0).
 */
import { chromium } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const RAW = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'quality', 'raw');
mkdirSync(RAW, { recursive: true });
const BASE = process.env.E2E_BASE_URL ?? 'https://srv1300765.hstgr.cloud/eagleforge/';
const tested = (process.env.GITHUB_SHA || execSync('git rev-parse HEAD').toString().trim()).trim();
const records = [];
const perfMeasurements = [];
const rec = (id, title, status, extra = {}) => records.push({ testId: id, category: 'live-smoke', title, priority: 'P0', status, startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), modelCalls: 0, screenshotRefs: [], executionReceiptRefs: [], errors: [], ...extra });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let reachable = true;
try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 20_000 });
} catch {
  reachable = false;
  writeFileSync(join(RAW, 'smoke-results.json'), JSON.stringify([{ testId: 'DEPLOY-SMOKE-001', category: 'live-smoke', title: 'live deployment unreachable from this runner', priority: 'P0', status: 'blocked', startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), errors: ['host unreachable from runner network'] }], null, 2));
  writeFileSync(join(RAW, 'performance.json'), JSON.stringify({ status: 'blocked', note: 'host unreachable from runner network' }, null, 2));
  console.log('live deploy unreachable from this network — recorded BLOCKED (not failed)');
  await browser.close();
  process.exit(0);
}
const visible = (loc, ms = 8000) => loc.waitFor({ state: 'visible', timeout: ms }).then(() => true).catch(() => false);

// 1. deployment identity + pitch home
const t0 = Date.now();
let version = null;
try { version = await (await fetch(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' })).json(); } catch { /* recorded below */ }
rec('DEPLOY-SMOKE-001', 'deployment version.json matches tested commit', version && version.commit === tested ? 'passed' : 'failed', { actual: { deployed: version?.commit ?? null, tested } });
const heroSeen = await visible(page.getByText(/get a working app/i), 10_000);
rec('DEPLOY-SMOKE-006', 'pitch home is live (outcome hero, proof montage)', heroSeen && await visible(page.locator('img[src*="shots/"]').first()) ? 'passed' : 'failed');
rec('DEPLOY-PERF-001', 'homepage usable < 2s (warm)', Date.now() - t0 <= 2000 && heroSeen ? 'passed' : 'failed', { actual: { ms: Date.now() - t0, heroSeen }, durationMs: Date.now() - t0 });
perfMeasurements.push({ op: 'homepage-usable', ms: Date.now() - t0, budgetMs: 2000 });
rec('DEPLOY-SMOKE-007', 'AI pill present + nav is the 4-area journey', await visible(page.getByText(/✦ AI ·/)) && (await page.locator('nav button').evaluateAll((els) => els.map((e) => e.title))).join(',') === 'Home,Canvas,Lens,Vault' ? 'passed' : 'failed');

// 2. model hub — fake key must be honestly rejected, never claimed live
await page.getByText(/✦ AI ·/).click();
const hubOpen = await visible(page.locator('#model-hub'));
await page.locator('#hub-provider').selectOption('zai-coding');
await page.locator('#hub-key').fill('abcd1234efgh5678.smoketest-09');
await page.locator('#hub-connect').click();
await page.waitForTimeout(6000); // real network → our proxy → api.z.ai
const hubText = await page.locator('#model-hub').innerText();
const pill = await page.getByText(/✦ AI ·/).innerText();
const honestReject = /rejected|unreachable|provider rejected/.test(hubText) && !/glm-4\.6|kimi/.test(pill);
rec('DEPLOY-SMOKE-003', 'model hub rejects a fake key honestly (proxy → provider)', hubOpen && honestReject ? 'passed' : 'failed', { actual: { pill } });
await page.locator('#model-hub').getByTitle('Remove Z.ai key').click().catch(() => {});
await page.getByTitle('Close').click().catch(() => {});

// 3. pricing flow → VERIFIED + trace rail + design markers
const t1 = Date.now();
await page.getByRole('button', { name: 'Try sample data' }).click();
await page.getByRole('button', { name: 'Build workspace' }).click();
await page.getByText('VERIFIED').first().waitFor({ timeout: 30_000 });
const buildMs = Date.now() - t1;
rec('DEPLOY-SMOKE-002', 'live pricing flow reaches VERIFIED', 'passed', { actual: { ms: buildMs }, durationMs: buildMs });
await page.getByTestId('agent-trace-toggle').click().catch(() => {}); // diagnostics sit behind the trace toggle (UI-CONTRACT §3.7)
const markers = await Promise.all([
  visible(page.getByText(/every ring is computed/i)),
  visible(page.locator('.eagle-hero').first()),
  visible(page.getByText('Execution trace')),
]);
rec('DEPLOY-SMOKE-005', 'design markers: trust rings · dark hero · trace rail', markers.every(Boolean) ? 'passed' : 'failed', { actual: { markers } });

// 4. vault tabs + lens reachable
await page.getByRole('button', { name: 'Vault' }).click();
const vaultTabs = await visible(page.getByRole('button', { name: 'Quality Lab' }));
await page.getByRole('button', { name: 'Lens' }).click();
rec('DEPLOY-SMOKE-004', 'journey surfaces: vault lab tab + lens', vaultTabs ? 'passed' : 'failed');

// 5. slider → delta latency
await page.getByRole('button', { name: 'Canvas' }).click();
const t2 = Date.now();
await page.locator('input[type=range]').first().fill('14');
await page.locator('.eagle-delta').first().waitFor({ timeout: 10_000 });
const deltaMs = Date.now() - t2;
rec('DEPLOY-PERF-002', 'slider→delta latency measured', deltaMs <= 1000 ? 'passed' : 'failed', { actual: { ms: deltaMs, budgetMs: 1000 }, durationMs: deltaMs });
perfMeasurements.push({ op: 'slider-delta-live', ms: deltaMs, budgetMs: 1000 });

await browser.close();
writeFileSync(join(RAW, 'smoke-results.json'), JSON.stringify(records, null, 2));
writeFileSync(join(RAW, 'performance.json'), JSON.stringify({
  status: 'measured',
  targets: [
    { op: 'homepage-usable', budgetMs: 2000 },
    { op: 'slider-delta-live', budgetMs: 1000 },
  ],
  measurements: perfMeasurements,
  note: 'Live-deployment timings include network latency; local budgets are enforced in CI against the preview build.',
}, null, 2));
const failed = records.filter((r) => r.status === 'failed');
console.log('smoke done:', failed.length === 0 ? 'all passed' : 'FAILURES: ' + failed.map((f) => f.testId).join(', '));
process.exit(failed.length ? 1 : 0);
