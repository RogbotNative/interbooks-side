import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMockMode } from '../mockMode';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('isMockMode', () => {
  it('is on in the dev server when VITE_USE_MOCKS is "true"', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_USE_MOCKS', 'true');

    expect(isMockMode()).toBe(true);
  });

  it('is off in the dev server without the flag', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_USE_MOCKS', undefined);

    expect(isMockMode()).toBe(false);
  });

  it.each(['', 'false', '1', 'TRUE', 'yes', ' true'])(
    'is off when VITE_USE_MOCKS is %j instead of exactly "true"',
    (value) => {
      vi.stubEnv('DEV', true);
      vi.stubEnv('VITE_USE_MOCKS', value);

      expect(isMockMode()).toBe(false);
    },
  );

  it('is never on in a production build, even with the flag', () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_USE_MOCKS', 'true');

    expect(isMockMode()).toBe(false);
  });
});
