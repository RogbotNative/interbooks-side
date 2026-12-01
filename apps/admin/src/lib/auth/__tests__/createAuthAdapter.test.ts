import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthError } from '../adapter';
import { createAuthAdapter, unavailableAuthAdapter } from '../createAuthAdapter';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('createAuthAdapter', () => {
  it('uses the demo accounts in dev', async () => {
    vi.stubEnv('DEV', true);

    await expect(
      createAuthAdapter().signIn({ email: 'admin@interbooks.test', password: 'x' }),
    ).resolves.toMatchObject({ role: 'SUPER_ADMIN' });
  });

  it('never signs anyone in outside dev until the real auth API exists', async () => {
    vi.stubEnv('DEV', false);

    const adapter = createAuthAdapter();

    expect(adapter).toBe(unavailableAuthAdapter);
    await expect(adapter.signIn({ email: 'admin@interbooks.test', password: 'x' })).rejects.toEqual(
      new AuthError('UNAVAILABLE', "Sign-in isn't available yet."),
    );
    await expect(adapter.restore()).resolves.toBeNull();
  });
});
