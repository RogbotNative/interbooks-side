import {
  useListBucketLists,
  type BucketListSummary,
  type ListBucketListsQueue,
} from '@bookz/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { formatDate } from '../../components/preview';
import { secondaryLinkClass } from '../../components/shell/styles';
import { searchTerm } from './search';
import { SearchForm } from './SearchForm';
import { focusRing, textLinkClass } from './ui/classes';
import { DataTable, type Column } from './ui/DataTable';
import { Pager } from './ui/Pager';
import { QueryState } from './ui/QueryState';
import { SectionTabs } from './ui/SectionTabs';
import { useCursorPages } from './ui/useCursorPages';
import { BatchStatusBadge } from './ui/StatusBadge';

const QUEUES: readonly { value: ListBucketListsQueue; label: string; empty: string }[] = [
  {
    value: 'AWAITING_ALLOCATION',
    label: 'Awaiting allocation',
    empty: 'No bucket lists are waiting for allocation.',
  },
  {
    value: 'ALLOCATED',
    label: 'Allocated, not yet dispatched',
    empty: 'No allocated bucket lists are waiting for dispatch.',
  },
];

function queueFrom(value: string | null): ListBucketListsQueue {
  return value === 'ALLOCATED' ? 'ALLOCATED' : 'AWAITING_ALLOCATION';
}

const subscriberColumns: Column<BucketListSummary>[] = [
  { header: 'Subscriber', cell: (list) => list.subscriber.name },
  { header: 'City', cell: (list) => list.city ?? '—' },
  {
    header: 'Plan',
    cell: (list) =>
      list.planName === null
        ? '—'
        : `${list.planName}${list.booksPerBatch === null ? '' : ` · ${list.booksPerBatch} a batch`}`,
  },
  { header: 'Titles', numeric: true, cell: (list) => list.itemCount },
];

const awaitingColumns: Column<BucketListSummary>[] = [
  ...subscriberColumns,
  { header: 'With a copy', numeric: true, cell: (list) => list.allocatableCount },
  { header: 'Submitted', cell: (list) => formatDate(list.submittedAt) },
  {
    header: 'Action',
    cell: (list) => (
      <Link
        to={`/batches/allocate/${list.id}`}
        className={secondaryLinkClass}
        aria-label={`Allocate a batch for ${list.subscriber.name}`}
      >
        Allocate
      </Link>
    ),
  },
];

const allocatedColumns: Column<BucketListSummary>[] = [
  ...subscriberColumns,
  { header: 'Submitted', cell: (list) => formatDate(list.submittedAt) },
  {
    header: 'Batch',
    cell: (list) =>
      list.outgoingBatch ? (
        <span className="inline-flex items-center gap-2">
          <Link to={`/batches/${list.outgoingBatch.id}`} className={textLinkClass}>
            {list.outgoingBatch.reference}
          </Link>
          <BatchStatusBadge status={list.outgoingBatch.status} />
        </span>
      ) : (
        '—'
      ),
  },
];

/** /batches: submitted bucket lists, oldest first, waiting for a batch (BR-02, BR-04). */
export function QueuePage() {
  const [params, setParams] = useSearchParams();
  const queue = queueFrom(params.get('queue'));
  const q = searchTerm(params.get('q'));
  const pages = useCursorPages(`${queue}|${q ?? ''}`);
  const lists = useListBucketLists(
    { queue, q, cursor: pages.cursor },
    { query: { placeholderData: keepPreviousData } },
  );
  const current = QUEUES.find((option) => option.value === queue)!;

  function update(next: { queue?: ListBucketListsQueue; q?: string | undefined }) {
    const merged = { queue, q, ...next };
    const search = new URLSearchParams();
    if (merged.queue !== 'AWAITING_ALLOCATION') search.set('queue', merged.queue);
    if (merged.q) search.set('q', merged.q);
    setParams(search);
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionTabs />

      <div role="group" aria-label="Which bucket lists" className="flex flex-wrap gap-2">
        {QUEUES.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === queue}
            onClick={() => update({ queue: option.value })}
            className={`inline-flex min-h-11 items-center rounded-pill border-[1.5px] px-4 text-button font-bold ${focusRing} ${
              option.value === queue
                ? 'border-forest bg-forest text-white'
                : 'border-sand bg-surface text-ink hover:bg-background'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <SearchForm
        key={q ?? ''}
        label="Search by subscriber name or phone"
        value={q}
        onSearch={(term) => update({ q: term })}
      />

      <QueryState
        query={lists}
        label="bucket lists"
        isEmpty={(page) => page.items.length === 0 && pages.page === 1}
        empty={q ? `No bucket lists match “${q}”.` : current.empty}
      >
        {(page) => (
          <div className="flex flex-col gap-4">
            <DataTable
              caption={current.label}
              rows={page.items}
              rowKey={(list) => list.id}
              columns={queue === 'ALLOCATED' ? allocatedColumns : awaitingColumns}
            />
            <Pager
              label="Bucket lists"
              page={pages.page}
              nextCursor={page.nextCursor}
              busy={lists.isPlaceholderData}
              onPrevious={pages.previous}
              onNext={pages.next}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}
