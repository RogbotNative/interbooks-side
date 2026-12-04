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

/**
 * The demo is a single-page app: a link straight to /inventory must get index.html, and the app
 * routes from there. Vercel serves real files first and only then applies these rewrites, so
 * /assets/* and /mockServiceWorker.js are untouched. (Cloudflare Pages does this by itself when
 * there's no 404.html.) Added to the demo build only.
 */
export const demoHostingConfig = {
  rewrites: [{ source: '/(.*)', destination: '/index.html' }],
};

/** Files a `vercel deploy` of dist-demo must never upload (tokens and link metadata). */
export const demoUploadIgnore = '.env*\n.gitignore\n.vercel\n';

function emitDemoHostingConfig(): Plugin {
  return {
    name: 'bookz:demo-hosting-config',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'vercel.json',
        source: `${JSON.stringify(demoHostingConfig, null, 2)}\n`,
      });
      // `vercel link` writes a .env.local holding an access token into this folder; never upload it.
      this.emitFile({ type: 'asset', fileName: '.vercelignore', source: demoUploadIgnore });
    },
  };
}

/**
 * Modes:
 * - `mock` (`pnpm dev:mock`): the dev server with mock mode on, no .env file needed.
 * - `demo` (`pnpm build:demo`): a hostable static build of the admin on the contract's mocks and the
 *   demo accounts, written to dist-demo/ so it is never mistaken for the production dist/. It also
 *   gets a vercel.json for page routing on Vercel.
 * - anything else: the normal app. `vite build` stays free of mocks and the demo sign-in.
 */
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    ...(mode === 'demo' ? [emitDemoHostingConfig()] : [dropMockWorker()]),
  ],
  define: {
    __DEMO_BUILD__: JSON.stringify(mode === 'demo'),
    ...(mode === 'mock' ? { 'import.meta.env.VITE_USE_MOCKS': JSON.stringify('true') } : {}),
  },
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist' },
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
