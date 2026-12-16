import { defineConfig } from '@playwright/test';

/**
 * Default target: the LIVE deployment (tests the deployed build).
 * CI sets E2E_BASE_URL + E2E_LOCAL=1 to test the local preview (tests the commit).
 */
const local = !!process.env.E2E_LOCAL;

export default defineConfig({
  testDir: '../../e2e',
  timeout: 90_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'https://srv1300765.hstgr.cloud/eagleforge/',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.PW_JSON ?? '../../quality/raw/browser-results.json' }],
  ],
  ...(local
    ? {
        webServer: {
          command: 'pnpm exec vite preview --port 4173 --strictPort --host 127.0.0.1',
          url: 'http://127.0.0.1:4173/eagleforge/',
          reuseExistingServer: false,
          timeout: 120_000,
        },
      }
    : {}),
});
