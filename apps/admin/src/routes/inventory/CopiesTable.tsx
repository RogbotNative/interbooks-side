import { useListCopies, type ListCopiesParams } from '@bookz/api-client';
import type { Copy } from '@bookz/schemas';
import { keepPreviousData } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
  formatDate,
  formatDateTime,
  PreviewTable,
  type PreviewColumn,
} from '../../components/preview';
import { conditionLabels } from './labels';
import { textLinkClass } from './ui/classes';
import { Pager } from './ui/Pager';
import { QueryState } from './ui/QueryState';
import { CopyStatusBadge } from './ui/StatusBadge';
import { useCursorPages } from './useCursorPages';

export interface CopiesTableProps {
  /** The search and filters to send; paging is handled here. */
  params: Omit<ListCopiesParams, 'cursor' | 'limit'>;
  caption: string;
  /** Show the title column (left out on a title's own page). */
  showTitle: boolean;
  filtered?: boolean;
  onClearFilters?: () => void;
  empty?: string;
}

/** A page of copies with their status badges, condition and open batch. Read-only rows. */
export function CopiesTable({
  params,
  caption,
  showTitle,
  filtered,
  onClearFilters,
  empty,
}: CopiesTableProps) {
  const pages = useCursorPages(JSON.stringify(params));
  const copies = useListCopies(
    { ...params, cursor: pages.cursor },
    { query: { placeholderData: keepPreviousData } },
  );

  const columns: PreviewColumn<Copy>[] = [
    {
      header: 'Code',
      cell: (copy) => <span className="font-semibold tabular-nums">{copy.code}</span>,
    },
    ...(showTitle
      ? [
          {
            header: 'Title',
            cell: (copy: Copy) => (
              <Link to={`/inventory/titles/${copy.title.id}`} className={textLinkClass}>
                {copy.title.name}
              </Link>
            ),
          },
        ]
      : []),
    { header: 'Status', cell: (copy) => <CopyStatusBadge status={copy.status} /> },
    { header: 'Condition', cell: (copy) => conditionLabels[copy.condition] },
    {
      header: 'Open batch',
      cell: (copy) =>
        copy.currentBatch
          ? `${copy.currentBatch.reference} · ${copy.currentBatch.subscriberName}`
          : '—',
    },
    { header: 'Acquired', cell: (copy) => formatDate(copy.acquiredOn) },
    { header: 'Updated', cell: (copy) => formatDateTime(copy.updatedAt) },
  ];

  return (
    <QueryState
      query={copies}
      label="copies"
      isEmpty={(page) => page.items.length === 0}
      filtered={filtered}
      onClearFilters={onClearFilters}
      empty={empty}
    >
      {(page) => (
        <>
          <PreviewTable
            caption={caption}
            rows={page.items}
            rowKey={(copy) => copy.id}
            columns={columns}
          />
          <Pager
            label="Copies"
            page={pages.page}
            hasPrevious={pages.hasPrevious}
            hasNext={page.nextCursor !== null}
            onPrevious={pages.previous}
            onNext={() => page.nextCursor && pages.next(page.nextCursor)}
            busy={copies.isPlaceholderData}
          />
        </>
      )}
    </QueryState>
  );
}
