import { ApiError } from '@bookz/api-client';

/** The ApiError behind a failed hook, or null for anything else. */
export function apiErrorOf(error: unknown): ApiError | null {
  return error instanceof ApiError ? error : null;
}

/** HTTP 403: the signed-in role may not do this (the API's guard, hard rule 2). */
export function isForbidden(error: unknown): boolean {
  return apiErrorOf(error)?.status === 403;
}

export function isNotFound(error: unknown): boolean {
  return apiErrorOf(error)?.status === 404;
}

/**
 * The copy ids a COPY_NOT_AVAILABLE answer names in `details.copyIds`, or null when the answer
 * doesn't name them in that shape.
 */
export function takenCopyIds(error: ApiError): string[] | null {
  const ids = error.details?.['copyIds'];
  if (!Array.isArray(ids) || ids.length === 0) return null;
  return ids.every((id): id is string => typeof id === 'string') ? ids : null;
}

/** `details.batchId` from an OPEN_BATCH_EXISTS answer, when present. */
export function openBatchId(error: ApiError): string | null {
  const id = error.details?.['batchId'];
  return typeof id === 'string' ? id : null;
}

/**
 * True when we can't know whether a write reached the server: no answer at all, or a 5xx.
 * The screen must then refresh and check, never assume it failed.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  const apiError = apiErrorOf(error);
  return apiError === null || apiError.status === 0 || apiError.status >= 500;
}
