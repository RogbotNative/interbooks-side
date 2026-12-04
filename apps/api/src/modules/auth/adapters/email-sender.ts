import { Injectable, Logger } from '@nestjs/common';

export interface PasswordResetEmail {
  to: string;
  name: string | null;
  /** The single-use link. Holds the token: never log it. */
  link: string;
  expiresAt: Date;
}

/**
 * Sends the password-reset email: the one email the product sends (hard rule 7). The provider is
 * DECISION-13 (Amazon SES or similar proposed); until it's decided only the dev adapter exists.
 * Implementations must never log the link or put it in an error.
 */
export abstract class EmailSender {
  abstract sendPasswordReset(email: PasswordResetEmail): Promise<void>;
}

/** `admin@interbooks.test` → `a***@interbooks.test`. */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  return at > 0 ? `${email[0]}***${email.slice(at)}` : '***';
}

/**
 * Sends nothing. Keeps the last few emails in memory for the integration tests, which read the
 * link from here; no route exposes them and the log line has neither the link nor the full address.
 */
@Injectable()
export class DevEmailSender extends EmailSender {
  static readonly OUTBOX_SIZE = 20;
  private readonly logger = new Logger('DevEmailSender');
  private readonly messages: PasswordResetEmail[] = [];

  async sendPasswordReset(email: PasswordResetEmail): Promise<void> {
    this.messages.push(email);
    this.messages.splice(0, Math.max(0, this.messages.length - DevEmailSender.OUTBOX_SIZE));
    this.logger.log(
      `Password-reset email for ${maskEmail(email.to)} not sent: no email provider yet (DECISION-13)`,
    );
  }

  /** The newest email "sent" to `to` (tests only). */
  lastEmailTo(to: string): PasswordResetEmail | undefined {
    return this.messages.findLast((message) => message.to === to);
  }

  get sent(): readonly PasswordResetEmail[] {
    return this.messages;
  }
}
