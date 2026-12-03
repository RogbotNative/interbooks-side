import { isAdminRole, type OtpChallenge } from '@bookz/schemas';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { SmsSender } from './adapters/sms-sender';
import {
  OTP_CHALLENGE_WINDOW_SECONDS,
  OTP_CODE_LENGTH,
  OTP_MAX_CHALLENGES_PER_HOUR,
  OTP_MAX_RESENDS,
  OTP_MAX_VERIFY_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from './auth.constants';
import { AuthErrors } from './auth.errors';
import {
  type AuthUser,
  AuthRepository,
  isUniqueViolation,
  type StoredOtpChallenge,
} from './auth.repository';
import { addSeconds, Clock, secondsUntil } from './clock';
import { AuthKeys } from './crypto/secrets';
import { hexDigestsEqual, newOtpCode, otpCodeHash } from './crypto/tokens';

/**
 * Mobile sign-in by SMS code (DECISION-13). A code has 6 digits and lasts 5 minutes. Asking again
 * while a code is live is a resend: a new code on the same challenge, at most 3 times, 30 seconds
 * apart. A challenge stops accepting codes after 5 wrong ones, and a phone gets at most 5 new
 * challenges an hour. The code is stored only as a keyed hash and is never logged or returned.
 */
@Injectable()
export class OtpService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly sms: SmsSender,
    private readonly keys: AuthKeys,
    private readonly clock: Clock,
  ) {}

  async request(phone: string): Promise<OtpChallenge> {
    const now = this.clock.now();
    const live = await this.repo.findLiveChallenge(phone, now, OTP_MAX_VERIFY_ATTEMPTS);
    return live ? this.resend(live, now) : this.create(phone, now);
  }

  /**
   * The account behind a correct code. A new number becomes a SUBSCRIBER awaiting approval; a
   * known subscriber or agent signs in. Admin roles use the admin web and are refused here, as are
   * switched-off accounts (both only after a correct code).
   */
  async verify(challengeId: string, code: string): Promise<AuthUser> {
    const now = this.clock.now();
    const challenge = await this.repo.findChallenge(challengeId);
    if (!challenge || challenge.consumedAt) throw AuthErrors.otpInvalid();
    if (challenge.expiresAt <= now) throw AuthErrors.otpExpired();
    if (!(await this.repo.countOtpAttempt(challenge.id, OTP_MAX_VERIFY_ATTEMPTS))) {
      throw AuthErrors.rateLimited(
        'TOO_MANY_ATTEMPTS',
        secondsUntil(challenge.expiresAt, now),
        'Too many wrong codes. Ask for a new one.',
      );
    }

    const expected = challenge.codeHash;
    if (!hexDigestsEqual(otpCodeHash(this.keys.otp, challenge.id, code), expected)) {
      throw AuthErrors.otpInvalid();
    }

    const user = await this.consumeAndFindUser(challenge, now);
    if (isAdminRole(user.role)) throw AuthErrors.useAdminSignIn();
    if (!user.active) throw AuthErrors.accountInactive();
    await this.repo.recordSuccessfulSignIn(user.id, now);
    return user;
  }

  private async create(phone: string, now: Date): Promise<OtpChallenge> {
    const recent = await this.repo.challengeTimesSince(
      phone,
      addSeconds(now, -OTP_CHALLENGE_WINDOW_SECONDS),
    );
    if (recent.length >= OTP_MAX_CHALLENGES_PER_HOUR) {
      const oldest = recent[recent.length - OTP_MAX_CHALLENGES_PER_HOUR]!;
      throw AuthErrors.rateLimited(
        'PHONE_LIMIT',
        secondsUntil(addSeconds(oldest, OTP_CHALLENGE_WINDOW_SECONDS), now),
        'Too many codes for this number. Try again later.',
      );
    }

    const id = randomUUID();
    const code = newOtpCode();
    const challenge = await this.repo.createChallenge({
      id,
      phone,
      codeHash: otpCodeHash(this.keys.otp, id, code),
      now,
      expiresAt: addSeconds(now, OTP_TTL_SECONDS),
    });
    await this.sms.sendOtp(phone, code);
    return toChallenge(challenge);
  }

  private async resend(live: StoredOtpChallenge, now: Date): Promise<OtpChallenge> {
    const resendAvailableAt = addSeconds(live.lastSentAt, OTP_RESEND_COOLDOWN_SECONDS);
    if (now < resendAvailableAt) {
      throw AuthErrors.rateLimited(
        'COOLDOWN',
        secondsUntil(resendAvailableAt, now),
        'Wait a few seconds before asking for another code.',
      );
    }
    if (live.resendCount >= OTP_MAX_RESENDS) {
      throw AuthErrors.rateLimited(
        'RESEND_LIMIT',
        secondsUntil(live.expiresAt, now),
        'No more codes for now. Use the last one, or try again when it expires.',
      );
    }

    const code = newOtpCode();
    const updated = await this.repo.resendChallenge(
      live,
      otpCodeHash(this.keys.otp, live.id, code),
      now,
      addSeconds(now, OTP_TTL_SECONDS),
    );
    // Another request resent it a moment ago: same answer as the cooldown.
    if (!updated) {
      throw AuthErrors.rateLimited(
        'COOLDOWN',
        OTP_RESEND_COOLDOWN_SECONDS,
        'Wait a few seconds before asking for another code.',
      );
    }
    await this.sms.sendOtp(live.phone, code);
    return toChallenge(updated);
  }

  /**
   * Uses up the challenge and finds or creates the account, in one transaction. Two first sign-ins
   * for one new number can race to create it; the loser's transaction rolls back (its challenge
   * stays unused) and runs once more, now finding the account.
   */
  private async consumeAndFindUser(challenge: StoredOtpChallenge, now: Date): Promise<AuthUser> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.repo.transaction(async (tx) => {
          if (!(await this.repo.consumeChallenge(challenge.id, now, tx))) {
            throw AuthErrors.otpInvalid();
          }
          return (
            (await this.repo.findUserByPhone(challenge.phone, tx)) ??
            (await this.repo.createSubscriber({ phone: challenge.phone }, tx))
          );
        });
      } catch (error) {
        if (attempt < 2 && isUniqueViolation(error)) continue;
        throw error;
      }
    }
  }
}

function toChallenge(challenge: StoredOtpChallenge): OtpChallenge {
  return {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt.toISOString(),
    resendAvailableAt: addSeconds(challenge.lastSentAt, OTP_RESEND_COOLDOWN_SECONDS).toISOString(),
    resendsLeft: Math.max(0, OTP_MAX_RESENDS - challenge.resendCount),
    codeLength: OTP_CODE_LENGTH,
  };
}
