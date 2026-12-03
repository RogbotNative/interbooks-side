import { ApiError } from '@bookz/api-client';

/**
 * Plain-words messages for API errors on these screens. The API sends a stable `code`
 * (ARCHITECTURE.md §3); the generated client rejects with ApiError.
 * TODO(BKZ-06): candidate to share from components/ once other screens need it.
 */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Something went wrong. Try again.';
  switch (error.code) {
    case 'FORBIDDEN':
      return 'Your role can’t do this. Only a Super Admin can.';
    case 'ILLEGAL_TRANSITION':
      return 'This can’t be done from the current status. It may have changed since the page loaded: reload to see it.';
    case 'NOT_FOUND':
      return 'This record no longer exists. Reload the page.';
    case 'PLAN_INACTIVE':
      return 'That plan is no longer on sale. Pick another plan.';
    case 'VALIDATION_FAILED':
      return 'Some fields are not valid. Check them and try again.';
    case 'NETWORK':
      return 'Couldn’t reach the InterBooks Café API. Check your connection and try again.';
    default:
      return error.status >= 500
        ? 'The server had a problem. Try again in a moment.'
        : error.message || 'Something went wrong. Try again.';
  }
}

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 403 || error.code === 'FORBIDDEN');
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.code === 'NOT_FOUND');
}

/** The field problems a VALIDATION_FAILED answer lists in `details.issues`. */
export function validationIssues(error: unknown): { path: string; message: string }[] {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') return [];
  const issues = error.details?.['issues'];
  if (!Array.isArray(issues)) return [];
  return issues.flatMap((issue: unknown) => {
    if (typeof issue !== 'object' || issue === null) return [];
    const { path, message } = issue as Record<string, unknown>;
    return typeof path === 'string' && typeof message === 'string' ? [{ path, message }] : [];
  });
}
