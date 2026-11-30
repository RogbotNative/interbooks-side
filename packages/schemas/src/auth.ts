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
    name: z.string().min(1),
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

/** Always answered with 202, whether or not the email exists (no account enumeration). */
export const PasswordResetRequestSchema = z
  .strictObject({ email: EmailSchema })
  .meta({ id: 'PasswordResetRequest' });
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

/** Minimum length for a new password. */
// TODO(BKZ-10): confirm the password policy when auth lands.
export const PASSWORD_MIN_LENGTH = 12;

export const PasswordResetConfirmSchema = z
  .strictObject({
    /** The single-use token from the emailed link (valid 30 minutes). */
    token: z.string().min(32).max(512),
    newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(128),
  })
  .meta({ id: 'PasswordResetConfirm' });
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;
