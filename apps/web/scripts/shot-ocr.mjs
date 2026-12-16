import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('https://srv1300765.hstgr.cloud/eagleforge/');
await page.waitForTimeout(1200);
// scanned pdf: canvas-rendered text embedded as an image → page.pdf (no text layer)
const p2ctx = await browser.newContext();
const p2 = await p2ctx.newPage();
await p2.setContent(
  '<html><body style="margin:0"><img id="i"></body><script>' +
  "const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;" +
  "const g = c.getContext('2d');" +
  "g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);" +
  "g.fillStyle = '#000000';" +
  "g.font = '700 72px Helvetica';" +
  "g.fillText('EAGLEFORGE OCR TEST', 100, 300);" +
  "g.font = '700 56px Helvetica';" +
  "g.fillText('Sandbox providers memo', 100, 440);" +
  "document.getElementById('i').src = c.toDataURL('image/png');" +
  '</script></html>',
);
await p2.waitForTimeout(600);
await p2.pdf({ path: '/Users/tanmaytiwari/Development/eagle-live/e2e/.tmp/scanned-visual.pdf', format: 'A4' });
await p2.close();
await page.locator('#file-input').setInputFiles('/Users/tanmaytiwari/Development/eagle-live/e2e/.tmp/scanned-visual.pdf');
await page.waitForTimeout(9000);
await page.screenshot({ path: '/Users/tanmaytiwari/Development/eagle-live/screenshots/09-ocr-document-studio.png' });
console.log('ocr screenshot done');
await browser.close();
