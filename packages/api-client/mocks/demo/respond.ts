/**
 * How demo handlers read requests and answer them, matching the real API's conventions
 * (ARCHITECTURE.md §3): Zod-validated input, cursor pages, `{ code, message, details? }` errors.
 */
import type { AdminRole, ErrorCode } from '@bookz/schemas';
import { HttpResponse } from 'msw';
import type { z } from 'zod';
import { demoStore, type DemoStore } from './store';

/**
 * Which admin role the demo answers as, so Staff never gets Super Admin data (PRODUCT.md §2).
 * Mock mode has no real tokens yet (BKZ-10), so the role comes from, in order:
 *   1. this request header (tests, and any caller that wants to force a role),
 *   2. the role of whoever signed in, which the admin's mock mode passes to setDemoRole(),
 *   3. Super Admin.
 */
export const DEMO_ROLE_HEADER = 'x-bookz-demo-role';

let signedInRole: AdminRole | null = null;

/** Tell the demo who is signed in; null when nobody is. */
export function setDemoRole(role: AdminRole | null): void {
  signedInRole = role;
}

export function roleOf(request: Request): AdminRole {
  const header = request.headers.get(DEMO_ROLE_HEADER);
  if (header === 'STAFF' || header === 'SUPER_ADMIN') return header;
  return signedInRole ?? 'SUPER_ADMIN';
}

export function apiError(
  status: number,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): Response {
  return HttpResponse.json(details ? { code, message, details } : { code, message }, { status });
}

export const notFound = (what: string) => apiError(404, 'NOT_FOUND', `No such ${what}.`);
export const illegal = (message: string, details?: Record<string, unknown>) =>
  apiError(409, 'ILLEGAL_TRANSITION', message, details);

/** A thrown Response short-circuits a handler (see `handle`). */
class Answer {
  constructor(readonly response: Response) {}
}

/** Refuses roles the contract doesn't allow, like the real guard will (BKZ-11). */
export function requireRole(request: Request, allowed: readonly AdminRole[]): AdminRole {
  const role = roleOf(request);
  if (!allowed.includes(role)) {
    throw new Answer(apiError(403, 'FORBIDDEN', 'Your role can’t do this.'));
  }
  return role;
}

function validationError(error: z.ZodError): Response {
  return apiError(400, 'VALIDATION_FAILED', 'Some fields are not valid.', {
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  });
}

export async function readBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.infer<S>> {
  const text = await request.text();
  let value: unknown = {};
  if (text.trim() !== '') {
    try {
      value = JSON.parse(text);
    } catch {
      throw new Answer(apiError(400, 'VALIDATION_FAILED', 'The body is not valid JSON.'));
    }
  }
  const result = schema.safeParse(value);
  if (!result.success) throw new Answer(validationError(result.error));
  return result.data;
}

export function readQuery<S extends z.ZodType>(request: Request, schema: S): z.infer<S> {
  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const result = schema.safeParse(params);
  if (!result.success) throw new Answer(validationError(result.error));
  return result.data;
}

/** `{ items, nextCursor }`, where the cursor is an opaque offset. */
export function page<T>(items: readonly T[], query: { cursor?: string; limit?: number }) {
  const offset = Math.max(Number.parseInt(query.cursor ?? '0', 10) || 0, 0);
  const limit = query.limit ?? 25;
  const slice = items.slice(offset, offset + limit);
  const next = offset + limit;
  return { items: slice, nextCursor: next < items.length ? String(next) : null };
}

/** Case-insensitive "contains" across several fields. */
export function matches(q: string | undefined, ...fields: (string | null | undefined)[]): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return fields.some((field) => field?.toLowerCase().includes(needle));
}

/**
 * Wraps a resolver: hands it the demo store and turns a thrown Answer (validation, 403, 404,
 * illegal transition) into its response.
 */
export function handle<P extends Record<string, string>>(
  resolver: (args: { request: Request; params: P; db: DemoStore }) => Response | Promise<Response>,
) {
  return async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
    try {
      return await resolver({ request, params: params as P, db: demoStore() });
    } catch (thrown) {
      if (thrown instanceof Answer) return thrown.response;
      throw thrown;
    }
  };
}

/** Throws a 404 (inside `handle`) when the record is missing. */
export function found<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Answer(notFound(what));
  return value;
}

/** Throws an error response (inside `handle`). */
export function fail(response: Response): never {
  throw new Answer(response);
}

export const json = <T>(body: T, status = 200) => HttpResponse.json(body as never, { status });
export const noContent = () => new HttpResponse(null, { status: 204 });
