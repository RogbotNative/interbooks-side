import { ApiErrorSchema } from '@bookz/schemas';
import { IP_LIMITS } from '../auth.constants';
import { type Harness, startHarness, STARTUP_TIMEOUT_MS } from './support/harness';

/**
 * BKZ-10 integration: the per-IP limits on the auth routes, with the real (in-memory) throttler.
 * Its own app, so the other suites can run without limits.
 */
jest.setTimeout(STARTUP_TIMEOUT_MS);

let h: Harness;

beforeAll(async () => {
  h = await startHarness({ realThrottler: true });
});

afterAll(async () => {
  await h?.close();
});

it('limits OTP requests per IP, answering RATE_LIMITED in the envelope', async () => {
  const { limit } = IP_LIMITS.otpRequest;
  for (let i = 0; i < limit; i++) {
    // A different number each time, so only the IP limit can stop it.
    const phone = `+9190000${String(i).padStart(5, '0')}`;
    await h.http().post('/v1/auth/otp/request').send({ phone }).expect(202);
  }
  const res = await h
    .http()
    .post('/v1/auth/otp/request')
    .send({ phone: '+919000099999' })
    .expect(429);
  expect(ApiErrorSchema.parse(res.body)).toMatchObject({
    code: 'RATE_LIMITED',
    details: { reason: 'TOO_MANY_REQUESTS' },
  });
  expect(res.headers['retry-after']).toBeDefined();
});

it('limits sign-in attempts per IP across different accounts', async () => {
  const { limit } = IP_LIMITS.login;
  for (let i = 0; i < limit; i++) {
    await h
      .http()
      .post('/v1/auth/login')
      .send({ email: `spray-${i}@interbooks.test`, password: 'guess' })
      .expect(401);
  }
  const res = await h
    .http()
    .post('/v1/auth/login')
    .send({ email: 'spray-last@interbooks.test', password: 'guess' })
    .expect(429);
  expect(res.body.code).toBe('RATE_LIMITED');
});

it('counts each route separately: refresh still answers after the sign-in limit', async () => {
  await h
    .http()
    .post('/v1/auth/refresh')
    .send({ refreshToken: 'x'.repeat(43) })
    .expect(401);
});
