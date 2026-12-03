import { ApiErrorSchema, type Role } from '@bookz/schemas';
import {
  applyDecorators,
  HttpException,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  SetMetadata,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtension,
  ApiHeader,
  ApiOkResponse,
  ApiProduces,
  ApiResponse,
} from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';

/**
 * Helpers every route contract (`*.contract.ts`) uses. A contract is a controller whose decorators
 * are the API's public shape: path, method, roles, request and response schemas. Its bodies throw
 * NOT_IMPLEMENTED until the task that builds the endpoint replaces them, keeping the decorators
 * as they are (CI's contract-drift check fails if the OpenAPI document changes by accident).
 */

export class ApiErrorDto extends createZodDto(ApiErrorSchema) {}

/** Metadata keys. BKZ-11's default-deny guard reads ROLES_KEY and PUBLIC_KEY. */
export const ROLES_KEY = 'bookz:roles';
export const PUBLIC_KEY = 'bookz:public';

/** OpenAPI extension that lists who may call an operation (the client generator ignores it). */
export const ROLES_EXTENSION = 'x-bookz-roles';
export const PUBLIC_EXTENSION = 'x-bookz-public';

const ERROR_DESCRIPTIONS: Record<number, string> = {
  400: 'Invalid input (VALIDATION_FAILED)',
  401: 'Not signed in, or the access token expired',
  403: 'Signed in, but this role may not do this',
  404: 'No such record',
  409: 'Not allowed in the current state (e.g. ILLEGAL_TRANSITION)',
  429: 'Too many attempts',
  501: 'Contract only: not built yet (NOT_IMPLEMENTED)',
};

/** Documents error responses, all in the `{ code, message, details? }` envelope. */
export function ApiErrors(...statuses: (keyof typeof ERROR_DESCRIPTIONS)[]): MethodDecorator {
  return applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({ status, description: ERROR_DESCRIPTIONS[status], type: ApiErrorDto }),
    ),
  );
}

/**
 * Who may call this operation (docs/PRODUCT.md §2).
 *
 * DOCUMENTS ONLY until BKZ-11 adds the default-deny global guard that enforces ROLES_KEY
 * (AGENTS.md hard rule 2). Until then every contract body throws NOT_IMPLEMENTED, so nothing
 * behind it can leak.
 */
export function ApiRoles(...roles: [Role, ...Role[]]): MethodDecorator {
  return applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    ApiBearerAuth(),
    ApiExtension(ROLES_EXTENSION, roles),
    ApiErrors(401, 403, 501),
  );
}

/** No sign-in needed (login, refresh, password reset). */
export function ApiPublic(): MethodDecorator {
  return applyDecorators(
    SetMetadata(PUBLIC_KEY, true),
    ApiExtension(PUBLIC_EXTENSION, true),
    ApiErrors(501),
  );
}

/** A UUID v4 path parameter, e.g. `@IdParam('titleId') titleId: string`. Others answer 400. */
export const IdParam = (name: string): ParameterDecorator =>
  Param(name, new ParseUUIDPipe({ version: '4' }));

/** A CSV download (UTF-8, header row). */
export function ApiCsvResponse(description: string): MethodDecorator {
  return applyDecorators(
    ApiProduces('text/csv'),
    ApiOkResponse({
      description,
      content: { 'text/csv': { schema: { type: 'string', description: 'UTF-8 CSV, header row' } } },
    }),
  );
}

/** The body of every contract method until its task builds it. */
export function notImplemented(task: `BKZ-${number}`): never {
  throw new HttpException(
    { code: 'NOT_IMPLEMENTED', message: `This endpoint is a contract only (built in ${task}).` },
    HttpStatus.NOT_IMPLEMENTED,
  );
}

/** The header name for retry-safe writes (ARCHITECTURE.md §3). */
export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

/**
 * Requires an Idempotency-Key header: payment start, task completion and proof upload. A retry
 * with the same key gets the first answer back; the same key with a different body is refused
 * with IDEMPOTENCY_KEY_REUSED. The API checks it (BKZ-22/29); this documents it.
 */
export function ApiIdempotencyKey(): MethodDecorator {
  return applyDecorators(
    ApiHeader({
      name: IDEMPOTENCY_HEADER,
      required: true,
      description: 'A fresh UUID per user action; reuse it only to retry the same request',
      schema: { type: 'string', minLength: 8, maxLength: 128 },
    }),
    ApiErrors(409),
  );
}

/** Shorthands for the role lists used across the contracts. */
export const SUPER_ADMIN_ONLY = ['SUPER_ADMIN'] as const satisfies readonly Role[];
export const ADMIN_STAFF = ['SUPER_ADMIN', 'STAFF'] as const satisfies readonly Role[];
export const ANY_SIGNED_IN = [
  'SUPER_ADMIN',
  'STAFF',
  'SUBSCRIBER',
  'AGENT',
] as const satisfies readonly Role[];

/** Persona route groups (hard rule 8): a subscriber never reaches agent routes, and the reverse. */
export const SUBSCRIBER_ONLY = ['SUBSCRIBER'] as const satisfies readonly Role[];
export const AGENT_ONLY = ['AGENT'] as const satisfies readonly Role[];
export const MOBILE_PERSONAS = ['SUBSCRIBER', 'AGENT'] as const satisfies readonly Role[];
