import type { ApiErrorBody, ErrorCode } from '@bookz/schemas';
import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Every auth failure, in the `{ code, message, details? }` envelope with a stable code
 * (ARCHITECTURE.md §3). Messages are fit to show as they are and never contain a password, code,
 * token or hash. `details.retryAfterSeconds` also becomes a Retry-After header.
 */
export function authError(
  status: HttpStatus,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): HttpException {
  const body: ApiErrorBody = details ? { code, message, details } : { code, message };
  return new HttpException(body, status);
}

/** Why a 429 RATE_LIMITED happened, in `details.reason`, so the app can say what to do. */
export type RateLimitReason =
  'COOLDOWN' | 'RESEND_LIMIT' | 'TOO_MANY_ATTEMPTS' | 'PHONE_LIMIT' | 'TOO_MANY_REQUESTS';

export const AuthErrors = {
  invalidCredentials: () =>
    authError(HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS', 'Wrong email or password.'),

  accountLocked: (retryAfterSeconds: number) =>
    authError(
      HttpStatus.TOO_MANY_REQUESTS,
      'ACCOUNT_LOCKED',
      'Too many wrong passwords. Try again in 15 minutes, or reset your password.',
      { retryAfterSeconds },
    ),

  accountInactive: () =>
    authError(
      HttpStatus.FORBIDDEN,
      'ACCOUNT_INACTIVE',
      'This account is switched off. Contact InterBooks Café support.',
    ),

  /** No token at all where one is needed. */
  unauthenticated: () => authError(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Please sign in.'),

  /** A token that is expired, revoked, reused, tampered with or unknown. Deliberately vague. */
  tokenInvalid: (message = 'Your session has ended. Please sign in again.') =>
    authError(HttpStatus.UNAUTHORIZED, 'TOKEN_INVALID', message),

  resetLinkInvalid: () =>
    authError(
      HttpStatus.UNAUTHORIZED,
      'TOKEN_INVALID',
      'This reset link has expired or was already used. Ask for a new one.',
    ),

  otpInvalid: () =>
    authError(
      HttpStatus.UNAUTHORIZED,
      'OTP_INVALID',
      'That code is wrong. Check the SMS and try again.',
    ),

  otpExpired: () =>
    authError(HttpStatus.UNAUTHORIZED, 'OTP_EXPIRED', 'That code has expired. Ask for a new one.'),

  rateLimited: (reason: RateLimitReason, retryAfterSeconds: number, message: string) =>
    authError(HttpStatus.TOO_MANY_REQUESTS, 'RATE_LIMITED', message, {
      reason,
      retryAfterSeconds,
    }),

  /** Admin roles sign in on the admin web with email and password, never by OTP. */
  useAdminSignIn: () =>
    authError(
      HttpStatus.FORBIDDEN,
      'FORBIDDEN',
      'Staff accounts sign in on the InterBooks Café admin website.',
    ),

  emailTaken: () =>
    authError(HttpStatus.CONFLICT, 'CONFLICT', 'An account with this email already exists.'),
};
