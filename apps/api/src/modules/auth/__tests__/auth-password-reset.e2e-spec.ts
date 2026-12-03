import type { Role } from '@bookz/schemas';
import {
  ADMIN_WEB_URL,
  advanceSeconds,
  expectNoSecretsLogged,
  fakeDateOnly,
  type Harness,
  refreshCookieFrom,
  startHarness,
  STARTUP_TIMEOUT_MS,
} from './support/harness';

/** BKZ-10 integration: admin password reset by a single-use 30-minute email link. */
jest.setTimeout(STARTUP_TIMEOUT_MS);

const OLD_PASSWORD = 'the old password, long enough';
const NEW_PASSWORD = 'a brand new password, long enough';

let h: Harness;
const secrets = new Set<string>([OLD_PASSWORD, NEW_PASSWORD]);
let counter = 0;

beforeAll(async () => {
  h = await startHarness();
});

afterAll(async () => {
  await h?.close();
});

beforeEach(() => fakeDateOnly());
afterEach(() => jest.useRealTimers());

async function account(role: Role, active = true) {
  const email = `reset-${role.toLowerCase()}-${++counter}@interbooks.test`;
  const id = await h.createUser({ role, email, password: OLD_PASSWORD, active });
  return { id, email };
}

const requestReset = (email: string) =>
  h.http().post('/v1/auth/password-reset').send({ email }).expect(202);
const confirm = (token: string, newPassword = NEW_PASSWORD) =>
  h.http().post('/v1/auth/password-reset/confirm').send({ token, newPassword });
const login = (email: string, password: string) =>
  h.http().post('/v1/auth/login').send({ email, password });

/** The token from the newest reset email to `email`, or undefined if none was sent. */
function tokenFromEmail(email: string): string | undefined {
  const link = h.email.lastEmailTo(email)?.link;
  if (!link) return undefined;
  const token = new URLSearchParams(new URL(link).hash.slice(1)).get('token') ?? undefined;
  if (token) secrets.add(token);
  return token;
}

describe('POST /v1/auth/password-reset', () => {
  it('emails an admin a link to the admin web with the token in the fragment', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);

    const email = h.email.lastEmailTo(staff.email)!;
    expect(email.link.startsWith(`${ADMIN_WEB_URL}/reset-password#token=`)).toBe(true);
    expect(email.expiresAt.getTime() - Date.now()).toBe(30 * 60 * 1000);
    expect(tokenFromEmail(staff.email)).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('finds the account whatever the email’s letter case', async () => {
    const admin = await account('SUPER_ADMIN');
    await requestReset(admin.email.toUpperCase());
    expect(tokenFromEmail(admin.email)).toBeDefined();
  });

  it.each([
    ['an unknown email', async () => ({ email: 'nobody-here@interbooks.test' })],
    ['a subscriber', () => account('SUBSCRIBER')],
    ['an agent', () => account('AGENT')],
    ['a switched-off admin', () => account('STAFF', false)],
  ])('answers 202 for %s but sends nothing', async (_label, make) => {
    const { email } = await make();
    const before = h.email.sent.length;
    const res = await requestReset(email);
    expect(res.body).toEqual({});
    expect(h.email.sent.length).toBe(before);
  });

  it('sends at most one email a minute per account', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    const first = tokenFromEmail(staff.email);
    advanceSeconds(59);
    await requestReset(staff.email);
    expect(tokenFromEmail(staff.email)).toBe(first);
  });

  it('stores only a hash of the token', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    const token = tokenFromEmail(staff.email)!;
    const { rows } = await h.db.query<{ token_hash: string }>(
      `SELECT "token_hash" FROM "password_reset_tokens" WHERE "user_id" = $1`,
      [staff.id],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0]!.token_hash).not.toContain(token);
  });

  it('still answers 202 when the email can’t be sent, logging only the error’s class', async () => {
    const staff = await account('STAFF');
    const send = jest
      .spyOn(h.email, 'sendPasswordReset')
      .mockRejectedValueOnce(new Error(`Provider refused ${staff.email}`));
    try {
      await requestReset(staff.email);
    } finally {
      send.mockRestore();
    }
    const logs = h.logs.join('\n');
    expect(logs).toContain('Password-reset email failed (Error)');
    expect(logs).not.toContain(staff.email);
    expect(logs).not.toContain('Provider refused');
  });
});

describe('POST /v1/auth/password-reset/confirm', () => {
  it('sets the new password, and the old one stops working', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    await confirm(tokenFromEmail(staff.email)!).expect(204);

    await login(staff.email, OLD_PASSWORD).expect(401);
    const res = await login(staff.email, NEW_PASSWORD).expect(200);
    secrets.add(res.body.accessToken);
  });

  it('signs the account out everywhere', async () => {
    const staff = await account('STAFF');
    const signedIn = await login(staff.email, OLD_PASSWORD).expect(200);
    const cookie = refreshCookieFrom(signedIn)!;
    secrets.add(cookie);
    secrets.add(signedIn.body.accessToken);

    await requestReset(staff.email);
    await confirm(tokenFromEmail(staff.email)!).expect(204);
    await h
      .http()
      .post('/v1/auth/refresh')
      .set('Cookie', `bookz_refresh=${cookie}`)
      .send({})
      .expect(401);
  });

  it('clears a lockout', async () => {
    const staff = await account('STAFF');
    for (let i = 1; i <= 5; i++) await login(staff.email, `wrong ${i}`);
    await login(staff.email, OLD_PASSWORD).expect(429);

    await requestReset(staff.email);
    await confirm(tokenFromEmail(staff.email)!).expect(204);
    const res = await login(staff.email, NEW_PASSWORD).expect(200);
    secrets.add(res.body.accessToken);
  });

  it('works once: a link used twice is refused', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    const token = tokenFromEmail(staff.email)!;
    await confirm(token).expect(204);
    expect((await confirm(token, 'yet another password, long').expect(401)).body.code).toBe(
      'TOKEN_INVALID',
    );
  });

  it('refuses a link after 30 minutes', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    const token = tokenFromEmail(staff.email)!;
    advanceSeconds(30 * 60);
    expect((await confirm(token).expect(401)).body.code).toBe('TOKEN_INVALID');
    await login(staff.email, OLD_PASSWORD).expect(200);
  });

  it('accepts a link just before its 30 minutes are up', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    advanceSeconds(30 * 60 - 1);
    await confirm(tokenFromEmail(staff.email)!).expect(204);
  });

  it('keeps only the newest link working', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    const older = tokenFromEmail(staff.email)!;
    advanceSeconds(60);
    await requestReset(staff.email);
    const newer = tokenFromEmail(staff.email)!;

    expect(newer).not.toBe(older);
    await confirm(older).expect(401);
    await confirm(newer).expect(204);
  });

  it('refuses a link for an account switched off since it was sent', async () => {
    const staff = await account('STAFF');
    await requestReset(staff.email);
    await h.db.query(`UPDATE "users" SET "active" = false WHERE "id" = $1`, [staff.id]);
    await confirm(tokenFromEmail(staff.email)!).expect(401);
  });

  it('refuses an unknown token', async () => {
    expect((await confirm('x'.repeat(43)).expect(401)).body.code).toBe('TOKEN_INVALID');
  });

  it.each([
    ['a new password under 12 characters', 'x'.repeat(43), 'too-short'],
    ['a token under 32 characters', 'short-token', NEW_PASSWORD],
  ])('refuses %s as invalid input', async (_label, token, newPassword) => {
    const res = await confirm(token, newPassword).expect(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(JSON.stringify(res.body)).not.toContain(newPassword);
  });
});

describe('secrets', () => {
  it('never logs a password, a reset link or token, or a hash', async () => {
    const hashes = await h.db.query<{ value: string }>(
      `SELECT "token_hash" AS "value" FROM "password_reset_tokens"
       UNION ALL SELECT "password_hash" FROM "users" WHERE "password_hash" IS NOT NULL`,
    );
    expectNoSecretsLogged(h.logs, [...secrets, ...hashes.rows.map((row) => row.value)]);
    expect(h.logs.join('\n')).not.toContain('reset-password#');
    expect(h.logs.join('\n')).not.toMatch(/reset-[a-z_]+-\d+@interbooks\.test/);
    expect(secrets.size).toBeGreaterThan(10);
  });
});
