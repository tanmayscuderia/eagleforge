/// <reference types='vitest/config' />
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const buildSha = (process.env.GITHUB_SHA || execSync('git rev-parse HEAD').toString().trim() || 'unknown').trim();

/** Writes dist/version.json — the deployment identity the smoke test verifies. */
function versionPlugin(): Plugin {
  return {
    name: 'eagleforge-version-json',
    apply: 'build',
    closeBundle() {
      const outDir = fileURLToPath(new URL('./dist', import.meta.url));
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ commit: buildSha, builtAt: new Date().toISOString() }, null, 2));
    },
  };
}

export default defineConfig({
  base: '/eagleforge/',
  // Perspective's wasm glue uses top-level await — needs a modern target
  build: { target: 'es2022' },
  plugins: [react(), tailwindcss(), versionPlugin()],
  define: {
    __EAGLEFORGE_BUILD__: JSON.stringify(buildSha),
  },
  server: {
    port: 5173,
    proxy: { '/eagleforge/api': { target: 'http://127.0.0.1:8787', rewrite: (p) => p.replace(/^\/eagleforge\/api/, '') } },
  },
  preview: {
    port: 4173,
    // COOP/COEP: Perspective's pthreads wasm needs cross-origin isolation —
    // the local preview then exercises the REAL boot path (PIVOT-01).
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
    // Same proxy as dev: CI has no API on 8787 (calls fail → deterministic
    // fallback, unchanged), while local runs reach the real API for LLM tiers.
    proxy: { '/eagleforge/api': { target: 'http://127.0.0.1:8787', rewrite: (p) => p.replace(/^\/eagleforge\/api/, '') } },
  },
  test: {
    // unit suite = src/** only. eval/** is the LIVE model-eval harness (real
    // router + validator + executor) and runs only via `pnpm eval:models`.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    server: { fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
  },
});
