/// <reference types='vitest/config' />
/**
 * LIVE model-eval harness config (audit Phase 7): eval/** only, the same
 * plugins/environment as the app so the REAL router, validator and executor
 * run. Spawned by scripts/quality/eval-models.mjs — never by `vitest run`.
 */
import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vite.config';

export default mergeConfig(base, defineConfig({
  test: {
    include: ['eval/**/*.live.test.ts'],
    testTimeout: 900_000,
    hookTimeout: 300_000,
  },
}));
