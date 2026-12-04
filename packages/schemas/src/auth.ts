import { z } from 'zod';
import { EmailSchema, IndianMobileSchema, IsoDateTimeSchema, UuidSchema } from './common.js';
import { RoleSchema } from './roles.js';

/**
 * Auth contract (BKZ-10 implements it). Access tokens last 15 minutes; refresh tokens rotate.
 * Admin web keeps the refresh token in an httpOnly cookie, so it never appears in a body there;
 * the mobile app sends and receives it in the body and keeps it in secure storage.
 */

/** The signed-in account: who, and with which role. */
export const MeSchema = z
  .strictObject({
    id: UuidSchema,
    /** null for a subscriber who signed up by OTP and hasn't done the profile step yet. */
    name: z.string().min(1).nullable(),
    /** Subscribers who signed up with mobile OTP may have no email. */
    email: EmailSchema.nullable(),
    phone: IndianMobileSchema.nullable(),
    role: RoleSchema,
  })
  .meta({ id: 'Me', description: 'The signed-in account' });
export type Me = z.infer<typeof MeSchema>;

export const LoginRequestSchema = z
  .strictObject({
    email: EmailSchema,
    /** No policy check on sign-in: only on setting a password. */
    password: z.string().min(1).max(128),
  })
  .meta({ id: 'LoginRequest' });
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthSessionSchema = z
  .strictObject({
    accessToken: z.string().min(1),
    accessTokenExpiresAt: IsoDateTimeSchema,
    /** Mobile only. Admin web receives it as an httpOnly cookie instead. */
    refreshToken: z.string().min(1).optional(),
    user: MeSchema,
  })
  .meta({ id: 'AuthSession', description: 'Tokens and account after sign-in or refresh' });
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const RefreshRequestSchema = z
  .strictObject({
    /** Mobile only. Admin web sends the httpOnly cookie and an empty body. */
    refreshToken: z.string().min(1).optional(),
  })
  .meta({ id: 'RefreshRequest' });
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;

export const LogoutRequestSchema = z
  .strictObject({ refreshToken: z.string().min(1).optional() })
  .meta({ id: 'LogoutRequest' });
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

/** Minimum length for a new password. */
// TODO(BKZ-10): confirm the password policy when auth lands.
export const PASSWORD_MIN_LENGTH = 12;

/* Mobile OTP (BKZ-10, DECISION-13) ------------------------------------------------------------ */

/** Sends a one-time code by SMS (the auth-only channel, hard rule 7). */
export const OtpRequestSchema = z
  .strictObject({ phone: IndianMobileSchema })
  .meta({ id: 'OtpRequest' });
export type OtpRequest = z.infer<typeof OtpRequestSchema>;

/**
 * The timings come from the API, so the app hard-codes none of them (validity, resend cooldown,
 * resends left are BKZ-10's settings). The code itself is never in any response.
 */
export const OtpChallengeSchema = z
  .strictObject({
    challengeId: UuidSchema,
    expiresAt: IsoDateTimeSchema,
    resendAvailableAt: IsoDateTimeSchema,
    resendsLeft: z.int().min(0),
    codeLength: z.literal(6),
  })
  .meta({ id: 'OtpChallenge' });
export type OtpChallenge = z.infer<typeof OtpChallengeSchema>;

/** A new phone number signs up as a SUBSCRIBER in PENDING_APPROVAL; a known one signs in. */
export const OtpVerifySchema = z
  .strictObject({
    challengeId: UuidSchema,
    code: z.string().regex(/^\d{6}$/, 'Use the 6-digit code from the SMS'),
  })
  .meta({ id: 'OtpVerify' });
export type OtpVerify = z.infer<typeof OtpVerifySchema>;

/**
 * Why sign-in answered 429 `RATE_LIMITED`, in the error's `details.reason`, so the app can say what
 * to do; `details.retryAfterSeconds` (and the Retry-After header) says how long to wait.
 * - COOLDOWN: a new code was asked for too soon after the last one
 * - RESEND_LIMIT: the code was resent as often as allowed; use it, or wait until it expires
 * - TOO_MANY_ATTEMPTS: too many wrong codes; ask for a new one
 * - PHONE_LIMIT: too many codes for this number this hour
 * - TOO_MANY_REQUESTS: too many requests from this network
 */
export const RateLimitReasonSchema = z
  .enum(['COOLDOWN', 'RESEND_LIMIT', 'TOO_MANY_ATTEMPTS', 'PHONE_LIMIT', 'TOO_MANY_REQUESTS'])
  .meta({ id: 'RateLimitReason', description: 'Why a RATE_LIMITED error happened' });
export type RateLimitReason = z.infer<typeof RateLimitReasonSchema>;

/** Email sign-up for subscribers (PRODUCT.md §5). Staff and agents are created by admins. */
export const EmailSignUpSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(120),
    email: EmailSchema,
    password: z.string().min(PASSWORD_MIN_LENGTH).max(128),
  })
  .meta({ id: 'EmailSignUp' });
export type EmailSignUp = z.infer<typeof EmailSignUpSchema>;

/** Always answered with 202, whether or not the email exists (no account enumeration). */
export const PasswordResetRequestSchema = z
  .strictObject({ email: EmailSchema })
  .meta({ id: 'PasswordResetRequest' });
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

export const PasswordResetConfirmSchema = z
  .strictObject({
    /** The single-use token from the emailed link (valid 30 minutes). */
    token: z.string().min(32).max(512),
    newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(128),
  })
  .meta({ id: 'PasswordResetConfirm' });
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;
