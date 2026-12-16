import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// light: bento pricing canvas
await page.goto('https://srv1300765.hstgr.cloud/eagleforge/');
await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Try sample data' }).click();
await page.getByRole('button', { name: 'Build workspace' }).click();
await page.waitForTimeout(4000);
// move the slider so a delta chip appears
const slider = page.locator('input[type=range]').first();
await slider.fill('18');
await page.waitForTimeout(2500);
await page.screenshot({ path: '/Users/tanmaytiwari/Development/eagle-live/screenshots/10-bento-pricing.png' });

// dark: home with continue hero + suggestions + heatmap
await page.goto('https://srv1300765.hstgr.cloud/eagleforge/');
await page.evaluate(() => {
  localStorage.setItem('eagleforge.theme', 'dark');
  document.documentElement.dataset.theme = 'dark';
});
await page.waitForTimeout(1200);
await page.screenshot({ path: '/Users/tanmaytiwari/Development/eagle-live/screenshots/11-dark-home.png' });

// dark canvas
await page.getByRole('button', { name: 'Try sample data' }).click();
await page.getByRole('button', { name: 'Build workspace' }).click();
await page.waitForTimeout(4000);
await page.screenshot({ path: '/Users/tanmaytiwari/Development/eagle-live/screenshots/12-dark-canvas.png' });

console.log('b45 screenshots done');
await browser.close();
