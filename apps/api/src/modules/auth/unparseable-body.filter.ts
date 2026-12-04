import type { ApiErrorBody } from '@bookz/schemas';
import { type ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';

export const UNPARSEABLE_BODY: ApiErrorBody = {
  code: 'VALIDATION_FAILED',
  message: 'The request body isn’t valid JSON.',
};

/**
 * What Nest makes of the body parser's SyntaxError: exactly a BadRequestException (not a subclass,
 * such as a validation error) whose message is `JSON.parse`'s.
 */
export function isUnparseableBody(exception: unknown): boolean {
  return (
    exception instanceof BadRequestException &&
    exception.constructor === BadRequestException &&
    exception.message.includes('JSON')
  );
}

/**
 * A body that isn't valid JSON fails in the body parser, before any route, so the auth routes' own
 * filter never sees it. Nest passes `JSON.parse`'s message on in the 400, and on current Node that
 * message quotes the text around the mistake: on an auth route, part of a password, code or token.
 * This global filter answers those with the envelope and no quote; every other error keeps Nest's
 * default handling.
 *
 * TODO(BKZ-10 follow-up): fold into the app-wide envelope filter when AuthExceptionFilter goes global.
 */
@Catch(BadRequestException)
export class UnparseableBodyFilter extends BaseExceptionFilter {
  override catch(exception: BadRequestException, host: ArgumentsHost): void {
    if (isUnparseableBody(exception)) {
      host.switchToHttp().getResponse<Response>().status(400).json(UNPARSEABLE_BODY);
    } else {
      super.catch(exception, host);
    }
  }
}
