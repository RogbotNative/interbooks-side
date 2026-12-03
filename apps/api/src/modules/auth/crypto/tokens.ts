import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { OTP_CODE_LENGTH } from '../auth.constants';

/**
 * A new refresh or password-reset token: 256 random bits, base64url (43 characters). Only its
 * SHA-256 is stored; the token itself goes to the client once and is never logged.
 */
export function newOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

/** How refresh and reset tokens are stored. Enough for 256-bit random values (no salt needed). */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** A uniformly random code of `length` digits, leading zeros kept. */
export function newOtpCode(length: number = OTP_CODE_LENGTH): string {
  return randomInt(0, 10 ** length)
    .toString()
    .padStart(length, '0');
}

/**
 * How an OTP code is stored: keyed, and bound to its challenge. A 6-digit code has only a million
 * values, so a plain hash would fall to a lookup table; without the key it can't be checked.
 */
export function otpCodeHash(key: Buffer, challengeId: string, code: string): string {
  return createHmac('sha256', key).update(`${challengeId}:${code}`, 'utf8').digest('hex');
}

/** Constant-time comparison of two hex digests. */
export function hexDigestsEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}
