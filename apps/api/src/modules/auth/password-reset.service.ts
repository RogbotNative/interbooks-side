import { isAdminRole, type PasswordResetConfirm } from '@bookz/schemas';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ENV } from '../../config/config.module';
import type { Env } from '../../config/env';
import { EmailSender } from './adapters/email-sender';
import { PASSWORD_RESET_MIN_INTERVAL_SECONDS, PASSWORD_RESET_TTL_SECONDS } from './auth.constants';
import { AuthErrors } from './auth.errors';
import { AuthRepository } from './auth.repository';
import { addSeconds, Clock } from './clock';
import { PasswordHasher } from './crypto/password-hasher';
import { newOpaqueToken, sha256Hex } from './crypto/tokens';
import { normalizeEmail } from './password-auth.service';

/** The admin web page that reads the token from the link's fragment (#token=…). */
export const RESET_PASSWORD_PATH = '/reset-password';

/**
 * Admin password reset by a single-use email link that lasts 30 minutes (BKZ-10). The token sits in
 * the link's fragment, which browsers never send to a server or put in a Referer header. Only a
 * hash of it is stored. Setting the new password signs the account out everywhere.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly repo: AuthRepository,
    private readonly hasher: PasswordHasher,
    private readonly email: EmailSender,
    private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Sends a link if the email belongs to an active admin account; otherwise does nothing. The
   * caller always answers 202, so the response never reveals which emails have accounts.
   */
  async request(rawEmail: string): Promise<void> {
    const user = await this.repo.findUserByEmail(normalizeEmail(rawEmail));
    // TODO(DECISION-xx): subscribers who signed up with email can't reset a password yet. The card
    // covers admin roles only, and the mobile app has no reset screen or deep link designed.
    if (!user?.email || !user.active || !isAdminRole(user.role)) return;

    const now = this.clock.now();
    const latest = await this.repo.latestResetTokenCreatedAt(user.id);
    if (latest && now < addSeconds(latest, PASSWORD_RESET_MIN_INTERVAL_SECONDS)) return;

    const token = newOpaqueToken();
    const expiresAt = addSeconds(now, PASSWORD_RESET_TTL_SECONDS);
    await this.repo.transaction((tx) =>
      this.repo.replaceResetToken(
        { userId: user.id, tokenHash: sha256Hex(token), now, expiresAt },
        tx,
      ),
    );

    const link = new URL(RESET_PASSWORD_PATH, this.env.ADMIN_WEB_URL);
    link.hash = new URLSearchParams({ token }).toString();
    try {
      await this.email.sendPasswordReset({
        to: user.email,
        name: user.name,
        link: link.toString(),
        expiresAt,
      });
    } catch (error) {
      // Still 202: an error here would tell the caller that this email has an admin account. Only
      // the error's class is logged; its message could hold the address or the link.
      this.logger.error(
        `Password-reset email failed (${error instanceof Error ? error.name : 'unknown'})`,
      );
    }
  }

  /**
   * Sets the new password, once. Refuses (one vague TOKEN_INVALID) a token that is unknown, used,
   * replaced by a newer link, expired, or whose account is no longer an active admin.
   */
  async confirm({ token, newPassword }: PasswordResetConfirm): Promise<void> {
    const now = this.clock.now();
    const stored = await this.repo.findResetToken(sha256Hex(token));
    if (
      !stored ||
      stored.usedAt ||
      stored.expiresAt <= now ||
      !stored.user.active ||
      !isAdminRole(stored.user.role)
    ) {
      throw AuthErrors.resetLinkInvalid();
    }

    // Hash outside the transaction: it's slow, and holds no locks.
    const passwordHash = await this.hasher.hash(newPassword);
    await this.repo.transaction(async (tx) => {
      if (!(await this.repo.markResetTokenUsed(stored.id, now, tx))) {
        throw AuthErrors.resetLinkInvalid();
      }
      await this.repo.setPassword(stored.user.id, passwordHash, tx);
      await this.repo.revokeAllRefreshTokens(stored.user.id, now, tx);
    });
  }
}
