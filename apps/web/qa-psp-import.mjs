import { chromium } from '@playwright/test';
const b = await chromium.launch();
const page = await b.newPage();
await page.goto('http://127.0.0.1:4173/eagleforge/');
await page.waitForTimeout(1000);
const err = await page.evaluate(async () => { try { await import('@finos/perspective-viewer'); return 'IMPORT OK'; } catch (e) { return String(e).slice(0, 300); } });
console.log(err);
await b.close();
