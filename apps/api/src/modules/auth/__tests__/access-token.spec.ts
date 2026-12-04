import jwt from 'jsonwebtoken';
import { AccessTokenService } from '../access-token.service';
import {
  ACCESS_TOKEN_AUDIENCE,
  ACCESS_TOKEN_ISSUER,
  ACCESS_TOKEN_TTL_SECONDS,
} from '../auth.constants';
import { SystemClock } from '../clock';
import { AuthKeys } from '../crypto/secrets';

const USER = { id: '6f1f5c2e-8d3a-4b7e-9c1d-2a3b4c5d6e7f', role: 'STAFF' } as const;
const NOW = new Date('2026-12-03T10:00:00.000Z');

describe('AccessTokenService', () => {
  const keys = AuthKeys.fromSecret('s'.repeat(40));
  const service = new AccessTokenService(keys, new SystemClock());
  const now = () => Math.floor(Date.now() / 1000);
  const sign = (
    payload: object,
    key: Buffer | string = keys.accessToken,
    options: jwt.SignOptions = {},
  ) =>
    jwt.sign(payload, key, {
      algorithm: 'HS256',
      issuer: ACCESS_TOKEN_ISSUER,
      audience: ACCESS_TOKEN_AUDIENCE,
      ...options,
    });
  const valid = () => ({
    sub: USER.id,
    role: USER.role,
    typ: 'access',
    iat: now(),
    exp: now() + 60,
  });

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('issues a 15-minute token that carries the user id and role', () => {
    const { token, expiresAt } = service.issue(USER);
    expect(expiresAt.toISOString()).toBe(
      new Date(NOW.getTime() + ACCESS_TOKEN_TTL_SECONDS * 1000).toISOString(),
    );
    expect(service.verify(token)).toEqual({ userId: USER.id, role: USER.role });
    expect(jwt.decode(token, { complete: true })?.header.alg).toBe('HS256');
  });

  it('accepts the token until the last second and refuses it after 15 minutes', () => {
    const { token } = service.issue(USER);
    jest.setSystemTime(NOW.getTime() + (ACCESS_TOKEN_TTL_SECONDS - 1) * 1000);
    expect(service.verify(token)).not.toBeNull();
    jest.setSystemTime(NOW.getTime() + ACCESS_TOKEN_TTL_SECONDS * 1000);
    expect(service.verify(token)).toBeNull();
  });

  it('refuses a token signed with another key', () => {
    expect(
      service.verify(sign(valid(), AuthKeys.fromSecret('t'.repeat(40)).accessToken)),
    ).toBeNull();
  });

  it('refuses an unsigned (alg: none) token', () => {
    const unsigned = jwt.sign(valid(), '', {
      algorithm: 'none',
      issuer: ACCESS_TOKEN_ISSUER,
      audience: ACCESS_TOKEN_AUDIENCE,
    });
    expect(service.verify(unsigned)).toBeNull();
  });

  it('refuses a token whose payload was changed (role raised to SUPER_ADMIN)', () => {
    const [header, , signature] = service.issue(USER).token.split('.');
    const forged = Buffer.from(
      JSON.stringify({
        ...valid(),
        role: 'SUPER_ADMIN',
        iss: ACCESS_TOKEN_ISSUER,
        aud: ACCESS_TOKEN_AUDIENCE,
      }),
    ).toString('base64url');
    expect(service.verify(`${header}.${forged}.${signature}`)).toBeNull();
  });

  it.each([
    ['another issuer', { issuer: 'someone-else' }],
    ['another audience', { audience: 'someone-else' }],
  ])('refuses a token from %s', (_label, options) => {
    expect(service.verify(sign(valid(), keys.accessToken, options))).toBeNull();
  });

  it.each([
    ['no role', { role: undefined }],
    ['an unknown role', { role: 'ROOT' }],
    ['a refresh-type token', { typ: 'refresh' }],
    ['a subject that is not a UUID', { sub: 'admin' }],
  ])('refuses a token with %s', (_label, change) => {
    expect(service.verify(sign({ ...valid(), ...change }))).toBeNull();
  });

  it('refuses a token with no expiry (it would never run out)', () => {
    const { exp: _exp, ...noExpiry } = valid();
    expect(service.verify(sign(noExpiry))).toBeNull();
  });

  it.each(['', 'garbage', 'a.b.c', 'Bearer x'])('refuses %j', (token) => {
    expect(service.verify(token)).toBeNull();
  });
});
