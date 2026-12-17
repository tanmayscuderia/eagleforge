/**
 * LLM TIER — real model calls through the real proxy with a real Z.ai key.
 * Opt-in only: runs when E2E_LLM=1 AND ZAI_KEY are set. Never in CI.
 * Validates the whole chain: key → catalog → pin → composed-by receipts,
 * architect vs fast lanes, and vision on a real image.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let KEY = (process.env.ZAI_KEY ?? '').trim();
if (!KEY) {
  try {
    const secrets = fs.readFileSync(new URL('../.env.secrets', import.meta.url), 'utf8');
    KEY = (/^ZAI_KEY=(.+)$/m.exec(secrets)?.[1] ?? '').trim();
  } catch { /* no secrets file — tier stays skipped */ }
}
const CORPUS = path.join(fileURLToPath(new URL('../tests/Test Data/', import.meta.url)));
const gated = !process.env.E2E_LLM || !KEY;

test.describe('llm tier — real z.ai coding plan', () => {
  test.skip(gated, 'opt-in: set E2E_LLM=1 and ZAI_KEY to run (real tokens are spent)');
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(180_000);

  const connectZai = async (page: import('@playwright/test').Page): Promise<void> => {
    await page.goto('./');
    await page.getByText(/✦ AI ·/).click();
    await page.locator('#hub-provider').selectOption('zai-coding');
    await page.locator('#hub-key').fill(KEY);
    await page.locator('#hub-connect').click();
    await expect(page.locator('#model-hub')).toContainText(/models loaded/i, { timeout: 45_000 });
  };

  const pin = async (page: import('@playwright/test').Page, model: string): Promise<void> => {
    if (!await page.locator('#model-hub').isVisible().catch(() => false)) {
      await page.getByText(/✦ AI ·/).click();
    }
    await expect(page.locator('#model-hub')).toBeVisible();
    await page.getByRole('button', { name: model, exact: true }).click();
    await expect(page.getByText(new RegExp(`✦ AI · ${model.replace(/\\./g, '\\\\.')} · zai-coding`))).toBeVisible();
    await page.getByTitle('Close').click();
  };

  test('L1: real key → catalog served (fallback ping path) → slot live', async ({ page }) => {
    await connectZai(page);
    const hub = await page.locator('#model-hub').innerText();
    expect(hub).toMatch(/models loaded: [1-9]/);
    expect(hub).toMatch(/glm-5/); // the real GLM-5.x lineup, or the documented fallback set
  });

  test('L2: pin GLM-5.3-Flash → build → receipt says composed by glm-5.3-flash via zai-coding', async ({ page }) => {
    await connectZai(page);
    await pin(page, 'glm-5.3-flash');
    await page.getByRole('button', { name: 'Try sample data' }).click();
    await page.getByRole('button', { name: /Build workspace/ }).click();
    // z.ai coding-plan windows + the 16s keyed retry land at 110-140s under throttle
    await expect(page.getByText(/composed by glm-5\.3-flash/i).first()).toBeVisible({ timeout: 180_000 });
  });

  test('L3: architect lane — pin GLM-5.4 → rebuild → served model switches', async ({ page }) => {
    await connectZai(page);
    await pin(page, 'glm-5.4');
    await page.getByRole('button', { name: 'Try sample data' }).click();
    await page.getByRole('button', { name: /Build workspace/ }).click();
    await expect(page.getByText(/composed by glm-5\.4/i).first()).toBeVisible({ timeout: 165_000 });
  });

  test('L4: vision — floor plan PNG → Describe with AI → bullets from glm-5.4', async ({ page }) => {
    const img = fs.existsSync(path.join(CORPUS, 'Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png'))
      ? path.join(CORPUS, 'Ivory County Loan Docs/Floor Plan/Ivory County 4BHK Plan Type D.png') : null;
    test.skip(!img, 'floor-plan PNG not in corpus');
    await connectZai(page);
    await pin(page, 'glm-5.4');
    await page.locator('#file-input').setInputFiles(img!);
    await expect(page.getByText(/image studio/i).first()).toBeVisible({ timeout: 45_000 });
    await page.getByRole('button', { name: /Describe with AI/ }).click();
    await expect(page.locator('main').getByText(/•/).first()).toBeVisible({ timeout: 120_000 });
    await expect(page.locator('main').getByText(/•/).first()).toBeVisible();
  });

  test('L5: money docs — invoice PDF + objective → model composes (not fallback)', async ({ page }) => {
    const find = (sub: string, match: RegExp): string | null => {
      const walk = (d: string): string | null => {
        if (!fs.existsSync(d)) return null;
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          if (e.name.startsWith('.')) continue;
          const full = path.join(d, e.name);
          if (e.isDirectory()) { const r = walk(full); if (r) return r; }
          else if (match.test(e.name)) return full;
        }
        return null;
      };
      return walk(path.join(CORPUS, sub));
    };
    // Model composition today requires a TABLE (documents compose in Phase 2 —
    // see ROADMAP Stage 5). Use the real citadel pay-ranges table.
    const xlsx = path.join(CORPUS, 'citadel_securities_80_roles_ai_business_analysis_nov_2026.xlsx');
    test.skip(!fs.existsSync(xlsx), 'citadel XLSX not in corpus');
    await connectZai(page);
    await pin(page, 'glm-5.3');
    await page.locator('#file-input').setInputFiles(xlsx);
    await expect(page.getByText(/analytics studio/i).first()).toBeVisible({ timeout: 90_000 });
    await page.locator('footer input').fill('Show average minimum base pay by role family with a bar chart');
    await page.getByRole('button', { name: 'Build', exact: true }).click();
    await expect(page.getByText(/composed by glm-5\.3/i).first()).toBeVisible({ timeout: 150_000 });
  });
});
