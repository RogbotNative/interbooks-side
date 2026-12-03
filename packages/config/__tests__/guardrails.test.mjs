// Proves that the shared lint presets turn InterBooks Café hard rules into errors.
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';
import expoConfig from '../eslint/expo.mjs';
import nodeConfig from '../eslint/node.mjs';
import reactConfig from '../eslint/react.mjs';

/** One ESLint instance per preset: creating one loads every plugin, which is slow on a cold start. */
const engines = new Map();
function engineFor(config) {
  if (!engines.has(config)) {
    engines.set(
      config,
      new ESLint({ overrideConfigFile: true, overrideConfig: config, cwd: process.cwd() }),
    );
  }
  return engines.get(config);
}

/** Lints `code` as if it lived at `filePath` inside an app, and returns the rule ids that fired. */
async function ruleIds(config, code, filePath) {
  const [result] = await engineFor(config).lintText(code, { filePath });
  return result.messages.map((m) => m.ruleId ?? `fatal: ${m.message}`);
}

// Pay the plugin-loading cost once, up front, instead of inside whichever test runs first.
beforeAll(async () => {
  await Promise.all(
    [reactConfig, expoConfig, nodeConfig].map((config) =>
      ruleIds(config, 'export {};\n', 'src/warm-up.ts'),
    ),
  );
}, 60_000);

const supabaseImport = `import { createClient } from '@supabase/supabase-js';\nexport const c = createClient;\n`;
const rawFetch = `export async function load(): Promise<unknown> {\n  return fetch('/v1/health');\n}\n`;
const anyType = `export const value: any = 1;\n`;

describe.each([
  ['admin (react)', reactConfig, 'src/screens/Example.ts'],
  ['mobile (expo)', expoConfig, 'src/features/example/load.ts'],
])('client guardrails: %s', (_name, config, filePath) => {
  it('rejects importing Supabase in an app (DECISION-14)', async () => {
    expect(await ruleIds(config, supabaseImport, filePath)).toContain('no-restricted-imports');
  });

  it('rejects a bare fetch() in app code (use @bookz/api-client)', async () => {
    expect(await ruleIds(config, rawFetch, filePath)).toContain('no-restricted-globals');
  });

  it('allows fetch stubs inside tests', async () => {
    expect(await ruleIds(config, rawFetch, 'src/__tests__/load.test.ts')).not.toContain(
      'no-restricted-globals',
    );
  });

  it('rejects `any`', async () => {
    expect(await ruleIds(config, anyType, filePath)).toContain(
      '@typescript-eslint/no-explicit-any',
    );
  });

  it('accepts clean code', async () => {
    expect(await ruleIds(config, `export const answer = 42;\n`, filePath)).toEqual([]);
  });
});

describe('api (node)', () => {
  it('rejects `any`', async () => {
    expect(await ruleIds(nodeConfig, anyType, 'src/modules/x/x.service.ts')).toContain(
      '@typescript-eslint/no-explicit-any',
    );
  });

  it('lets the API use Supabase (it is the only process allowed to)', async () => {
    expect(await ruleIds(nodeConfig, supabaseImport, 'src/storage/storage.service.ts')).toEqual([]);
  });
});
