import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '../../e2e',
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'https://srv1300765.hstgr.cloud/eagleforge/',
    viewport: { width: 1440, height: 900 },
  },
  reporter: [['list']],
});
