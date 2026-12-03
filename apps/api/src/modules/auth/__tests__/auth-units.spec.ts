import { ApiErrorSchema } from '@bookz/schemas';
import { HttpException, Logger, NotFoundException } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { ZodSerializationException, ZodValidationException } from 'nestjs-zod';
import { z } from 'zod';
import { DevEmailSender, maskEmail } from '../adapters/email-sender';
import { DevSmsSender, maskPhone } from '../adapters/sms-sender';
import { AuthErrors } from '../auth.errors';
import { AuthExceptionFilter } from '../auth-exception.filter';
import { readRefreshCookie, refreshCookieOptions, REFRESH_COOKIE_PATH } from '../refresh-cookie';
import { transportFor } from '../session.service';

describe('AuthExceptionFilter', () => {
  const filter = new AuthExceptionFilter();
  let logged: string[];

  beforeEach(() => {
    logged = [];
    jest.spyOn(Logger.prototype, 'error').mockImplementation((message: unknown) => {
      logged.push(String(message));
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('passes envelope errors through unchanged', () => {
    const { status, body } = filter.toEnvelope(AuthErrors.accountLocked(900));
    expect(status).toBe(429);
    expect(body).toEqual({
      code: 'ACCOUNT_LOCKED',
      message: expect.any(String),
      details: { retryAfterSeconds: 900 },
    });
  });

  it('lists validation issues by path and message, never the value sent', () => {
    const schema = z.strictObject({ password: z.string().max(5), code: z.string().regex(/^\d+$/) });
    const result = schema.safeParse({ password: 'hunter2-secret', code: 'abc', extra: 'x' });
    const { status, body } = filter.toEnvelope(new ZodValidationException(result.error));

    expect(status).toBe(400);
    expect(ApiErrorSchema.parse(body).code).toBe('VALIDATION_FAILED');
    const text = JSON.stringify(body);
    expect(text).toContain('"path":"password"');
    expect(text).toContain('"path":"code"');
    expect(text).not.toContain('hunter2');
  });

  it('turns the throttler’s error into RATE_LIMITED', () => {
    const { status, body } = filter.toEnvelope(new ThrottlerException());
    expect(status).toBe(429);
    expect(body).toMatchObject({ code: 'RATE_LIMITED', details: { reason: 'TOO_MANY_REQUESTS' } });
  });

  it('gives other HTTP errors a generic code for their status', () => {
    expect(filter.toEnvelope(new NotFoundException('secret detail')).body).toEqual({
      code: 'NOT_FOUND',
      message: 'Not found.',
    });
    expect(filter.toEnvelope(new HttpException('teapot', 418)).body.code).toBe('VALIDATION_FAILED');
  });

  it('hides unexpected errors as INTERNAL and logs only their class and code', () => {
    const error = Object.assign(new Error('insert failed for hash $argon2id$v=19$secret'), {
      code: 'P2010',
    });
    const { status, body } = filter.toEnvelope(error);
    expect(status).toBe(500);
    expect(body).toEqual({ code: 'INTERNAL', message: expect.any(String) });
    expect(logged).toEqual(['Unexpected Error (P2010) in an auth route']);
  });

  it('treats a response that failed its own schema as INTERNAL', () => {
    const { status, body } = filter.toEnvelope(new ZodSerializationException(new Error('x')));
    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL');
  });
});

describe('refresh cookie', () => {
  it('is httpOnly, SameSite=Strict, sent only to /v1/auth, and Secure when asked', () => {
    expect(REFRESH_COOKIE_PATH).toBe('/v1/auth');
    expect(refreshCookieOptions(true)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/v1/auth',
    });
    expect(refreshCookieOptions(false).secure).toBe(false);
  });

  it('reads the token from the Cookie header, ignoring other cookies', () => {
    const req = (cookie?: string) => ({ headers: cookie ? { cookie } : {} }) as never;
    expect(readRefreshCookie(req('a=1; bookz_refresh=abc; b=2'))).toBe('abc');
    expect(readRefreshCookie(req('a=1'))).toBeUndefined();
    expect(readRefreshCookie(req('bookz_refresh='))).toBeUndefined();
    expect(readRefreshCookie(req())).toBeUndefined();
  });
});

describe('refresh token transport by role (ARCHITECTURE.md §3)', () => {
  it.each([
    ['SUPER_ADMIN', 'cookie'],
    ['STAFF', 'cookie'],
    ['SUBSCRIBER', 'body'],
    ['AGENT', 'body'],
  ] as const)('sends a %s token by %s', (role, transport) => {
    expect(transportFor(role)).toBe(transport);
  });
});

describe('dev adapters (DECISION-13 pending)', () => {
  let lines: string[];

  beforeEach(() => {
    lines = [];
    jest.spyOn(Logger.prototype, 'log').mockImplementation((message: unknown) => {
      lines.push(String(message));
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('masks phone numbers and emails', () => {
    expect(maskPhone('+919876543210')).toBe('+91******3210');
    expect(maskPhone('123')).toBe('******');
    expect(maskEmail('admin@interbooks.test')).toBe('a***@interbooks.test');
    expect(maskEmail('nope')).toBe('***');
  });

  it('keeps the SMS code for tests but never logs it or the full number', async () => {
    const sms = new DevSmsSender();
    await sms.sendOtp('+919876543210', '042137');
    expect(sms.lastCodeFor('+919876543210')).toBe('042137');
    expect(lines.join('\n')).not.toContain('042137');
    expect(lines.join('\n')).not.toContain('9876543210');
    expect(lines.join('\n')).toContain('+91******3210');
  });

  it('keeps the reset link for tests but never logs it or the full address', async () => {
    const email = new DevEmailSender();
    const link = 'https://admin.bookz.example/reset-password#token=supersecrettoken';
    await email.sendPasswordReset({
      to: 'admin@interbooks.test',
      name: null,
      link,
      expiresAt: new Date(),
    });
    expect(email.lastEmailTo('admin@interbooks.test')?.link).toBe(link);
    expect(lines.join('\n')).not.toContain('supersecrettoken');
    expect(lines.join('\n')).not.toContain('admin@interbooks.test');
  });

  it('keeps only the last few messages', async () => {
    const sms = new DevSmsSender();
    for (let i = 0; i < DevSmsSender.OUTBOX_SIZE + 5; i++) {
      await sms.sendOtp(`+9198765${String(i).padStart(5, '0')}`, '000000');
    }
    expect(sms.sent).toHaveLength(DevSmsSender.OUTBOX_SIZE);
  });
});
