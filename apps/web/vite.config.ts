/// <reference types='vitest/config' />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/eagleforge/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/eagleforge/api': 'http://127.0.0.1:8787' },
  },
  test: {
    server: { fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
  },
});
