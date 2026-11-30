import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Mock mode's service worker sits in public/ so the dev server can serve it, but Vite copies
 * public/ into every build. This removes it again: a production build contains none of mock mode.
 */
function dropMockWorker(): Plugin {
  let outDir = '';
  return {
    name: 'bookz:drop-mock-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      if (!outDir) return;
      await rm(resolve(outDir, 'mockServiceWorker.js'), { force: true });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), dropMockWorker()],
  // `vite --mode mock` (pnpm dev:mock) turns on mock mode with no .env file (src/mocks/mockMode.ts).
  define:
    mode === 'mock' ? { 'import.meta.env.VITE_USE_MOCKS': JSON.stringify('true') } : undefined,
  server: {
    port: 5173,
    strictPort: true,
    // Same-origin calls in dev: no CORS setup needed, and cookies behave like production.
    proxy: {
      '/v1': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
