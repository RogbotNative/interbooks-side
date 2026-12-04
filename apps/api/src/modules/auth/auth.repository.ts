import type { Role } from '@bookz/schemas';
import { Injectable } from '@nestjs/common';
import { type PrismaTx, PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

/**
 * Every database read and write auth makes (ARCHITECTURE.md §4: Prisma only here). Methods take an
 * optional transaction client. Every time comparison uses the `now` the service passes in (its
 * clock), never the database's now().
 */

/** The account columns auth needs. `passwordHash` never leaves the auth services. */
export interface AuthUser {
  id: string;
  role: Role;
  name: string | null;
  email: string | null;
  phone: string | null;
  passwordHash: string | null;
  active: boolean;
  lockedUntil: Date | null;
}

const USER_SELECT = {
  id: true,
  role: true,
  name: true,
  email: true,
  phone: true,
  passwordHash: true,
  active: true,
  lockedUntil: true,
} as const satisfies Prisma.UserSelect;

export interface StoredRefreshToken {
  id: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedAt: Date | null;
  user: AuthUser;
}

export interface StoredOtpChallenge {
  id: string;
  phone: string;
  codeHash: string;
  attempts: number;
  resendCount: number;
  lastSentAt: Date;
  expiresAt: Date;
  consumedAt: Date | null;
}

export interface StoredResetToken {
  id: string;
  expiresAt: Date;
  usedAt: Date | null;
  user: AuthUser;
}

/** True for Postgres unique-constraint violations (two sign-ups racing for one email or phone). */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Runs `work` in one transaction: all of it commits, or none of it. */
  transaction<T>(work: (tx: PrismaTx) => Promise<T>): Promise<T> {
    return this.prisma.client.$transaction((tx) => work(tx));
  }

  private db(tx?: PrismaTx): PrismaTx {
    return tx ?? this.prisma.client;
  }

  /* Users ------------------------------------------------------------------------------------ */

  findUserById(id: string, tx?: PrismaTx): Promise<AuthUser | null> {
    return this.db(tx).user.findUnique({ where: { id }, select: USER_SELECT });
  }

  /** `email` must already be lower-cased (emails are stored lower-cased). */
  findUserByEmail(email: string, tx?: PrismaTx): Promise<AuthUser | null> {
    return this.db(tx).user.findUnique({ where: { email }, select: USER_SELECT });
  }

  findUserByPhone(phone: string, tx?: PrismaTx): Promise<AuthUser | null> {
    return this.db(tx).user.findUnique({ where: { phone }, select: USER_SELECT });
  }

  /**
   * Counts one wrong password in a single atomic statement. The failure that reaches `maxFailures`
   * locks the account until `lockUntil` and starts the count again. Returns the lock, if any.
   */
  async recordFailedSignIn(
    userId: string,
    now: Date,
    maxFailures: number,
    lockUntil: Date,
  ): Promise<Date | null> {
    const rows = await this.prisma.client.$queryRaw<{ locked_until: Date | string | null }[]>`
      UPDATE "users"
         SET "failed_sign_in_count" = CASE WHEN "failed_sign_in_count" + 1 >= ${maxFailures}
                                           THEN 0 ELSE "failed_sign_in_count" + 1 END,
             "locked_until"         = CASE WHEN "failed_sign_in_count" + 1 >= ${maxFailures}
                                           THEN ${lockUntil} ELSE "locked_until" END,
             "updated_at"           = ${now}
       WHERE "id" = ${userId}::uuid
   RETURNING "locked_until"`;
    const lockedUntil = rows[0]?.locked_until;
    return lockedUntil ? new Date(lockedUntil) : null;
  }

  async recordSuccessfulSignIn(userId: string, now: Date, tx?: PrismaTx): Promise<void> {
    await this.db(tx).user.update({
      where: { id: userId },
      data: { failedSignInCount: 0, lockedUntil: null, lastSignInAt: now },
    });
  }

  /**
   * A new SUBSCRIBER awaiting approval (PRODUCT.md §1), from email sign-up or a first OTP sign-in.
   * Throws a unique violation if the email or phone is already taken.
   */
  createSubscriber(
    data: { name?: string; email?: string; phone?: string; passwordHash?: string },
    tx?: PrismaTx,
  ): Promise<AuthUser> {
    return this.db(tx).user.create({
      data: { ...data, role: 'SUBSCRIBER', subscriberProfile: { create: {} } },
      select: USER_SELECT,
    });
  }

  /** A new password from a reset link: also clears any lockout. */
  async setPassword(userId: string, passwordHash: string, tx?: PrismaTx): Promise<void> {
    await this.db(tx).user.update({
      where: { id: userId },
      data: { passwordHash, failedSignInCount: 0, lockedUntil: null },
    });
  }

  /* Refresh tokens --------------------------------------------------------------------------- */

  async createRefreshToken(
    data: { userId: string; familyId: string; tokenHash: string; expiresAt: Date },
    tx?: PrismaTx,
  ): Promise<void> {
    await this.db(tx).refreshToken.create({ data });
  }

  findRefreshToken(tokenHash: string, tx?: PrismaTx): Promise<StoredRefreshToken | null> {
    return this.db(tx).refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        revokedAt: true,
        replacedAt: true,
        user: { select: USER_SELECT },
      },
    });
  }

  /**
   * Marks a token as used up by rotation, only if nobody has yet. Postgres row locking makes this
   * race-safe: of two concurrent rotations of one token, exactly one gets `true`.
   */
  async markRefreshTokenReplaced(id: string, now: Date, tx?: PrismaTx): Promise<boolean> {
    const { count } = await this.db(tx).refreshToken.updateMany({
      where: { id, replacedAt: null, revokedAt: null },
      data: { replacedAt: now },
    });
    return count === 1;
  }

  /** Ends a whole session: every token ever rotated from the same sign-in. */
  async revokeRefreshFamily(familyId: string, now: Date, tx?: PrismaTx): Promise<void> {
    await this.db(tx).refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  /** Ends every session of one account (password reset). */
  async revokeAllRefreshTokens(userId: string, now: Date, tx?: PrismaTx): Promise<void> {
    await this.db(tx).refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  /* OTP challenges --------------------------------------------------------------------------- */

  /** The newest challenge for a phone that can still be verified or resent, if any. */
  findLiveChallenge(
    phone: string,
    now: Date,
    maxAttempts: number,
  ): Promise<StoredOtpChallenge | null> {
    return this.prisma.client.otpChallenge.findFirst({
      where: { phone, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: maxAttempts } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findChallenge(id: string): Promise<StoredOtpChallenge | null> {
    return this.prisma.client.otpChallenge.findUnique({ where: { id } });
  }

  /** When each challenge for `phone` since `since` was created, oldest first. */
  async challengeTimesSince(phone: string, since: Date): Promise<Date[]> {
    const rows = await this.prisma.client.otpChallenge.findMany({
      where: { phone, createdAt: { gt: since } },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => row.createdAt);
  }

  async createChallenge(data: {
    id: string;
    phone: string;
    codeHash: string;
    now: Date;
    expiresAt: Date;
  }): Promise<StoredOtpChallenge> {
    return this.prisma.client.otpChallenge.create({
      data: {
        id: data.id,
        phone: data.phone,
        codeHash: data.codeHash,
        lastSentAt: data.now,
        expiresAt: data.expiresAt,
        createdAt: data.now,
      },
    });
  }

  /**
   * Swaps in a new code for a resend, only if no other resend got there first (`resendCount`
   * unchanged) and the challenge is still live. Returns the updated challenge, or null.
   */
  async resendChallenge(
    challenge: StoredOtpChallenge,
    codeHash: string,
    now: Date,
    expiresAt: Date,
  ): Promise<StoredOtpChallenge | null> {
    const { count } = await this.prisma.client.otpChallenge.updateMany({
      where: {
        id: challenge.id,
        resendCount: challenge.resendCount,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: { codeHash, lastSentAt: now, expiresAt, resendCount: { increment: 1 } },
    });
    return count === 1 ? this.findChallenge(challenge.id) : null;
  }

  /**
   * Counts one verification attempt, only while the challenge is unused and under the limit.
   * False means the attempt wasn't allowed.
   */
  async countOtpAttempt(id: string, maxAttempts: number): Promise<boolean> {
    const { count } = await this.prisma.client.otpChallenge.updateMany({
      where: { id, consumedAt: null, attempts: { lt: maxAttempts } },
      data: { attempts: { increment: 1 } },
    });
    return count === 1;
  }

  /** Uses up a challenge; only one caller can ever get `true`. */
  async consumeChallenge(id: string, now: Date, tx?: PrismaTx): Promise<boolean> {
    const { count } = await this.db(tx).otpChallenge.updateMany({
      where: { id, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    return count === 1;
  }

  /* Password-reset tokens -------------------------------------------------------------------- */

  async latestResetTokenCreatedAt(userId: string): Promise<Date | null> {
    const row = await this.prisma.client.passwordResetToken.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    return row?.createdAt ?? null;
  }

  /** Issues a reset token and retires every earlier unused one, so only the newest link works. */
  async replaceResetToken(
    data: { userId: string; tokenHash: string; now: Date; expiresAt: Date },
    tx?: PrismaTx,
  ): Promise<void> {
    const db = this.db(tx);
    await db.passwordResetToken.updateMany({
      where: { userId: data.userId, usedAt: null },
      data: { usedAt: data.now },
    });
    await db.passwordResetToken.create({
      data: {
        userId: data.userId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        createdAt: data.now,
      },
    });
  }

  findResetToken(tokenHash: string): Promise<StoredResetToken | null> {
    return this.prisma.client.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, expiresAt: true, usedAt: true, user: { select: USER_SELECT } },
    });
  }

  /** Uses up a reset token; only one caller can ever get `true`, and never after it expires. */
  async markResetTokenUsed(id: string, now: Date, tx?: PrismaTx): Promise<boolean> {
    const { count } = await this.db(tx).passwordResetToken.updateMany({
      where: { id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    return count === 1;
  }
}
