import type { ConfigEnv, PluginOption, UserConfig } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import viteConfig, { demoHostingConfig, demoUploadIgnore } from '../../vite.config';
import { createAuthAdapter, unavailableAuthAdapter } from '../lib/auth/createAuthAdapter';
import { isMockMode } from '../mocks/mockMode';

function resolveConfig(mode: string): UserConfig {
  const factory = viteConfig as unknown as (env: ConfigEnv) => UserConfig;
  return factory({ mode, command: 'build' });
}

function pluginNames(config: UserConfig): string[] {
  const flat = (config.plugins ?? []).flat(Infinity as 1) as PluginOption[];
  return flat.flatMap((plugin) =>
    plugin && typeof plugin === 'object' && 'name' in plugin ? [plugin.name] : [],
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('the hostable demo build (build:demo)', () => {
  it('turns the demo switch on, keeps the mock worker and writes to dist-demo', () => {
    const config = resolveConfig('demo');

    expect(config.define?.['__DEMO_BUILD__']).toBe('true');
    expect(config.build?.outDir).toBe('dist-demo');
    expect(pluginNames(config)).not.toContain('bookz:drop-mock-worker');
    expect(pluginNames(config)).toContain('bookz:demo-hosting-config');
  });

  it('sends every page path to the app on Vercel, after real files', () => {
    expect(demoHostingConfig).toEqual({
      rewrites: [{ source: '/(.*)', destination: '/index.html' }],
    });
  });

  it('never uploads the token file `vercel link` writes, or its link metadata', () => {
    const ignored = demoUploadIgnore.trim().split('\n');

    expect(ignored).toEqual(expect.arrayContaining(['.env*', '.vercel', '.gitignore']));
  });

  it('runs on mock data and the demo accounts, with no flag and no dev server', () => {
    vi.stubGlobal('__DEMO_BUILD__', true);
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_USE_MOCKS', undefined);

    expect(isMockMode()).toBe(true);
    expect(createAuthAdapter()).not.toBe(unavailableAuthAdapter);
  });
});

describe('the production build (build)', () => {
  it('keeps the demo switch off, drops the mock worker and writes to dist', () => {
    const config = resolveConfig('production');

    expect(config.define?.['__DEMO_BUILD__']).toBe('false');
    expect(config.build?.outDir).toBe('dist');
    expect(pluginNames(config)).toContain('bookz:drop-mock-worker');
    expect(pluginNames(config)).not.toContain('bookz:demo-hosting-config');
  });

  it('never runs mock mode or the demo sign-in, even with the mock flag set', () => {
    vi.stubGlobal('__DEMO_BUILD__', false);
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_USE_MOCKS', 'true');

    expect(isMockMode()).toBe(false);
    expect(createAuthAdapter()).toBe(unavailableAuthAdapter);
  });
});

describe('the mock dev server (dev:mock)', () => {
  it('keeps the demo switch off: mock mode comes from its flag', () => {
    const config = resolveConfig('mock');

    expect(config.define?.['__DEMO_BUILD__']).toBe('false');
    expect(config.define?.['import.meta.env.VITE_USE_MOCKS']).toBe('"true"');
  });
});
