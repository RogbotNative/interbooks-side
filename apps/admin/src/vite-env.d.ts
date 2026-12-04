/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without /v1. Empty in local dev (Vite proxies /v1 to the API). */
  readonly VITE_API_URL?: string;
  /** "true" turns on mock mode in the dev server (see src/mocks/mockMode.ts). Ignored in builds. */
  readonly VITE_USE_MOCKS?: string;
}

/**
 * True only in the hostable demo build (`pnpm --filter admin build:demo`): mock data and the demo
 * accounts, no API. Vite defines it as a constant, false everywhere else, so a production build drops
 * every demo-only branch (vite.config.ts).
 */
declare const __DEMO_BUILD__: boolean;

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
