import { Injectable, Logger } from '@nestjs/common';

/**
 * Sends the sign-in code by SMS: the one SMS the product sends (hard rule 7). The provider is
 * DECISION-13 (MSG91 with DLT templates proposed); until it's decided only the dev adapter exists.
 * Implementations must never log the code or put it in an error.
 */
export abstract class SmsSender {
  abstract sendOtp(phone: string, code: string): Promise<void>;
}

/** `+919876543210` → `+91******3210`: enough to tell numbers apart in a log. */
export function maskPhone(phone: string): string {
  return phone.length > 7 ? `${phone.slice(0, 3)}******${phone.slice(-4)}` : '******';
}

/** One message the dev adapter didn't send. Holds the code: only tests read it. */
export interface DevSms {
  phone: string;
  code: string;
}

/**
 * Sends nothing. Keeps the last few messages in memory for the integration tests, which read the
 * code from here; no route exposes them and the log line has neither the code nor the full number.
 */
@Injectable()
export class DevSmsSender extends SmsSender {
  static readonly OUTBOX_SIZE = 20;
  private readonly logger = new Logger('DevSmsSender');
  private readonly messages: DevSms[] = [];

  async sendOtp(phone: string, code: string): Promise<void> {
    this.messages.push({ phone, code });
    this.messages.splice(0, Math.max(0, this.messages.length - DevSmsSender.OUTBOX_SIZE));
    this.logger.log(
      `Sign-in code for ${maskPhone(phone)} not sent: no SMS provider yet (DECISION-13)`,
    );
  }

  /** The newest code "sent" to `phone` (tests only). */
  lastCodeFor(phone: string): string | undefined {
    return this.messages.findLast((message) => message.phone === phone)?.code;
  }

  get sent(): readonly DevSms[] {
    return this.messages;
  }
}
