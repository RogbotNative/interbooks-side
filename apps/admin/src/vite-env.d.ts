/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin without /v1. Empty in local dev (Vite proxies /v1 to the API). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
