import { AuthSessionSchema, OtpChallengeSchema } from '@bookz/schemas';
import {
  advanceSeconds,
  expectNoSecretsLogged,
  fakeDateOnly,
  type Harness,
  startHarness,
  STARTUP_TIMEOUT_MS,
} from './support/harness';

/** BKZ-10 integration: mobile OTP sign-in, its limits and the dev SMS adapter. */
jest.setTimeout(STARTUP_TIMEOUT_MS);

let h: Harness;
const secrets = new Set<string>();
let counter = 0;

beforeAll(async () => {
  h = await startHarness();
});

afterAll(async () => {
  await h?.close();
});

beforeEach(() => fakeDateOnly());
afterEach(() => jest.useRealTimers());

/** A fresh, valid Indian mobile number per test. */
const newPhone = () => `+9198765${String(++counter).padStart(5, '0')}`;

const requestOtp = (phone: string) => h.http().post('/v1/auth/otp/request').send({ phone });
const verifyOtp = (challengeId: string, code: string) =>
  h.http().post('/v1/auth/otp/verify').send({ challengeId, code });

/** Asks for a code and reads it from the dev adapter's outbox. */
async function challengeFor(phone: string) {
  const res = await requestOtp(phone).expect(202);
  const challenge = OtpChallengeSchema.parse(res.body);
  const code = h.sms.lastCodeFor(phone)!;
  secrets.add(code);
  return { challenge, code };
}

/** A 6-digit code that differs from `code`. */
const wrongCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

describe('POST /v1/auth/otp/request', () => {
  it('sends a 6-digit code and answers with the timings, never the code', async () => {
    const phone = newPhone();
    const res = await requestOtp(phone).expect(202);
    const challenge = OtpChallengeSchema.parse(res.body);
    const code = h.sms.lastCodeFor(phone)!;
    secrets.add(code);

    expect(code).toMatch(/^\d{6}$/);
    expect(JSON.stringify(res.body)).not.toContain(code);
    expect(challenge).toMatchObject({ resendsLeft: 3, codeLength: 6 });
    expect(new Date(challenge.expiresAt).getTime() - Date.now()).toBe(5 * 60 * 1000);
    expect(new Date(challenge.resendAvailableAt).getTime() - Date.now()).toBe(30 * 1000);
  });

  it('stores only a keyed hash of the code', async () => {
    const phone = newPhone();
    const { challenge, code } = await challengeFor(phone);
    const { rows } = await h.db.query<{ code_hash: string }>(
      `SELECT "code_hash" FROM "otp_challenges" WHERE "id" = $1`,
      [challenge.challengeId],
    );
    expect(rows[0]!.code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0]!.code_hash).not.toContain(code);
    secrets.add(rows[0]!.code_hash);
  });

  it('refuses a resend within 30 seconds (cooldown)', async () => {
    const phone = newPhone();
    await challengeFor(phone);
    advanceSeconds(29);
    const res = await requestOtp(phone).expect(429);
    expect(res.body).toMatchObject({
      code: 'RATE_LIMITED',
      details: { reason: 'COOLDOWN', retryAfterSeconds: 1 },
    });
    expect(res.headers['retry-after']).toBe('1');
  });

  it('resends on the same challenge with a new code; the old code stops working', async () => {
    const phone = newPhone();
    const first = await challengeFor(phone);
    advanceSeconds(30);
    const second = await challengeFor(phone);

    expect(second.challenge.challengeId).toBe(first.challenge.challengeId);
    expect(second.challenge.resendsLeft).toBe(2);
    if (second.code !== first.code) {
      await verifyOtp(first.challenge.challengeId, first.code).expect(401);
    }
    const res = await verifyOtp(second.challenge.challengeId, second.code).expect(200);
    secrets.add(res.body.accessToken);
    secrets.add(res.body.refreshToken);
  });

  it('allows 3 resends, then refuses a 4th until the code expires', async () => {
    const phone = newPhone();
    await challengeFor(phone);
    for (let i = 1; i <= 3; i++) {
      advanceSeconds(30);
      expect((await challengeFor(phone)).challenge.resendsLeft).toBe(3 - i);
    }
    advanceSeconds(30);
    const refused = await requestOtp(phone).expect(429);
    expect(refused.body.details).toMatchObject({ reason: 'RESEND_LIMIT' });

    // Once the last code expires, a new challenge can start.
    advanceSeconds(5 * 60);
    const fresh = await challengeFor(phone);
    expect(fresh.challenge.resendsLeft).toBe(3);
  });

  it('allows 5 new challenges per number per hour', async () => {
    const phone = newPhone();
    for (let i = 0; i < 5; i++) {
      await challengeFor(phone);
      advanceSeconds(5 * 60); // let each one expire
    }
    const refused = await requestOtp(phone).expect(429);
    expect(refused.body.details).toMatchObject({ reason: 'PHONE_LIMIT' });

    advanceSeconds(60 * 60);
    await challengeFor(phone);
  });

  it.each(['9876543210', '+919876', '+915876543210', '+14155550100'])(
    'refuses the badly formed number %s',
    async (phone) => {
      expect((await requestOtp(phone).expect(400)).body.code).toBe('VALIDATION_FAILED');
    },
  );
});

describe('POST /v1/auth/otp/verify', () => {
  it('turns a new number into a subscriber awaiting approval, signed in on mobile', async () => {
    const phone = newPhone();
    const { challenge, code } = await challengeFor(phone);
    const res = await verifyOtp(challenge.challengeId, code).expect(200);
    const session = AuthSessionSchema.parse(res.body);
    secrets.add(session.accessToken);
    secrets.add(session.refreshToken!);

    expect(session.user).toMatchObject({ role: 'SUBSCRIBER', phone, name: null, email: null });
    expect(session.refreshToken).toEqual(expect.any(String));
    const { rows } = await h.db.query<{ status: string }>(
      `SELECT "status" FROM "subscriber_profiles" WHERE "user_id" = $1`,
      [session.user.id],
    );
    expect(rows[0]?.status).toBe('PENDING_APPROVAL');
  });

  it('signs a known agent in as the agent', async () => {
    const phone = newPhone();
    const id = await h.createUser({ role: 'AGENT', phone });
    const { challenge, code } = await challengeFor(phone);
    const res = await verifyOtp(challenge.challengeId, code).expect(200);
    secrets.add(res.body.accessToken);
    secrets.add(res.body.refreshToken);
    expect(res.body.user).toMatchObject({ id, role: 'AGENT' });
  });

  it('refuses a wrong code', async () => {
    const { challenge, code } = await challengeFor(newPhone());
    expect((await verifyOtp(challenge.challengeId, wrongCode(code)).expect(401)).body.code).toBe(
      'OTP_INVALID',
    );
  });

  it('refuses the right code after 5 minutes', async () => {
    const { challenge, code } = await challengeFor(newPhone());
    advanceSeconds(5 * 60);
    expect((await verifyOtp(challenge.challengeId, code).expect(401)).body.code).toBe(
      'OTP_EXPIRED',
    );
  });

  it('stops accepting codes after 5 wrong ones, even the right one', async () => {
    const { challenge, code } = await challengeFor(newPhone());
    for (let i = 0; i < 5; i++) {
      await verifyOtp(challenge.challengeId, wrongCode(code)).expect(401);
    }
    const res = await verifyOtp(challenge.challengeId, code).expect(429);
    expect(res.body.details).toMatchObject({ reason: 'TOO_MANY_ATTEMPTS' });
  });

  it('uses a code once', async () => {
    const { challenge, code } = await challengeFor(newPhone());
    const first = await verifyOtp(challenge.challengeId, code).expect(200);
    secrets.add(first.body.accessToken);
    secrets.add(first.body.refreshToken);
    expect((await verifyOtp(challenge.challengeId, code).expect(401)).body.code).toBe(
      'OTP_INVALID',
    );
  });

  it('refuses an unknown challenge', async () => {
    const res = await verifyOtp('0b8f2f6e-5d1c-4f7a-9a3b-2c1d0e9f8a7b', '123456').expect(401);
    expect(res.body.code).toBe('OTP_INVALID');
  });

  it('sends admin roles to the web sign-in instead', async () => {
    const phone = newPhone();
    await h.createUser({ role: 'STAFF', phone, email: `staff-otp-${counter}@interbooks.test` });
    const { challenge, code } = await challengeFor(phone);
    expect((await verifyOtp(challenge.challengeId, code).expect(403)).body.code).toBe('FORBIDDEN');
  });

  it('refuses a switched-off account', async () => {
    const phone = newPhone();
    await h.createUser({ role: 'AGENT', phone, active: false });
    const { challenge, code } = await challengeFor(phone);
    expect((await verifyOtp(challenge.challengeId, code).expect(403)).body.code).toBe(
      'ACCOUNT_INACTIVE',
    );
  });

  it.each([
    ['a 5-digit code', '12345'],
    ['letters', '12a456'],
  ])('refuses %s as invalid input', async (_label, code) => {
    const { challenge } = await challengeFor(newPhone());
    expect((await verifyOtp(challenge.challengeId, code).expect(400)).body.code).toBe(
      'VALIDATION_FAILED',
    );
  });

  it('creates one account when two first sign-ins for a new number race', async () => {
    const phone = newPhone();
    const first = await challengeFor(phone);
    // A second live challenge for the same number (as two quick requests could leave).
    advanceSeconds(5 * 60);
    const second = await challengeFor(phone);
    advanceSeconds(-5 * 60);
    const results = await Promise.all([
      verifyOtp(first.challenge.challengeId, first.code),
      verifyOtp(second.challenge.challengeId, second.code),
    ]);
    for (const res of results) {
      if (res.body.accessToken) secrets.add(res.body.accessToken);
      if (res.body.refreshToken) secrets.add(res.body.refreshToken);
    }
    const { rows } = await h.db.query(`SELECT 1 FROM "users" WHERE "phone" = $1`, [phone]);
    expect(rows).toHaveLength(1);
    expect(results.some((res) => res.status === 200)).toBe(true);
  });
});

describe('secrets', () => {
  it('never logs a code, a full phone number, a token or a hash', async () => {
    const hashes = await h.db.query<{ value: string }>(
      `SELECT "code_hash" AS "value" FROM "otp_challenges"
       UNION ALL SELECT "token_hash" FROM "refresh_tokens"`,
    );
    expectNoSecretsLogged(h.logs, [...secrets, ...hashes.rows.map((row) => row.value)]);
    expect(h.logs.join('\n')).not.toMatch(/\+91\d{10}/);
    expect(h.logs.some((line) => line.includes('******'))).toBe(true);
    expect(secrets.size).toBeGreaterThan(10);
  });
});
