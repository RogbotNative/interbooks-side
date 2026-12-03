import {
  getListCopiesQueryKey,
  useConfirmAllocation,
  useGetAllocationProposal,
  useGetBucketList,
  type AllocationProposal,
  type BucketList,
} from '@bookz/api-client';
import { Button } from '@bookz/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatDate, humanize } from '../../components/preview';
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
  type DraftRefusal,
  type DraftRow,
  type PickedCopy,
} from './allocationDraft';
import { CopyPicker } from './CopyPicker';
import { apiErrorOf, isOutcomeUnknown, openBatchId, takenCopyIds } from './errors';
import { panelClass, secondaryButtonClass, textLinkClass } from './ui/classes';
import { Notice } from './ui/Notice';
import { QueryState } from './ui/QueryState';
import { Badge } from './ui/StatusBadge';

/** What the last confirm attempt ran into; shown until the next attempt. */
type Failure =
  | { kind: 'taken'; copies: { code: string; titleName: string }[] }
  | { kind: 'taken-unknown' }
  | { kind: 'open-batch'; batchId: string | null; message: string }
  | { kind: 'not-submitted' }
  | { kind: 'forbidden' }
  | { kind: 'unknown' }
  | { kind: 'refused'; message: string }
  | { kind: 'local'; reason: DraftRefusal };

const refusalText: Record<DraftRefusal, string> = {
  UNKNOWN_TITLE: 'That title isn’t in this bucket list.',
  COPY_ALREADY_PICKED: 'That copy is already in this batch for another title.',
  COPY_TAKEN: 'That copy was taken by another allocation.',
  BATCH_FULL: 'The batch is full. Remove a title first.',
  EMPTY: 'Pick at least one copy.',
  TOO_MANY: 'The batch has more copies than the plan allows.',
  SHORT_NOT_ACCEPTED: 'Tick “Send it short” to confirm fewer books than the plan’s batch size.',
};

/** /batches/allocate/:bucketListId: the API's proposal, staff's changes, and confirm. */
export function AllocatePage() {
  const { bucketListId = '' } = useParams();
  // gcTime 0: a new visit never starts the draft from a cached, possibly stale proposal.
  const proposal = useGetAllocationProposal(bucketListId, { query: { gcTime: 0 } });
  const list = useGetBucketList(bucketListId);
  const loadError = proposal.data === undefined ? apiErrorOf(proposal.error) : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/batches" className={textLinkClass}>
          Back to the allocation queue
        </Link>
      </div>
      {loadError?.code === 'BUCKET_LIST_NOT_SUBMITTED' ? (
        <NotSubmittedNotice announce="alert" />
      ) : (
        <QueryState
          query={proposal}
          label="the allocation proposal"
          notFound="There is no bucket list at this address. Go back to the queue and pick one."
        >
          {(data) => (
            <AllocationEditor
              key={data.bucketListId}
              proposal={data}
              list={list.data}
              proposalError={proposal.error}
              refresh={async () => {
                const [fresh] = await Promise.all([proposal.refetch(), list.refetch()]);
                return fresh.data;
              }}
            />
          )}
        </QueryState>
      )}
    </div>
  );
}

function NotSubmittedNotice({ announce }: { announce: 'alert' | 'none' }) {
  return (
    <Notice
      tone="error"
      title="This bucket list isn’t waiting for allocation any more"
      announce={announce}
    >
      <p>It may have been allocated by someone else or returned to the subscriber.</p>
      <Link to="/batches" className={textLinkClass}>
        Go to the allocation queue
      </Link>
    </Notice>
  );
}

function AllocationEditor({
  proposal,
  list,
  proposalError,
  refresh,
}: {
  /** The latest proposal: the draft starts from the first one and later ones only suggest. */
  proposal: AllocationProposal;
  list: BucketList | undefined;
  proposalError: unknown;
  /** Refetches the proposal and the bucket list; resolves with the fresh proposal. */
  refresh: () => Promise<AllocationProposal | undefined>;
}) {
  const [draft, setDraft] = useState<AllocationDraft>(() => draftFromProposal(proposal));
  /** The batch size staff agreed to send short; any other count needs a fresh tick. */
  const [shortAccepted, setShortAccepted] = useState<number | null>(null);
  const [openPicker, setOpenPicker] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [rowProblem, setRowProblem] = useState<string | null>(null);
  const inFlight = useRef(false);
  const confirm = useConfirmAllocation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const shortId = useId();

  const n = draft.booksPerBatch;
  const count = pickedCount(draft);
  const short = shortBy(draft);
  const full = isFull(draft);
  const submitting = confirm.isPending;
  const name = proposal.subscriber.name;
  // TODO(CONTRACT): AllocationProposal has hasOutgoingBatch but not the batch's id, so the link
  // to it comes from getBucketList. Adding `outgoingBatch` to the proposal would need one call.
  const outgoing = list?.outgoingBatch ?? null;
  // Either source saying so is enough to hold confirm (BR-03, swap rule); the API refuses anyway.
  const hasOutgoing = proposal.hasOutgoingBatch || outgoing !== null;
  const nothingAllocatable = draft.rows.every(
    (row) => row.pick === null && row.skippedReason === 'NO_AVAILABLE_COPY',
  );
  const shortTicked = short > 0 && shortAccepted === count;
  const notSubmitted = apiErrorOf(proposalError)?.code === 'BUCKET_LIST_NOT_SUBMITTED';
  const blocker = notSubmitted
    ? 'This bucket list isn’t waiting for allocation any more.'
    : hasOutgoing
      ? `Confirm is off while ${name} has a batch going out or at home.`
      : count === 0
        ? refusalText.EMPTY
        : short > 0 && !shortTicked
          ? refusalText.SHORT_NOT_ACCEPTED
          : null;

  function change(result: ReturnType<typeof pickCopy>) {
    if (result.ok) {
      setDraft(result.value);
      setRowProblem(null);
    } else {
      setRowProblem(refusalText[result.reason]);
    }
  }

  function onPick(row: DraftRow, copy: PickedCopy) {
    change(pickCopy(draft, row.titleId, copy));
    setOpenPicker(null);
    document.getElementById(`title-${row.titleId}`)?.focus();
  }

  function resetToProposal(latest: AllocationProposal) {
    // Copies the API already said were taken stay out, even if a stale proposal suggests one.
    setDraft(markTaken(draftFromProposal(latest), draft.takenCopyIds));
    setOpenPicker(null);
    setRowProblem(null);
  }

  function onConfirm() {
    // Two quick clicks arrive before React re-renders the busy button: the ref stops the second.
    // TODO(CONTRACT): confirmAllocation takes no Idempotency-Key. A retried POST is caught today only
    // by the API's OPEN_BATCH_EXISTS check (one outgoing batch per subscriber, BR-03 swap rule).
    if (inFlight.current) return;
    const body = toConfirmBody(draft, shortAccepted);
    if (!body.ok) {
      setFailure({ kind: 'local', reason: body.reason });
      return;
    }
    inFlight.current = true;
    setFailure(null);
    setRowProblem(null);
    setOpenPicker(null);
    const sent = draft;
    confirm.mutate(
      { data: body.value },
      {
        onSuccess: (batch) => {
          void queryClient.invalidateQueries();
          void navigate(`/batches/${batch.id}`, { state: { confirmed: batch.reference } });
        },
        onError: (error) => void recover(error, sent),
        onSettled: () => {
          inFlight.current = false;
        },
      },
    );
  }

  /** Shows what went wrong, then refreshes, so staff always continue from the API's view. */
  async function recover(error: unknown, sent: AllocationDraft) {
    const apiError = apiErrorOf(error);
    // Whatever happened, staff agree to a short batch again for what they send next.
    setShortAccepted(null);
    if (isOutcomeUnknown(error)) {
      setFailure({ kind: 'unknown' });
      await refresh();
      return;
    }
    switch (apiError?.code) {
      case 'COPY_NOT_AVAILABLE': {
        const ids = takenCopyIds(apiError) ?? [];
        void queryClient.invalidateQueries({ queryKey: getListCopiesQueryKey() });
        const takenRows = sent.rows.filter((row) => row.pick && ids.includes(row.pick.id));
        if (takenRows.length === 0) {
          // The answer names no copy we sent: start again from a fresh proposal.
          setFailure({ kind: 'taken-unknown' });
          const fresh = await refresh();
          if (fresh) setDraft(markTaken(draftFromProposal(fresh), [...sent.takenCopyIds, ...ids]));
          return;
        }
        setDraft((current) => markTaken(current, ids));
        setFailure({
          kind: 'taken',
          copies: takenRows.map((row) => ({ code: row.pick!.code, titleName: row.titleName })),
        });
        await refresh();
        return;
      }
      case 'OPEN_BATCH_EXISTS':
        setFailure({
          kind: 'open-batch',
          batchId: openBatchId(apiError),
          message: apiError.message,
        });
        break;
      case 'BUCKET_LIST_NOT_SUBMITTED':
        setFailure({ kind: 'not-submitted' });
        break;
      case 'FORBIDDEN':
        setFailure({ kind: 'forbidden' });
        break;
      default:
        if (apiError?.status === 403) setFailure({ kind: 'forbidden' });
        else setFailure({ kind: 'refused', message: apiError?.message ?? 'The API refused it.' });
    }
    await refresh();
  }

  /** The fresh proposal's copy for a title whose copy was taken, if it is still free to use. */
  function suggestionFor(row: DraftRow): PickedCopy | null {
    const copy = proposal.items.find((item) => item.title.id === row.titleId)?.copy ?? null;
    if (!copy || unavailableIds(draft, row.titleId).has(copy.id)) return null;
    return copy;
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="allocate-title" className="flex flex-col gap-1">
        <h2 id="allocate-title" className="font-serif text-subheading text-ink">
          Batch for {name}
        </h2>
        <p className="text-body text-muted">
          {[
            list?.planName,
            `${n} books a batch`,
            list?.city,
            list?.submittedAt ? `submitted ${formatDate(list.submittedAt)}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="text-body-small text-muted">
          The proposal follows the subscriber’s order and picks the best available copy of each
          title. Nothing is reserved until you confirm.
        </p>
      </section>

      {failure ? <FailureNotice failure={failure} name={name} /> : null}

      {hasOutgoing ? (
        <Notice tone="warning" title={`${name} already has a batch going out`} announce="none">
          <p>
            A new batch can be confirmed only once the current one is on its way back (swap rule,
            BR-03).
          </p>
          {outgoing ? (
            <Link to={`/batches/${outgoing.id}`} className={textLinkClass}>
              See {outgoing.reference} ({humanize(outgoing.status).toLowerCase()})
            </Link>
          ) : null}
        </Notice>
      ) : null}

      {notSubmitted ? (
        failure?.kind === 'not-submitted' ? null : (
          <NotSubmittedNotice announce="none" />
        )
      ) : proposalError ? (
        <Notice tone="warning" title="Couldn’t refresh the proposal" announce="none">
          What you see may be out of date. The API checks every copy again when you confirm.
        </Notice>
      ) : null}

      {nothingAllocatable ? (
        <Notice tone="info" title="No title in this list has an available copy" announce="none">
          Nothing can be allocated now. Check again after returns are inspected.
        </Notice>
      ) : null}

      <ol aria-label="Titles in priority order" className="flex flex-col gap-3">
        {draft.rows.map((row) => {
          const item = list?.items.find((candidate) => candidate.title.id === row.titleId);
          const pickerId = `picker-${row.titleId}`;
          const suggestion = row.pick === null && row.taken ? suggestionFor(row) : null;
          const pickerOpen = openPicker === row.titleId;
          return (
            <li key={row.titleId} className="rounded-xl border border-sand bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-label uppercase text-muted">Choice {row.priority}</p>
                  <h3
                    id={`title-${row.titleId}`}
                    tabIndex={-1}
                    className="font-serif text-title text-ink focus:outline-none"
                  >
                    {row.titleName}
                  </h3>
                  {item ? (
                    <p className="text-body-small text-muted">
                      {item.authors.join(', ')}
                      {item.authors.length > 0 ? ' · ' : ''}
                      {item.availableCopies === 1
                        ? '1 copy available'
                        : `${item.availableCopies} copies available`}
                    </p>
                  ) : null}
                  <RowStatus row={row} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestion ? (
                    <Button
                      label={`Use ${suggestion.code}`}
                      variant="secondary"
                      accessibilityLabel={`Use ${suggestion.code} for ${row.titleName}`}
                      disabled={submitting || full}
                      onPress={() => change(pickCopy(draft, row.titleId, suggestion))}
                    />
                  ) : null}
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    aria-expanded={pickerOpen}
                    aria-controls={pickerOpen ? pickerId : undefined}
                    aria-label={
                      row.pick
                        ? `Swap the copy of ${row.titleName}`
                        : `${row.taken ? 'Pick another copy' : 'Add a copy'} of ${row.titleName}`
                    }
                    disabled={submitting || (row.pick === null && full)}
                    onClick={() => setOpenPicker(pickerOpen ? null : row.titleId)}
                  >
                    {row.pick ? 'Swap copy' : row.taken ? 'Pick another copy' : 'Add a copy'}
                  </button>
                  {row.pick ? (
                    <Button
                      label="Remove"
                      variant="secondary"
                      accessibilityLabel={`Remove ${row.titleName} from the batch`}
                      disabled={submitting}
                      onPress={() => change(removeCopy(draft, row.titleId))}
                    />
                  ) : null}
                </div>
              </div>
              {pickerOpen && !submitting ? (
                <CopyPicker
                  id={pickerId}
                  titleId={row.titleId}
                  titleName={row.titleName}
                  exclude={
                    new Set([
                      ...unavailableIds(draft, row.titleId),
                      ...(row.pick ? [row.pick.id] : []),
                    ])
                  }
                  onPick={(copy) => onPick(row, copy)}
                  onClose={() => setOpenPicker(null)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      <section
        aria-label="Confirm the batch"
        className={`${panelClass} sticky bottom-0 flex flex-col gap-3`}
      >
        <p role="status" className="text-body font-bold text-ink">
          {count} of {n} books in this batch
        </p>
        {rowProblem ? (
          <p role="alert" className="text-body-small text-ink">
            {rowProblem}
          </p>
        ) : null}
        {full ? (
          <p className="text-body-small text-muted">
            The batch is full. To add a title, remove one first.
          </p>
        ) : null}
        {short > 0 && count > 0 && !hasOutgoing ? (
          <div className="flex min-h-11 items-center gap-3">
            <input
              id={shortId}
              type="checkbox"
              className="size-5 accent-forest"
              checked={shortTicked}
              disabled={submitting}
              onChange={(event) => setShortAccepted(event.target.checked ? count : null)}
            />
            <label htmlFor={shortId} className="text-body text-ink">
              Send it short: {short} {short === 1 ? 'book' : 'books'} fewer than the plan’s {n}
            </label>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            label="Confirm batch"
            size="lg"
            loading={submitting}
            disabled={blocker !== null}
            onPress={onConfirm}
          />
          <Button
            label="Reset to the proposal"
            variant="secondary"
            disabled={submitting}
            onPress={() => resetToProposal(proposal)}
          />
        </div>
        {blocker && !submitting ? <p className="text-body-small text-muted">{blocker}</p> : null}
      </section>
    </div>
  );
}

function RowStatus({ row }: { row: DraftRow }) {
  if (row.pick) {
    const changed = row.pick.id !== row.proposed?.id;
    return (
      <p className="flex flex-wrap items-center gap-2 text-body text-ink">
        <span>
          Sending <strong>{row.pick.code}</strong> · {humanize(row.pick.condition)}
        </span>
        {changed ? <Badge tone="info">{row.proposed ? 'Swapped' : 'Added'}</Badge> : null}
      </p>
    );
  }
  if (row.taken) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-body text-ink">
        <Badge tone="danger">Taken meanwhile</Badge>
        <span>{row.taken.code} was taken by another allocation.</span>
      </p>
    );
  }
  return (
    <p className="text-body text-muted">
      {row.skippedReason === 'NO_AVAILABLE_COPY' ? 'No available copy' : 'Not in this batch'}
    </p>
  );
}

function FailureNotice({ failure, name }: { failure: Failure; name: string }) {
  switch (failure.kind) {
    case 'taken':
      return (
        <Notice
          tone="error"
          title="Nothing was confirmed: some copies were taken meanwhile"
          announce="alert"
        >
          <p>
            Another allocation took{' '}
            {failure.copies.map((copy) => `${copy.code} (${copy.titleName})`).join(', ')}. The
            proposal has been refreshed. For each title marked “Taken meanwhile”, use the suggested
            copy, pick another, or leave it out. Then confirm again.
          </p>
        </Notice>
      );
    case 'taken-unknown':
      return (
        <Notice
          tone="error"
          title="Nothing was confirmed: some copies were taken meanwhile"
          announce="alert"
        >
          <p>The batch has been reset to a fresh proposal. Check it, then confirm again.</p>
        </Notice>
      );
    case 'open-batch':
      return (
        <Notice
          tone="error"
          title={`Nothing was confirmed: ${name} already has a batch going out`}
          announce="alert"
        >
          <p>{failure.message}</p>
          {failure.batchId ? (
            <Link to={`/batches/${failure.batchId}`} className={textLinkClass}>
              See that batch
            </Link>
          ) : null}
        </Notice>
      );
    case 'not-submitted':
      return <NotSubmittedNotice announce="alert" />;
    case 'forbidden':
      return (
        <Notice tone="error" title="Your role can’t confirm allocations" announce="alert">
          <p>Nothing was confirmed. If you need to allocate batches, ask a Super Admin.</p>
        </Notice>
      );
    case 'unknown':
      return (
        <Notice
          tone="error"
          title="We couldn’t tell whether the batch was confirmed"
          announce="alert"
        >
          <p>
            The API didn’t answer. The page has been refreshed: if the batch went through, a notice
            below says {name} already has a batch going out. Check the{' '}
            <Link to="/batches/all" className={textLinkClass}>
              Batches
            </Link>{' '}
            list before you confirm again.
          </p>
        </Notice>
      );
    case 'refused':
      return (
        <Notice tone="error" title="Nothing was confirmed" announce="alert">
          <p>{failure.message}</p>
        </Notice>
      );
    case 'local':
      return (
        <Notice tone="error" title="Nothing was sent" announce="alert">
          <p>{refusalText[failure.reason]}</p>
        </Notice>
      );
  }
}
