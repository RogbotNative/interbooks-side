import type { Copy, CopyCondition } from '@bookz/api-client';
import { canTransition, COPY_TRANSITIONS } from '@bookz/schemas';

/** At most this many copies are listed; a title rarely has more than a handful. */
export const PICKER_LIMIT = 50;

export const CONDITION_ORDER: Record<CopyCondition, number> = { LIKE_NEW: 0, GOOD: 1, FAIR: 2 };

/**
 * Whether a copy may be offered for `titleId`. The API is asked only for AVAILABLE copies; this
 * checks again, so a stale or wrong answer can never put a copy on screen that the state machine
 * can't move to RESERVED (PRODUCT.md §4.1) or that is already in an open batch (BR-08).
 */
export function isOfferable(copy: Copy, titleId: string, exclude: ReadonlySet<string>): boolean {
  return (
    copy.title.id === titleId &&
    canTransition(COPY_TRANSITIONS, copy.status, 'RESERVED') &&
    copy.currentBatch === null &&
    !exclude.has(copy.id)
  );
}
