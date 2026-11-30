/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without /v1. Empty in local dev (Vite proxies /v1 to the API). */
  readonly VITE_API_URL?: string;
  /** "true" turns on mock mode in the dev server (see src/mocks/mockMode.ts). Ignored in builds. */
  readonly VITE_USE_MOCKS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
