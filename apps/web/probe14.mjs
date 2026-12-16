import { chromium } from '@playwright/test';
import fs from 'node:fs';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || /tesseract|ocr|worker/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 140)); });
page.on('requestfailed', (r) => { if (/tesseract|vendor/i.test(r.url())) errors.push('REQFAIL: ' + r.url().slice(-60) + ' ' + (r.failure()?.errorText ?? '')); });
const reqs = [];
page.on('request', (r) => { if (/tesseract|vendor/i.test(r.url())) reqs.push(r.url().slice(-70)); });
await page.goto('http://127.0.0.1:4173/eagleforge/');
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/e2e/.tmp/scanned.pdf').catch(async () => {
  // generate the scanned pdf like the test does
  const pdfPath = '/tmp/scanned-gen.pdf';
  await page.evaluate(() => {});
  fs.writeFileSync(pdfPath, Buffer.alloc(0));
});
await b.close();
