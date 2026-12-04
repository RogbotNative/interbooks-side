import { type ApiErrorBody, ApiErrorSchema, type ErrorCode } from '@bookz/schemas';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import { z } from 'zod';
import { AuthErrors } from './auth.errors';

const GENERIC: Record<number, { code: ErrorCode; message: string }> = {
  400: { code: 'VALIDATION_FAILED', message: 'Check the details and try again.' },
  401: { code: 'UNAUTHENTICATED', message: 'Please sign in.' },
  403: { code: 'FORBIDDEN', message: 'You can’t do this.' },
  404: { code: 'NOT_FOUND', message: 'Not found.' },
  409: { code: 'CONFLICT', message: 'That can’t be done right now.' },
  429: { code: 'RATE_LIMITED', message: 'Too many attempts. Wait a few minutes and try again.' },
};
const INTERNAL = { code: 'INTERNAL', message: 'Something went wrong. Please try again.' } as const;

/**
 * Turns anything an auth route throws into the `{ code, message, details? }` envelope.
 *
 * - Envelope errors pass through as they are.
 * - Validation errors list each field's path, issue code and message, never the value sent
 *   (it may be a password or a code).
 * - Anything unexpected becomes a 500 INTERNAL. Its log line names only the error's class and
 *   Prisma code: error messages can quote query arguments, password hashes included.
 *
 * TODO(BKZ-10 follow-up): make this the app-wide filter (main.ts / app.setup.ts).
 */
@Catch()
export class AuthExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Auth');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toEnvelope(exception);

    const retryAfter = body.details?.['retryAfterSeconds'];
    if (typeof retryAfter === 'number') response.setHeader('Retry-After', String(retryAfter));
    response.status(status).json(body);
  }

  toEnvelope(exception: unknown): { status: number; body: ApiErrorBody } {
    if (exception instanceof ZodValidationException) {
      const error = exception.getZodError();
      const issues =
        error instanceof z.ZodError
          ? error.issues.map((issue) => ({
              path: issue.path.map(String).join('.'),
              code: issue.code,
              message: issue.message,
            }))
          : [];
      return {
        status: HttpStatus.BAD_REQUEST,
        body: { code: 'VALIDATION_FAILED', message: GENERIC[400]!.message, details: { issues } },
      };
    }

    if (exception instanceof ThrottlerException) {
      const error = AuthErrors.rateLimited(
        'TOO_MANY_REQUESTS',
        60,
        'Too many attempts from this network. Wait a few minutes and try again.',
      );
      return { status: error.getStatus(), body: error.getResponse() as ApiErrorBody };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const envelope = ApiErrorSchema.safeParse(exception.getResponse());
      if (envelope.success) return { status, body: envelope.data };
      if (status >= 500) this.logUnexpected(exception);
      return { status, body: GENERIC[status] ?? (status >= 500 ? INTERNAL : GENERIC[400]!) };
    }

    this.logUnexpected(exception);
    return { status: HttpStatus.INTERNAL_SERVER_ERROR, body: INTERNAL };
  }

  private logUnexpected(exception: unknown): void {
    const name = exception instanceof Error ? exception.name : typeof exception;
    const code =
      typeof exception === 'object' && exception !== null && 'code' in exception
        ? ` (${String((exception as { code: unknown }).code)})`
        : '';
    this.logger.error(`Unexpected ${name}${code} in an auth route`);
  }
}
