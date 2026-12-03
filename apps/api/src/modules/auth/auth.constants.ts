/**
 * Every auth timing and limit in one place (BKZ-10). The card fixes the access token, lockout, OTP
 * and reset-link numbers; Mohith chose the refresh lifetimes on 2026-12-03. The rest are engineering
 * defaults, marked "default", for his re-read.
 */

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Access tokens (JWT) last 15 minutes. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * MINUTE;
export const ACCESS_TOKEN_ISSUER = 'bookz-api';
export const ACCESS_TOKEN_AUDIENCE = 'bookz';

/**
 * Refresh tokens rotate on every use and each new one gets a fresh lifetime (sliding). Admin web
 * sessions end after a week without use, mobile ones after a month (Mohith, 2026-12-03).
 */
export const REFRESH_TOKEN_TTL_SECONDS = { cookie: 7 * DAY, body: 30 * DAY } as const;

/** Five wrong passwords in a row lock the account for 15 minutes. */
export const LOCKOUT_MAX_FAILURES = 5;
export const LOCKOUT_SECONDS = 15 * MINUTE;

/** Mobile OTP: 6 digits, valid 5 minutes, 3 resends, 30 seconds apart. */
export const OTP_CODE_LENGTH = 6;
export const OTP_TTL_SECONDS = 5 * MINUTE;
export const OTP_MAX_RESENDS = 3;
export const OTP_RESEND_COOLDOWN_SECONDS = 30;
/** Default: wrong codes allowed per challenge before it stops accepting any. */
export const OTP_MAX_VERIFY_ATTEMPTS = 5;
/** Default: new challenges per phone number per rolling hour (resends don't count). */
export const OTP_MAX_CHALLENGES_PER_HOUR = 5;
export const OTP_CHALLENGE_WINDOW_SECONDS = HOUR;

/** Password-reset links are single-use and valid 30 minutes. */
export const PASSWORD_RESET_TTL_SECONDS = 30 * MINUTE;
/** Default: at most one reset email per account per minute; extra requests send nothing. */
export const PASSWORD_RESET_MIN_INTERVAL_SECONDS = MINUTE;

/**
 * Default per-IP limits for the auth routes (in-memory, per API instance). Accounts and phone
 * numbers have their own limits above; these stop one client spraying many of them.
 * TODO(BKZ-10 follow-up): set Express `trust proxy` once hosting is chosen, or every client behind
 * the proxy shares one IP.
 */
export const IP_LIMITS = {
  login: { limit: 30, ttl: 15 * MINUTE * 1000 },
  signUp: { limit: 10, ttl: HOUR * 1000 },
  otpRequest: { limit: 10, ttl: 10 * MINUTE * 1000 },
  otpVerify: { limit: 30, ttl: 10 * MINUTE * 1000 },
  passwordReset: { limit: 10, ttl: HOUR * 1000 },
  /** Refresh, logout, me and reset confirmation. */
  default: { limit: 60, ttl: MINUTE * 1000 },
} as const;
