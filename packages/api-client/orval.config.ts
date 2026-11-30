import { defineConfig } from 'orval';

// `pnpm gen:client` (repo root) emits openapi/openapi.json from the API, then runs this.
// Everything under src/generated and mocks/generated is overwritten on every run: never edit it.
// Paths under `output` are relative to `workspace` (src/generated), which also gets an index.ts.
export default defineConfig({
  bookz: {
    input: {
      target: './openapi/openapi.json',
    },
    output: {
      workspace: './src/generated',
      mode: 'tags-split',
      target: './endpoints',
      schemas: './model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      formatter: 'prettier',
      // Only bundlers (Vite, Metro, Vitest) consume this package, so imports stay extensionless.
      tsconfig: { compilerOptions: { module: 'esnext', moduleResolution: 'bundler' } },
      mock: {
        path: '../../mocks/generated',
        indexMockFiles: true,
        generators: [{ type: 'msw', delay: false }],
      },
      override: {
        // Fallback mocks speak Indian English (names, addresses). The consistent demo data for the
        // admin lives in mocks/demo and answers first; these cover every other operation.
        mock: { locale: 'en_IN' },
        mutator: { path: '../http.ts', name: 'apiFetch' },
        // Hooks return the response body itself; failures reject with ApiError (see src/http.ts).
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});
