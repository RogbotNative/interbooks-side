import { ARGON2_OPTIONS, PasswordHasher } from '../crypto/password-hasher';
import { AuthKeys } from '../crypto/secrets';
import {
  hexDigestsEqual,
  newOpaqueToken,
  newOtpCode,
  otpCodeHash,
  sha256Hex,
} from '../crypto/tokens';

describe('PasswordHasher (argon2id)', () => {
  const hasher = new PasswordHasher();

  it('hashes with argon2id at the OWASP parameters, salted per hash', async () => {
    const a = await hasher.hash('correct horse battery');
    const b = await hasher.hash('correct horse battery');
    const { memoryCost: m, timeCost: t, parallelism: p } = ARGON2_OPTIONS;
    expect(a).toMatch(new RegExp(`^\\$argon2id\\$v=19\\$m=${m},t=${t},p=${p}\\$`));
    expect(a).not.toEqual(b);
    expect(a).not.toContain('correct horse battery');
  });

  it('verifies the right password and refuses a wrong one', async () => {
    const stored = await hasher.hash('correct horse battery');
    await expect(hasher.verify(stored, 'correct horse battery')).resolves.toBe(true);
    await expect(hasher.verify(stored, 'correct horse batterY')).resolves.toBe(false);
    await expect(hasher.verify(stored, '')).resolves.toBe(false);
  });

  it('answers false, never throws, for a stored value that is not a hash', async () => {
    await expect(hasher.verify('not-a-hash', 'anything')).resolves.toBe(false);
    await expect(hasher.verify('', 'anything')).resolves.toBe(false);
  });

  it('can do a dummy check for unknown accounts (same work, no answer)', async () => {
    await expect(hasher.verifyAgainstDummy('whatever')).resolves.toBeUndefined();
  });
});

describe('AuthKeys', () => {
  const secret = 'a'.repeat(40);

  it('derives a different key per purpose', () => {
    const keys = AuthKeys.fromSecret(secret);
    expect(keys.accessToken).toHaveLength(32);
    expect(keys.otp).toHaveLength(32);
    expect(keys.accessToken.equals(keys.otp)).toBe(false);
    expect(keys.accessToken.toString('utf8')).not.toContain(secret);
  });

  it('is stable for one secret and different for another', () => {
    expect(
      AuthKeys.fromSecret(secret).accessToken.equals(AuthKeys.fromSecret(secret).accessToken),
    ).toBe(true);
    expect(
      AuthKeys.fromSecret(secret).accessToken.equals(
        AuthKeys.fromSecret('b'.repeat(40)).accessToken,
      ),
    ).toBe(false);
  });

  it('makes random per-process keys when AUTH_SECRET is not set (dev and tests only)', () => {
    const a = AuthKeys.fromEnv({});
    const b = AuthKeys.fromEnv({});
    expect(a.ephemeral).toBe(true);
    expect(a.accessToken.equals(b.accessToken)).toBe(false);
    expect(AuthKeys.fromEnv({ AUTH_SECRET: secret }).ephemeral).toBe(false);
  });
});

describe('token helpers', () => {
  it('makes 256-bit url-safe opaque tokens that never repeat', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => newOpaqueToken()));
    expect(tokens.size).toBe(200);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('stores tokens as a SHA-256 hex digest', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('makes 6-digit codes, keeping leading zeros', () => {
    const codes = Array.from({ length: 3000 }, () => newOtpCode());
    for (const code of codes) expect(code).toMatch(/^\d{6}$/);
    expect(newOtpCode(2)).toMatch(/^\d{2}$/);
    // With 3000 draws, some code below 100000 is near certain (p of none ≈ 0.9^3000).
    expect(codes.some((code) => code.startsWith('0'))).toBe(true);
  });

  it('binds an OTP hash to its key, its challenge and its code', () => {
    const key = AuthKeys.fromSecret('k'.repeat(40)).otp;
    const other = AuthKeys.fromSecret('o'.repeat(40)).otp;
    const base = otpCodeHash(key, 'challenge-1', '123456');
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(base).not.toContain('123456');
    expect(otpCodeHash(key, 'challenge-1', '123456')).toBe(base);
    expect(otpCodeHash(other, 'challenge-1', '123456')).not.toBe(base);
    expect(otpCodeHash(key, 'challenge-2', '123456')).not.toBe(base);
    expect(otpCodeHash(key, 'challenge-1', '123457')).not.toBe(base);
  });

  it('compares digests safely', () => {
    const digest = sha256Hex('x');
    expect(hexDigestsEqual(digest, sha256Hex('x'))).toBe(true);
    expect(hexDigestsEqual(digest, sha256Hex('y'))).toBe(false);
    expect(hexDigestsEqual(digest, digest.slice(0, 10))).toBe(false);
    expect(hexDigestsEqual('', '')).toBe(false);
  });
});
