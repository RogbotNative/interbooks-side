import { BatchStatus, useListBatches, type BatchSummary } from '@bookz/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { useId } from 'react';
import { Link, useSearchParams } from 'react-router';
import { formatDate, humanize } from '../../components/preview';
import { searchTerm } from './search';
import { SearchForm } from './SearchForm';
import { fieldClass, fieldLabelClass, textLinkClass } from './ui/classes';
import { DataTable, type Column } from './ui/DataTable';
import { Pager } from './ui/Pager';
import { QueryState } from './ui/QueryState';
import { SectionTabs } from './ui/SectionTabs';
import { BatchStatusBadge } from './ui/StatusBadge';
import { useCursorPages } from './ui/useCursorPages';

const STATUSES = Object.values(BatchStatus);

/** Only a real BatchStatus from the address bar reaches the API; anything else means "all". */
function statusFrom(value: string | null): BatchStatus | undefined {
  return STATUSES.find((status) => status === value);
}

const columns: Column<BatchSummary>[] = [
  {
    header: 'Batch',
    cell: (batch) => (
      <Link to={`/batches/${batch.id}`} className={textLinkClass}>
        {batch.reference}
      </Link>
    ),
  },
  { header: 'Subscriber', cell: (batch) => batch.subscriber.name },
  { header: 'City', cell: (batch) => batch.city ?? '—' },
  { header: 'Status', cell: (batch) => <BatchStatusBadge status={batch.status} /> },
  { header: 'Books', numeric: true, cell: (batch) => batch.copyCount },
  { header: 'Created', cell: (batch) => formatDate(batch.createdAt) },
  { header: 'Delivered', cell: (batch) => formatDate(batch.deliveredAt) },
  { header: 'Last change', cell: (batch) => formatDate(batch.updatedAt) },
];

/** /batches/all: every batch, most recently changed first, by status or search. */
export function BatchListPage() {
  const [params, setParams] = useSearchParams();
  const status = statusFrom(params.get('status'));
  const q = searchTerm(params.get('q'));
  const pages = useCursorPages(`${status ?? ''}|${q ?? ''}`);
  const batches = useListBatches(
    { status, q, cursor: pages.cursor },
    { query: { placeholderData: keepPreviousData } },
  );
  const statusId = useId();

  function update(next: { status?: BatchStatus | undefined; q?: string | undefined }) {
    const merged = { status, q, ...next };
    const search = new URLSearchParams();
    if (merged.status) search.set('status', merged.status);
    if (merged.q) search.set('q', merged.q);
    setParams(search);
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionTabs />

      <div className="flex flex-wrap items-end gap-6">
        <div className="flex flex-col gap-1">
          <label htmlFor={statusId} className={fieldLabelClass}>
            Status
          </label>
          <select
            id={statusId}
            value={status ?? ''}
            onChange={(event) => update({ status: statusFrom(event.target.value) })}
            className={fieldClass}
          >
            <option value="">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option} value={option}>
                {humanize(option)}
              </option>
            ))}
          </select>
        </div>
        <SearchForm
          key={q ?? ''}
          label="Search by batch or subscriber"
          value={q}
          onSearch={(term) => update({ q: term })}
        />
      </div>

      <QueryState
        query={batches}
        label="batches"
        isEmpty={(page) => page.items.length === 0 && pages.page === 1}
        empty={
          status || q
            ? 'No batches match these filters.'
            : 'No batches yet. They appear here once an allocation is confirmed.'
        }
      >
        {(page) => (
          <div className="flex flex-col gap-4">
            <DataTable
              caption={status ? `${humanize(status)} batches` : 'All batches'}
              rows={page.items}
              rowKey={(batch) => batch.id}
              columns={columns}
            />
            <Pager
              label="Batches"
              page={pages.page}
              nextCursor={page.nextCursor}
              busy={batches.isPlaceholderData}
              onPrevious={pages.previous}
              onNext={pages.next}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}
