import { faker } from '@faker-js/faker';
import { defineConfig } from 'orval';

// `pnpm gen:client` (repo root) emits openapi/openapi.json from the API, then runs this.
// Everything under src/generated and mocks/generated is overwritten on every run: never edit it.
// Paths under `output` are relative to `workspace` (src/generated), which also gets an index.ts.

/**
 * Values for the fields whose contract is a pattern. orval's default (faker's fromRegExp) keeps
 * the `^…$` anchors, so those values would break the Zod contract. orval inlines each function's
 * source into the generated mocks, so the functions may use only `faker`.
 */
const patternFields = {
  '/^(phone|whatsapp)$/': () =>
    `+91${faker.helpers.arrayElement(['6', '7', '8', '9'])}${faker.string.numeric(9)}`,
  '/^code$/': () => `BKZ-${faker.string.numeric(6)}`,
  isbn13: () => `978${faker.string.numeric(10)}`,
  pincode: () => `5600${faker.string.numeric(2)}`,
  '/^(fileKey|imageKey)$/': () =>
    `media/${faker.string.alphanumeric({ length: 10, casing: 'lower' })}.jpg`,
  slug: () => faker.helpers.arrayElement(['art-and-design', 'architecture', 'photography']),
  reference: () => `B-${faker.string.numeric(5)}`,
  startTime: () => faker.helpers.arrayElement(['10:00', '14:00']),
  endTime: () => faker.helpers.arrayElement(['13:00', '17:00', '20:00']),
  action: () => faker.helpers.arrayElement(['subscriber.approve', 'copy.retire', 'batch.confirm']),
  deepLink: () => faker.helpers.arrayElement(['/my-books', '/bucket-list', '/account', null]),
  // Versions: the minimum is never newer than the latest (AppVersion's rule).
  latest: () => faker.helpers.arrayElement(['1.2.0', '1.3.0']),
  minimumSupported: () => faker.helpers.arrayElement(['1.0.0', '1.1.0']),
  // Money: believable rupee amounts, still integer paise.
  '/Paise$/': () => faker.number.int({ min: 0, max: 500_000 }),
};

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
        // The random fallback speaks Indian English. The consistent demo data for the admin lives
        // in mocks/demo and answers first; these cover every other operation.
        mock: {
          locale: 'en_IN',
          properties: patternFields,
          schemas: {
            FailureReason: {
              properties: {
                code: () => faker.helpers.arrayElement(['NOT_HOME', 'WRONG_ADDRESS', 'OTHER']),
              },
            },
          },
        },
        mutator: { path: '../http.ts', name: 'apiFetch' },
        // Hooks return the response body itself; failures reject with ApiError (see src/http.ts).
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});
