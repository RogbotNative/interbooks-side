import { ApiErrorSchema, AuthSessionSchema, MeSchema, type Role } from '@bookz/schemas';
import jwt from 'jsonwebtoken';
import {
  advanceSeconds,
  expectNoSecretsLogged,
  fakeDateOnly,
  type Harness,
  refreshCookieFrom,
  startHarness,
  STARTUP_TIMEOUT_MS,
} from './support/harness';

/**
 * BKZ-10 integration: email + password sign-in and lockout, access tokens, refresh rotation and
 * reuse detection, sign-out and sign-up, over HTTP against a real Postgres.
 */
jest.setTimeout(STARTUP_TIMEOUT_MS);

const PASSWORD = 'correct horse battery staple';
const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

let h: Harness;
const secrets = new Set<string>([PASSWORD]);
let counter = 0;

beforeAll(async () => {
  h = await startHarness();
});

afterAll(async () => {
  await h?.close();
});

beforeEach(() => fakeDateOnly());
afterEach(() => jest.useRealTimers());

const newEmail = (role: Role) =>
  `${role.toLowerCase().replace('_', '-')}-${++counter}@interbooks.test`;

async function account(role: Role, extra: { active?: boolean; phone?: string } = {}) {
  const email = newEmail(role);
  const id = await h.createUser({ role, email, password: PASSWORD, ...extra });
  return { id, email };
}

const login = (email: string, password = PASSWORD) =>
  h.http().post('/v1/auth/login').send({ email, password });

/** Signs in and returns the tokens, remembering them as secrets. */
async function signIn(role: Role) {
  const user = await account(role);
  const res = await login(user.email).expect(200);
  const session = AuthSessionSchema.parse(res.body);
  const refresh = session.refreshToken ?? refreshCookieFrom(res);
  secrets.add(session.accessToken);
  if (refresh) secrets.add(refresh);
  return { ...user, access: session.accessToken, refresh: refresh! };
}

const refreshByBody = (token: string) =>
  h.http().post('/v1/auth/refresh').send({ refreshToken: token });
const refreshByCookie = (token: string) =>
  h.http().post('/v1/auth/refresh').set('Cookie', `bookz_refresh=${token}`).send({});
const me = (access: string) => h.http().get('/v1/auth/me').set('Authorization', `Bearer ${access}`);

function remember(res: { body: { accessToken?: string; refreshToken?: string } }, cookie?: string) {
  if (res.body.accessToken) secrets.add(res.body.accessToken);
  if (res.body.refreshToken) secrets.add(res.body.refreshToken);
  if (cookie) secrets.add(cookie);
}

describe('POST /v1/auth/login', () => {
  it('signs an admin in with the refresh token in an httpOnly cookie, never in the body', async () => {
    const staff = await account('STAFF');
    const res = await login(staff.email).expect(200);

    const session = AuthSessionSchema.parse(res.body);
    expect(session.refreshToken).toBeUndefined();
    expect(session.user).toMatchObject({ id: staff.id, email: staff.email, role: 'STAFF' });
    expect(res.headers['cache-control']).toBe('no-store');

    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('bookz_refresh='),
    );
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/v1\/auth/);
    expect(cookie).toMatch(/Expires=/);
    remember(res, refreshCookieFrom(res));
  });

  it('signs a subscriber in with the refresh token in the body and no cookie', async () => {
    const subscriber = await account('SUBSCRIBER');
    const res = await login(subscriber.email).expect(200);

    expect(AuthSessionSchema.parse(res.body).refreshToken).toEqual(expect.any(String));
    expect(refreshCookieFrom(res)).toBeUndefined();
    remember(res);
  });

  it('accepts the email in any letter case', async () => {
    const staff = await account('STAFF');
    const res = await login(staff.email.toUpperCase()).expect(200);
    remember(res, refreshCookieFrom(res));
  });

  it('answers a wrong password and an unknown email identically', async () => {
    const staff = await account('STAFF');
    const wrong = await login(staff.email, 'not the password at all').expect(401);
    const unknown = await login('nobody-here@interbooks.test').expect(401);

    expect(ApiErrorSchema.parse(wrong.body)).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Wrong email or password.',
    });
    expect(unknown.body).toEqual(wrong.body);
  });

  it('refuses an account that has no password (an OTP sign-up)', async () => {
    const email = newEmail('SUBSCRIBER');
    await h.createUser({ role: 'SUBSCRIBER', email });
    const res = await login(email).expect(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('says an account is switched off only to someone with the right password', async () => {
    const staff = await account('STAFF', { active: false });
    expect((await login(staff.email, 'a wrong password').expect(401)).body.code).toBe(
      'INVALID_CREDENTIALS',
    );
    expect((await login(staff.email).expect(403)).body.code).toBe('ACCOUNT_INACTIVE');
  });

  it.each([
    ['a malformed email', { email: 'not-an-email', password: 'x' }, 'email'],
    ['an empty password', { email: 'a@interbooks.test', password: '' }, 'password'],
    ['an unknown field', { email: 'a@interbooks.test', password: 'x', role: 'SUPER_ADMIN' }, ''],
  ])('refuses %s with VALIDATION_FAILED in the envelope', async (_label, body, path) => {
    const res = await h.http().post('/v1/auth/login').send(body).expect(400);
    const error = ApiErrorSchema.parse(res.body);
    expect(error.code).toBe('VALIDATION_FAILED');
    expect(JSON.stringify(error.details)).toContain(`"path":"${path}`);
  });

  it('never echoes a rejected password back', async () => {
    const tooLong = `secret-${'p'.repeat(200)}`;
    const res = await login('a@interbooks.test', tooLong).expect(400);
    expect(JSON.stringify(res.body)).not.toContain('secret-');
  });
});

describe('lockout: 5 wrong passwords lock the account for 15 minutes', () => {
  it('locks on the 5th failure, refuses even the right password, and unlocks after 15 minutes', async () => {
    const staff = await account('STAFF');
    for (let i = 1; i <= 4; i++) {
      expect((await login(staff.email, `wrong ${i}`).expect(401)).body.code).toBe(
        'INVALID_CREDENTIALS',
      );
    }
    const fifth = await login(staff.email, 'wrong 5').expect(429);
    expect(fifth.body.code).toBe('ACCOUNT_LOCKED');
    expect(fifth.headers['retry-after']).toBe(String(15 * MINUTE));

    expect((await login(staff.email).expect(429)).body.code).toBe('ACCOUNT_LOCKED');
    advanceSeconds(15 * MINUTE - 1);
    expect((await login(staff.email).expect(429)).headers['retry-after']).toBe('1');

    advanceSeconds(1);
    remember(await login(staff.email).expect(200));
  });

  it('starts counting again after the lock ends', async () => {
    const staff = await account('STAFF');
    for (let i = 1; i <= 5; i++) await login(staff.email, `wrong ${i}`);
    advanceSeconds(15 * MINUTE);
    expect((await login(staff.email, 'wrong again').expect(401)).body.code).toBe(
      'INVALID_CREDENTIALS',
    );
  });

  it('resets the count after a successful sign-in', async () => {
    const staff = await account('STAFF');
    for (let i = 1; i <= 4; i++) await login(staff.email, `wrong ${i}`).expect(401);
    remember(await login(staff.email).expect(200));
    for (let i = 1; i <= 4; i++) await login(staff.email, `wrong ${i}`).expect(401);
  });

  it('keeps the lock per account: other accounts still sign in', async () => {
    const locked = await account('STAFF');
    const other = await account('STAFF');
    for (let i = 1; i <= 5; i++) await login(locked.email, `wrong ${i}`);
    remember(await login(other.email).expect(200));
  });
});

describe('access tokens: GET /v1/auth/me', () => {
  it('returns the signed-in account and its role', async () => {
    const agent = await signIn('AGENT');
    const res = await me(agent.access).expect(200);
    expect(MeSchema.parse(res.body)).toMatchObject({ id: agent.id, role: 'AGENT' });
  });

  it('refuses a request with no token as UNAUTHENTICATED', async () => {
    expect((await h.http().get('/v1/auth/me').expect(401)).body.code).toBe('UNAUTHENTICATED');
  });

  it.each(['garbage', 'a.b.c', ''])('refuses the invalid token %j', async (token) => {
    const res = await h.http().get('/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(['TOKEN_INVALID', 'UNAUTHENTICATED']).toContain(res.body.code);
  });

  it('refuses a token after its 15 minutes', async () => {
    const staff = await signIn('STAFF');
    advanceSeconds(15 * MINUTE - 1);
    await me(staff.access).expect(200);
    advanceSeconds(1);
    expect((await me(staff.access).expect(401)).body.code).toBe('TOKEN_INVALID');
  });

  it('refuses an unsigned token and one signed with another key', async () => {
    const staff = await signIn('STAFF');
    const claims = jwt.decode(staff.access) as Record<string, unknown>;
    const unsigned = jwt.sign({ ...claims, role: 'SUPER_ADMIN' }, '', { algorithm: 'none' });
    const otherKey = jwt.sign({ ...claims, role: 'SUPER_ADMIN' }, 'x'.repeat(40), {
      algorithm: 'HS256',
    });
    expect((await me(unsigned).expect(401)).body.code).toBe('TOKEN_INVALID');
    expect((await me(otherKey).expect(401)).body.code).toBe('TOKEN_INVALID');
  });

  it('refuses a switched-off account even with a token that has not expired', async () => {
    const staff = await signIn('STAFF');
    await h.db.query(`UPDATE "users" SET "active" = false WHERE "id" = $1`, [staff.id]);
    expect((await me(staff.access).expect(403)).body.code).toBe('ACCOUNT_INACTIVE');
  });
});

describe('POST /v1/auth/refresh: rotation and reuse detection', () => {
  it('rotates a mobile refresh token: new tokens, and the old one stops working', async () => {
    const agent = await signIn('AGENT');
    const first = await refreshByBody(agent.refresh).expect(200);
    const session = AuthSessionSchema.parse(first.body);
    remember(first);
    expect(session.refreshToken).not.toBe(agent.refresh);
    expect(session.user.role).toBe('AGENT');
    await me(session.accessToken).expect(200);

    const second = await refreshByBody(session.refreshToken!).expect(200);
    remember(second);
  });

  it('treats a rotated token used again as theft and ends the whole session', async () => {
    const subscriber = await signIn('SUBSCRIBER');
    const rotated = await refreshByBody(subscriber.refresh).expect(200);
    remember(rotated);

    expect((await refreshByBody(subscriber.refresh).expect(401)).body.code).toBe('TOKEN_INVALID');
    // The newest token, issued before the reuse, is revoked too.
    expect((await refreshByBody(rotated.body.refreshToken).expect(401)).body.code).toBe(
      'TOKEN_INVALID',
    );
  });

  it('rotates an admin refresh token through the cookie only', async () => {
    const admin = await signIn('SUPER_ADMIN');
    const res = await refreshByCookie(admin.refresh).expect(200);
    const next = refreshCookieFrom(res);
    remember(res, next);
    expect(res.body.refreshToken).toBeUndefined();
    expect(next).toBeDefined();
    expect(next).not.toBe(admin.refresh);
    await refreshByCookie(next!).expect(200);
  });

  it('refuses an admin token sent in a body (it leaked) and ends that session', async () => {
    const admin = await signIn('STAFF');
    await refreshByBody(admin.refresh).expect(401);
    await refreshByCookie(admin.refresh).expect(401);
  });

  it('refuses a mobile token sent as a cookie', async () => {
    const agent = await signIn('AGENT');
    await refreshByCookie(agent.refresh).expect(401);
  });

  it('lets exactly one of two simultaneous refreshes win, then ends the session', async () => {
    const agent = await signIn('AGENT');
    const results = await Promise.all([refreshByBody(agent.refresh), refreshByBody(agent.refresh)]);
    for (const res of results) remember(res);
    expect(results.map((res) => res.status).sort()).toEqual([200, 401]);

    const winner = results.find((res) => res.status === 200)!;
    await refreshByBody(winner.body.refreshToken).expect(401);
  });

  it('expires a mobile token after 30 days and an admin token after 7 days', async () => {
    const agent = await signIn('AGENT');
    const staff = await signIn('STAFF');
    advanceSeconds(7 * DAY);
    await refreshByCookie(staff.refresh).expect(401);
    advanceSeconds(23 * DAY);
    await refreshByBody(agent.refresh).expect(401);
  });

  it('slides: each refresh starts a fresh lifetime', async () => {
    const staff = await signIn('STAFF');
    advanceSeconds(6 * DAY);
    const res = await refreshByCookie(staff.refresh).expect(200);
    const next = refreshCookieFrom(res)!;
    remember(res, next);
    advanceSeconds(6 * DAY);
    remember(await refreshByCookie(next).expect(200));
  });

  it('refuses a missing or unknown token', async () => {
    expect((await h.http().post('/v1/auth/refresh').send({}).expect(401)).body.code).toBe(
      'UNAUTHENTICATED',
    );
    expect((await refreshByBody('x'.repeat(43)).expect(401)).body.code).toBe('TOKEN_INVALID');
  });

  it('refuses a switched-off account and ends its session', async () => {
    const agent = await signIn('AGENT');
    await h.db.query(`UPDATE "users" SET "active" = false WHERE "id" = $1`, [agent.id]);
    expect((await refreshByBody(agent.refresh).expect(403)).body.code).toBe('ACCOUNT_INACTIVE');
    await h.db.query(`UPDATE "users" SET "active" = true WHERE "id" = $1`, [agent.id]);
    await refreshByBody(agent.refresh).expect(401);
  });

  it('stores refresh tokens only as hashes', async () => {
    const agent = await signIn('AGENT');
    const { rows } = await h.db.query<{ token_hash: string }>(
      `SELECT "token_hash" FROM "refresh_tokens" WHERE "user_id" = $1`,
      [agent.id],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0]!.token_hash).not.toContain(agent.refresh);
  });
});

describe('POST /v1/auth/logout', () => {
  it('ends a mobile session', async () => {
    const agent = await signIn('AGENT');
    await h
      .http()
      .post('/v1/auth/logout')
      .set('Authorization', `Bearer ${agent.access}`)
      .send({ refreshToken: agent.refresh })
      .expect(204);
    await refreshByBody(agent.refresh).expect(401);
  });

  it('ends an admin session and clears the cookie', async () => {
    const staff = await signIn('STAFF');
    const res = await h
      .http()
      .post('/v1/auth/logout')
      .set('Authorization', `Bearer ${staff.access}`)
      .set('Cookie', `bookz_refresh=${staff.refresh}`)
      .send({})
      .expect(204);
    const cleared = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('bookz_refresh=;'),
    );
    expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
    await refreshByCookie(staff.refresh).expect(401);
  });

  it('needs an access token', async () => {
    await h.http().post('/v1/auth/logout').send({}).expect(401);
  });

  it("can't end someone else's session", async () => {
    const mine = await signIn('AGENT');
    const theirs = await signIn('AGENT');
    await h
      .http()
      .post('/v1/auth/logout')
      .set('Authorization', `Bearer ${mine.access}`)
      .send({ refreshToken: theirs.refresh })
      .expect(204);
    remember(await refreshByBody(theirs.refresh).expect(200));
  });
});

describe('POST /v1/auth/signup', () => {
  const signUp = (body: object) => h.http().post('/v1/auth/signup').send(body);

  it('creates a subscriber awaiting approval and signs them in', async () => {
    const email = `New.Reader-${++counter}@InterBooks.test`;
    const res = await signUp({ name: 'New Reader', email, password: PASSWORD }).expect(201);
    remember(res);

    const session = AuthSessionSchema.parse(res.body);
    expect(session.user).toMatchObject({ role: 'SUBSCRIBER', email: email.toLowerCase() });
    expect(session.refreshToken).toEqual(expect.any(String));

    const { rows } = await h.db.query<{ status: string }>(
      `SELECT "status" FROM "subscriber_profiles" WHERE "user_id" = $1`,
      [session.user.id],
    );
    expect(rows[0]?.status).toBe('PENDING_APPROVAL');
    remember(await login(email.toLowerCase()).expect(200));
  });

  it('refuses an email that already has an account, whatever its case', async () => {
    const staff = await account('STAFF');
    const res = await signUp({
      name: 'Copy',
      email: staff.email.toUpperCase(),
      password: PASSWORD,
    });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CONFLICT');
  });

  it.each([
    ['a password under 12 characters', { password: 'short-pass' }],
    ['a role in the body', { role: 'SUPER_ADMIN' }],
    ['a blank name', { name: '   ' }],
  ])('refuses %s', async (_label, change) => {
    const body = { name: 'Reader', email: newEmail('SUBSCRIBER'), password: PASSWORD, ...change };
    expect((await signUp(body).expect(400)).body.code).toBe('VALIDATION_FAILED');
  });
});

describe('secrets', () => {
  it('stores passwords only as argon2id hashes', async () => {
    const { rows } = await h.db.query<{ password_hash: string }>(
      `SELECT "password_hash" FROM "users" WHERE "password_hash" IS NOT NULL`,
    );
    expect(rows.length).toBeGreaterThan(10);
    for (const row of rows) expect(row.password_hash).toMatch(/^\$argon2id\$/);
  });

  it('never logs a password, token or hash', async () => {
    const hashes = await h.db.query<{ value: string }>(
      `SELECT "password_hash" AS "value" FROM "users" WHERE "password_hash" IS NOT NULL
       UNION ALL SELECT "token_hash" FROM "refresh_tokens"`,
    );
    expectNoSecretsLogged(h.logs, [...secrets, ...hashes.rows.map((row) => row.value)]);
    expect(secrets.size).toBeGreaterThan(20);
  });
});
