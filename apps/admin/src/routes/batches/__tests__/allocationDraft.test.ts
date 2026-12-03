import type { AllocationProposal } from '@bookz/api-client';
import { describe, expect, it } from 'vitest';
import {
  draftFromProposal,
  isFull,
  markTaken,
  pickCopy,
  pickedCount,
  removeCopy,
  shortBy,
  toConfirmBody,
  unavailableIds,
  type AllocationDraft,
  type DraftResult,
} from '../allocationDraft';

const LIST = '00000000-0000-4000-8000-000000000001';

const title = (n: number) => ({ id: `title-${n}`, name: `Title ${n}` });
const copy = (n: number, suffix = '') => ({
  id: `copy-${n}${suffix}`,
  code: `BKZ-${String(n).padStart(6, '0')}`,
  condition: 'GOOD' as const,
});

/** A list of 7 titles for a plan of N = 6: 1–6 proposed, 7 skipped as BATCH_FULL. */
function proposal(overrides: Partial<AllocationProposal> = {}): AllocationProposal {
  return {
    bucketListId: LIST,
    subscriber: { id: 'sub-1', name: 'Meera Iyer' },
    booksPerBatch: 6,
    items: [
      ...[1, 2, 3, 4, 5, 6].map((n) => ({
        priority: n,
        title: title(n),
        copy: copy(n),
        skippedReason: null,
      })),
      { priority: 7, title: title(7), copy: null, skippedReason: 'BATCH_FULL' as const },
    ],
    proposedCopyIds: [1, 2, 3, 4, 5, 6].map((n) => `copy-${n}`),
    shortBy: 0,
    hasOutgoingBatch: false,
    ...overrides,
  };
}

function unwrap<T>(result: DraftResult<T>): T {
  if (!result.ok) throw new Error(`Refused: ${result.reason}`);
  return result.value;
}

describe('allocation draft', () => {
  it('starts from the proposal, in priority order', () => {
    const shuffled = proposal();
    shuffled.items = [...shuffled.items].reverse();
    const draft = draftFromProposal(shuffled);

    expect(draft.rows.map((row) => row.priority)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(pickedCount(draft)).toBe(6);
    expect(isFull(draft)).toBe(true);
    expect(draft.rows[6]).toMatchObject({ pick: null, skippedReason: 'BATCH_FULL' });
  });

  it('never starts above N, even if a proposal offered more (BR-01)', () => {
    const tooMany = proposal({ booksPerBatch: 6 });
    tooMany.items[6] = { priority: 7, title: title(7), copy: copy(7), skippedReason: null };
    const draft = draftFromProposal(tooMany);

    expect(pickedCount(draft)).toBe(6);
    expect(draft.rows[6]!.pick).toBeNull();
  });

  it('swaps a copy for another copy of the same title', () => {
    const draft = unwrap(pickCopy(draftFromProposal(proposal()), 'title-2', copy(2, 'b')));

    expect(draft.rows[1]!.pick?.id).toBe('copy-2b');
    expect(draft.rows[1]!.proposed?.id).toBe('copy-2');
    expect(pickedCount(draft)).toBe(6);
  });

  it('removes a title, which leaves the batch short', () => {
    const draft = unwrap(removeCopy(draftFromProposal(proposal()), 'title-3'));

    expect(draft.rows[2]!.pick).toBeNull();
    expect(shortBy(draft)).toBe(1);
  });

  it('adds a skipped title once there is room', () => {
    const removed = unwrap(removeCopy(draftFromProposal(proposal()), 'title-3'));
    const draft = unwrap(pickCopy(removed, 'title-7', copy(7)));

    expect(draft.rows[6]!.pick?.id).toBe('copy-7');
    expect(pickedCount(draft)).toBe(6);
  });

  describe('refuses', () => {
    it('an add past N (BR-01)', () => {
      expect(pickCopy(draftFromProposal(proposal()), 'title-7', copy(7))).toEqual({
        ok: false,
        reason: 'BATCH_FULL',
      });
    });

    it('a copy already picked for another title', () => {
      const draft = unwrap(removeCopy(draftFromProposal(proposal()), 'title-3'));

      expect(pickCopy(draft, 'title-3', copy(2))).toEqual({
        ok: false,
        reason: 'COPY_ALREADY_PICKED',
      });
    });

    it('a title that is not in the bucket list', () => {
      const draft = draftFromProposal(proposal());

      expect(pickCopy(draft, 'title-99', copy(99))).toEqual({
        ok: false,
        reason: 'UNKNOWN_TITLE',
      });
      expect(removeCopy(draft, 'title-99')).toEqual({ ok: false, reason: 'UNKNOWN_TITLE' });
    });

    it('a copy the API said was taken', () => {
      const draft = markTaken(draftFromProposal(proposal()), ['copy-2']);

      expect(pickCopy(draft, 'title-2', copy(2))).toEqual({ ok: false, reason: 'COPY_TAKEN' });
    });
  });

  it('marks taken copies, takes them out and hides them from the picker', () => {
    const draft = markTaken(draftFromProposal(proposal()), ['copy-2', 'copy-unknown']);

    expect(draft.rows[1]).toMatchObject({ pick: null, taken: { code: 'BKZ-000002' } });
    expect(pickedCount(draft)).toBe(5);
    expect(unavailableIds(draft, 'title-2').has('copy-2')).toBe(true);
    // Picking again clears the mark.
    const repicked = unwrap(pickCopy(draft, 'title-2', copy(2, 'b')));
    expect(repicked.rows[1]).toMatchObject({ pick: { id: 'copy-2b' }, taken: null });
  });

  it('lists the copies picked for other titles as unavailable, but not this title’s own', () => {
    const ids = unavailableIds(draftFromProposal(proposal()), 'title-1');

    expect(ids.has('copy-1')).toBe(false);
    expect(ids.has('copy-2')).toBe(true);
  });

  describe('the confirm request', () => {
    it('sends a full batch in priority order, not as short', () => {
      expect(unwrap(toConfirmBody(draftFromProposal(proposal()), null))).toEqual({
        bucketListId: LIST,
        copyIds: ['copy-1', 'copy-2', 'copy-3', 'copy-4', 'copy-5', 'copy-6'],
        allowShort: false,
      });
    });

    it('refuses a short batch unless staff accepted exactly this count', () => {
      const draft = unwrap(removeCopy(draftFromProposal(proposal()), 'title-3'));

      expect(toConfirmBody(draft, null)).toEqual({ ok: false, reason: 'SHORT_NOT_ACCEPTED' });
      expect(toConfirmBody(draft, 4)).toEqual({ ok: false, reason: 'SHORT_NOT_ACCEPTED' });
      expect(unwrap(toConfirmBody(draft, 5))).toMatchObject({ allowShort: true });
    });

    it('refuses an empty batch', () => {
      let draft: AllocationDraft = draftFromProposal(proposal());
      for (const n of [1, 2, 3, 4, 5, 6]) draft = unwrap(removeCopy(draft, `title-${n}`));

      expect(toConfirmBody(draft, 0)).toEqual({ ok: false, reason: 'EMPTY' });
    });

    it('refuses more than N, however the draft got there', () => {
      const draft = draftFromProposal(proposal());
      const forced: AllocationDraft = {
        ...draft,
        rows: draft.rows.map((row) => (row.priority === 7 ? { ...row, pick: copy(7) } : row)),
      };

      expect(toConfirmBody(forced, 7)).toEqual({ ok: false, reason: 'TOO_MANY' });
    });

    it('refuses a copy twice, however the draft got there', () => {
      const draft = draftFromProposal(proposal());
      const forced: AllocationDraft = {
        ...draft,
        rows: draft.rows.map((row) => (row.priority === 2 ? { ...row, pick: copy(1) } : row)),
      };

      expect(toConfirmBody(forced, null)).toEqual({ ok: false, reason: 'COPY_ALREADY_PICKED' });
    });
  });
});
