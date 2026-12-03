import type {
  AllocationProposal,
  AllocationProposalItemSkippedReason,
  ConfirmAllocation,
  CopyCondition,
} from '@bookz/api-client';

/**
 * The allocation page's working selection: which copy staff mean to send for each title.
 *
 * It is only a request. Nothing is reserved until the API confirms it, in one transaction with row
 * locks (hard rule 5), and the API checks every rule again. These checks stop the screen from
 * offering what the API would refuse: more than N copies (BR-01), one copy twice, a title outside
 * the bucket list, or a copy the API already said was taken.
 */

export interface PickedCopy {
  id: string;
  code: string;
  condition: CopyCondition;
}

export interface DraftRow {
  /** 1 is the subscriber's first choice. */
  priority: number;
  titleId: string;
  titleName: string;
  /** The copy staff mean to send, or null when the title is left out. */
  pick: PickedCopy | null;
  /** What the API's proposal suggested for this title when the draft started. */
  proposed: PickedCopy | null;
  /** Why the proposal left the title out, if it did. */
  skippedReason: AllocationProposalItemSkippedReason;
  /** The copy a refused confirm said was taken meanwhile; cleared once staff pick again. */
  taken: PickedCopy | null;
}

export interface AllocationDraft {
  bucketListId: string;
  /** N, the plan's books per batch (BR-01), from the proposal. */
  booksPerBatch: number;
  /** Every title in the bucket list, in priority order. */
  rows: readonly DraftRow[];
  /** Copies the API said were taken: never offered or sent again from this draft. */
  takenCopyIds: readonly string[];
}

export type DraftRefusal =
  | 'UNKNOWN_TITLE'
  | 'COPY_ALREADY_PICKED'
  | 'COPY_TAKEN'
  | 'BATCH_FULL'
  | 'EMPTY'
  | 'TOO_MANY'
  | 'SHORT_NOT_ACCEPTED';

export type DraftResult<T> = { ok: true; value: T } | { ok: false; reason: DraftRefusal };

const ok = <T>(value: T): DraftResult<T> => ({ ok: true, value });
const refuse = <T>(reason: DraftRefusal): DraftResult<T> => ({ ok: false, reason });

/** Starts a draft from the API's proposal: its copies, in the subscriber's priority order. */
export function draftFromProposal(proposal: AllocationProposal): AllocationDraft {
  const rows = [...proposal.items]
    .sort((a, b) => a.priority - b.priority)
    .map<DraftRow>((item) => {
      const copy = item.copy ? { ...item.copy } : null;
      return {
        priority: item.priority,
        titleId: item.title.id,
        titleName: item.title.name,
        pick: copy,
        proposed: copy,
        skippedReason: item.skippedReason,
        taken: null,
      };
    });
  // Never start above N, even if a proposal ever offered more.
  let kept = 0;
  const capped = rows.map((row) => {
    if (row.pick === null) return row;
    kept += 1;
    return kept <= proposal.booksPerBatch ? row : { ...row, pick: null };
  });
  return {
    bucketListId: proposal.bucketListId,
    booksPerBatch: proposal.booksPerBatch,
    rows: capped,
    takenCopyIds: [],
  };
}

export function pickedCount(draft: AllocationDraft): number {
  return draft.rows.filter((row) => row.pick !== null).length;
}

/** How many fewer copies than N the batch would have. */
export function shortBy(draft: AllocationDraft): number {
  return Math.max(draft.booksPerBatch - pickedCount(draft), 0);
}

export function isFull(draft: AllocationDraft): boolean {
  return pickedCount(draft) >= draft.booksPerBatch;
}

/** Copy ids that may not be offered for `titleId`: picked for another title, or taken. */
export function unavailableIds(draft: AllocationDraft, titleId?: string): Set<string> {
  const ids = new Set(draft.takenCopyIds);
  for (const row of draft.rows) {
    if (row.pick && row.titleId !== titleId) ids.add(row.pick.id);
  }
  return ids;
}

/**
 * Puts `copy` in the batch for `titleId`: a swap when the title already has one, an add when it
 * doesn't. Refuses an add that would go past N, a copy already in the batch, and a taken copy.
 */
export function pickCopy(
  draft: AllocationDraft,
  titleId: string,
  copy: PickedCopy,
): DraftResult<AllocationDraft> {
  const row = draft.rows.find((candidate) => candidate.titleId === titleId);
  if (!row) return refuse('UNKNOWN_TITLE');
  if (draft.takenCopyIds.includes(copy.id)) return refuse('COPY_TAKEN');
  if (draft.rows.some((other) => other.titleId !== titleId && other.pick?.id === copy.id)) {
    return refuse('COPY_ALREADY_PICKED');
  }
  if (row.pick === null && isFull(draft)) return refuse('BATCH_FULL');
  return ok({
    ...draft,
    rows: draft.rows.map((candidate) =>
      candidate.titleId === titleId ? { ...candidate, pick: { ...copy }, taken: null } : candidate,
    ),
  });
}

/** Leaves a title out of the batch. */
export function removeCopy(draft: AllocationDraft, titleId: string): DraftResult<AllocationDraft> {
  if (!draft.rows.some((row) => row.titleId === titleId)) return refuse('UNKNOWN_TITLE');
  return ok({
    ...draft,
    rows: draft.rows.map((row) => (row.titleId === titleId ? { ...row, pick: null } : row)),
  });
}

/**
 * After a COPY_NOT_AVAILABLE answer: takes the named copies out of the batch, marks their titles
 * so staff can see what happened, and never offers those copies again from this draft.
 */
export function markTaken(draft: AllocationDraft, copyIds: readonly string[]): AllocationDraft {
  const taken = new Set(copyIds);
  return {
    ...draft,
    rows: draft.rows.map((row) =>
      row.pick && taken.has(row.pick.id) ? { ...row, pick: null, taken: row.pick } : row,
    ),
    takenCopyIds: [...new Set([...draft.takenCopyIds, ...copyIds])],
  };
}

/**
 * The confirm request. Copies go in priority order. A batch with fewer than N copies is sent only
 * when staff ticked "send it short" for exactly this count (`acceptedShortCount`).
 */
export function toConfirmBody(
  draft: AllocationDraft,
  acceptedShortCount: number | null,
): DraftResult<ConfirmAllocation> {
  const copyIds = draft.rows.flatMap((row) => (row.pick ? [row.pick.id] : []));
  if (copyIds.length === 0) return refuse('EMPTY');
  if (copyIds.length > draft.booksPerBatch) return refuse('TOO_MANY');
  if (new Set(copyIds).size !== copyIds.length) return refuse('COPY_ALREADY_PICKED');
  if (copyIds.some((id) => draft.takenCopyIds.includes(id))) return refuse('COPY_TAKEN');
  const short = copyIds.length < draft.booksPerBatch;
  if (short && acceptedShortCount !== copyIds.length) return refuse('SHORT_NOT_ACCEPTED');
  return ok({ bucketListId: draft.bucketListId, copyIds, allowShort: short });
}
