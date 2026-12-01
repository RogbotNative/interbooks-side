import { beforeEach, describe, expect, it } from 'vitest';
import { AuthError } from '../adapter';
import { createDevAuthAdapter, DEV_SESSION_KEY } from '../devAuthAdapter';

describe('dev auth adapter (demo accounts)', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('signs the demo Super Admin and Staff in with their roles', async () => {
    const adapter = createDevAuthAdapter(sessionStorage);

    await expect(
      adapter.signIn({ email: 'admin@interbooks.test', password: 'x' }),
    ).resolves.toMatchObject({ role: 'SUPER_ADMIN' });
    await expect(
      adapter.signIn({ email: ' Staff@InterBooks.test ', password: 'x' }),
    ).resolves.toMatchObject({ role: 'STAFF' });
  });

  it('refuses an unknown email', async () => {
    const adapter = createDevAuthAdapter(sessionStorage);

    await expect(
      adapter.signIn({ email: 'someone@interbooks.test', password: 'x' }),
    ).rejects.toEqual(new AuthError('INVALID_CREDENTIALS', 'Wrong email or password.'));
    expect(sessionStorage.getItem(DEV_SESSION_KEY)).toBeNull();
  });

  it('refuses an empty password', async () => {
    const adapter = createDevAuthAdapter(sessionStorage);

    await expect(
      adapter.signIn({ email: 'admin@interbooks.test', password: '' }),
    ).rejects.toBeInstanceOf(AuthError);
  });

  it('restores the demo account after a reload', async () => {
    await createDevAuthAdapter(sessionStorage).signIn({
      email: 'staff@interbooks.test',
      password: 'x',
    });

    await expect(createDevAuthAdapter(sessionStorage).restore()).resolves.toMatchObject({
      email: 'staff@interbooks.test',
      role: 'STAFF',
    });
  });

  it.each([
    ['an unknown email', 'someone@interbooks.test'],
    ['a forged session with a role', JSON.stringify({ email: 'x', role: 'SUPER_ADMIN' })],
  ])('ignores and clears %s in storage', async (_case, stored) => {
    sessionStorage.setItem(DEV_SESSION_KEY, stored);

    await expect(createDevAuthAdapter(sessionStorage).restore()).resolves.toBeNull();
    expect(sessionStorage.getItem(DEV_SESSION_KEY)).toBeNull();
  });

  it('forgets the session on sign-out', async () => {
    const adapter = createDevAuthAdapter(sessionStorage);
    await adapter.signIn({ email: 'admin@interbooks.test', password: 'x' });

    await adapter.signOut();

    await expect(adapter.restore()).resolves.toBeNull();
  });

  it('still works when storage is unavailable', async () => {
    const adapter = createDevAuthAdapter(null);

    await expect(
      adapter.signIn({ email: 'admin@interbooks.test', password: 'x' }),
    ).resolves.toMatchObject({ role: 'SUPER_ADMIN' });
    await expect(adapter.restore()).resolves.toBeNull();
  });
});
