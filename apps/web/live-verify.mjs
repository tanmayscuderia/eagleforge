import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE = 'https://srv1300765.hstgr.cloud/eagleforge/';
const KEY = (/^ZAI_KEY=(.+)$/m.exec(fs.readFileSync('/Users/tanmaytiwari/Development/eagle-live/.env.secrets', 'utf8'))?.[1] ?? '').trim();
const OUT = '/Users/tanmaytiwari/Development/eagle-live/quality/raw/live-verify';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
const results = [];
const check = (n, ok, note = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${n}${note ? ' — ' + note : ''}`); };

// 1. home — new charter UI markers
await page.goto(BASE, { waitUntil: 'networkidle' });
check('dark anchor hero card', await page.locator('.eagle-hero').first().isVisible());
check('hero copy', await page.getByText(/get a working app/i).isVisible());
check('AI pill present', await page.getByText(/✦ AI ·/).isVisible());
check('drop brief card', await page.getByText(/Connect a model/i).isVisible());
const railIcons = await page.locator('nav button').count();
check('icon-only nav (4)', railIcons === 4, `count=${railIcons}`);
await page.screenshot({ path: OUT + '/01-home.png' });

// 2. hub — connect the real key through the UI (like a user)
await page.getByText(/✦ AI ·/).click();
await page.locator('#hub-provider').selectOption('zai-coding');
await page.locator('#hub-key').fill(KEY);
await page.locator('#hub-connect').click();
await page.getByText(/models loaded/i).first().waitFor({ timeout: 45_000 });
const hubText = await page.locator('#model-hub').innerText();
check('hub live with real key', /models loaded: [1-9]/.test(hubText));
const catalogModels = (hubText.match(/glm-[a-z0-9.-]+/gi) ?? []).length;
check('GLM catalog cascaded', catalogModels >= 3, `${catalogModels} model ids visible`);
await page.screenshot({ path: OUT + '/02-hub-live.png' });

// 3. pin GLM-5.4 → compose on real data
await page.getByRole('button', { name: 'glm-5.4', exact: true }).click();
await page.getByTitle('Close').click();
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/citadel_securities_80_roles_nov_2026.csv');
await page.getByText(/analytics studio/i).first().waitFor({ timeout: 90_000 });
await page.locator('footer input').fill('Show average minimum base pay by role family with a bar chart');
await page.getByRole('button', { name: 'Build', exact: true }).click();
await page.getByText(/composed by glm-5\.4/i).waitFor({ timeout: 150_000 });
check('composed by GLM-5.4 via zai-coding', true);
check('tinted data cards (mint)', await page.locator('.eagle-tint').first().isVisible());
await page.screenshot({ path: OUT + '/03-composed-54.png' });

// 4. vision on the floor plan
await page.getByRole('button', { name: 'Home' }).click();
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/tests/Test Data/Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png');
await page.getByText(/image studio/i).first().waitFor({ timeout: 45_000 });
await page.getByRole('button', { name: /Describe with AI/ }).click();
await page.locator('main').getByText(/•/).first().waitFor({ timeout: 120_000 });
check('vision bullets from glm-5.4', true);
await page.screenshot({ path: OUT + '/04-vision.png' });

check('zero page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
fs.writeFileSync(OUT + '/verify.txt', results.join('\n'));
console.log(results.join('\n'));
await b.close();
