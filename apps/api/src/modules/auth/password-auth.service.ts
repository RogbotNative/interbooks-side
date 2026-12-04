import type { EmailSignUp, LoginRequest } from '@bookz/schemas';
import { Injectable } from '@nestjs/common';
import { LOCKOUT_MAX_FAILURES, LOCKOUT_SECONDS } from './auth.constants';
import { AuthErrors } from './auth.errors';
import { type AuthUser, AuthRepository, isUniqueViolation } from './auth.repository';
import { addSeconds, Clock, secondsUntil } from './clock';
import { PasswordHasher } from './crypto/password-hasher';

/** Emails are stored and compared lower-cased (prisma/schema.prisma, User.email). */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/** Email and password: sign-in with lockout, and subscriber sign-up. */
@Injectable()
export class PasswordAuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  /**
   * The account for these credentials, or an error. Wrong password and unknown email look the same
   * (INVALID_CREDENTIALS, same work done). Five wrong passwords in a row lock the account for 15
   * minutes, during which even the right password is refused without being checked. Whether an
   * account is switched off is only said to someone who knows its password.
   */
  async signIn({ email, password }: LoginRequest): Promise<AuthUser> {
    const user = await this.repo.findUserByEmail(normalizeEmail(email));
    if (!user?.passwordHash) {
      await this.hasher.verifyAgainstDummy(password);
      throw AuthErrors.invalidCredentials();
    }

    const now = this.clock.now();
    if (user.lockedUntil && user.lockedUntil > now) {
      throw AuthErrors.accountLocked(secondsUntil(user.lockedUntil, now));
    }

    if (!(await this.hasher.verify(user.passwordHash, password))) {
      const lockedUntil = await this.repo.recordFailedSignIn(
        user.id,
        now,
        LOCKOUT_MAX_FAILURES,
        addSeconds(now, LOCKOUT_SECONDS),
      );
      if (lockedUntil && lockedUntil > now) {
        throw AuthErrors.accountLocked(secondsUntil(lockedUntil, now));
      }
      throw AuthErrors.invalidCredentials();
    }

    if (!user.active) throw AuthErrors.accountInactive();
    await this.repo.recordSuccessfulSignIn(user.id, now);
    return user;
  }

  /**
   * A new subscriber, awaiting approval (PRODUCT.md §1). Staff and agents are created by admins.
   * The schema already checked the password length (PASSWORD_MIN_LENGTH).
   */
  async signUp({ name, email, password }: EmailSignUp): Promise<AuthUser> {
    const normalized = normalizeEmail(email);
    if (await this.repo.findUserByEmail(normalized)) throw AuthErrors.emailTaken();
    const passwordHash = await this.hasher.hash(password);
    try {
      return await this.repo.createSubscriber({ name, email: normalized, passwordHash });
    } catch (error) {
      if (isUniqueViolation(error)) throw AuthErrors.emailTaken();
      throw error;
    }
  }
}
