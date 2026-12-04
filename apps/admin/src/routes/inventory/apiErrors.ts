/**
 * What the inventory screens say when the API refuses something. Errors arrive as ApiError with
 * the contract's stable `code` (ARCHITECTURE.md §3); a 401 never gets here, the session ends first.
 */
import { ApiError } from '@bookz/api-client';

/** True for the API's "your role can't do this" answer. */
export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/** True when the record isn't there (or its id isn't even well formed). */
export function isNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 404 || (error.status === 400 && error.code === 'VALIDATION_FAILED'))
  );
}

/** True when the API refuses because of the data as it stands: a name in use, a category in use. */
export function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409 && error.code === 'CONFLICT';
}

/** One sentence for the person at the screen. */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Something went wrong. Try again.';
  if (error.status === 0) return 'Couldn’t reach the server. Check your connection and try again.';
  if (error.status === 403) return 'Your role can’t do this. Ask a Super Admin if you need it.';
  switch (error.code) {
    case 'VALIDATION_FAILED':
      return 'Some fields aren’t valid. Check the highlighted fields.';
    case 'DUPLICATE_ISBN':
      return 'A title with this ISBN and edition already exists.';
    case 'TITLE_HAS_COPIES_OUT':
      return 'Copies of this title are still reserved, out with subscribers or being inspected. Archive it once they are back on the shelf.';
    default:
      return error.message;
  }
}

/**
 * The API's field-level validation problems (`details.issues`, each `{ path: "authors.1",
 * message }`), keyed by top-level field. Only fields in `known` are kept.
 */
export function apiFieldErrors<F extends string>(
  error: unknown,
  known: readonly F[],
): Partial<Record<F, string>> {
  const errors: Partial<Record<F, string>> = {};
  if (!(error instanceof ApiError)) return errors;
  if (error.code === 'DUPLICATE_ISBN' && (known as readonly string[]).includes('isbn13')) {
    errors['isbn13' as F] = apiErrorMessage(error);
    return errors;
  }
  const issues = error.details?.['issues'];
  if (error.code !== 'VALIDATION_FAILED' || !Array.isArray(issues)) return errors;
  for (const issue of issues as unknown[]) {
    if (typeof issue !== 'object' || issue === null) continue;
    const { path, message } = issue as Record<string, unknown>;
    if (typeof path !== 'string' || typeof message !== 'string') continue;
    const field = path.split('.')[0] as F;
    if ((known as readonly string[]).includes(field) && !errors[field]) errors[field] = message;
  }
  return errors;
}
