import { useGetBatch, type Batch, type BatchItem, type BatchTaskRef } from '@bookz/api-client';
import { Link, useLocation, useParams } from 'react-router';
import { formatDate, formatDateTime, humanize } from '../../components/preview';
import { textLinkClass } from './ui/classes';
import { DataTable, type Column } from './ui/DataTable';
import { Notice } from './ui/Notice';
import { QueryState } from './ui/QueryState';
import { BatchStatusBadge, CopyStatusBadge } from './ui/StatusBadge';

const copyColumns: Column<BatchItem>[] = [
  { header: 'Copy', cell: (item) => item.code },
  { header: 'Title', cell: (item) => item.title.name },
  { header: 'Copy status', cell: (item) => <CopyStatusBadge status={item.copyStatus} /> },
  { header: 'Condition', cell: (item) => humanize(item.condition) },
  {
    header: 'Inspection',
    cell: (item) =>
      item.inspection ? (
        <span>
          {humanize(item.inspection.outcome)}
          {item.inspection.note ? `: ${item.inspection.note}` : ''}
          <span className="block text-caption text-muted">
            {item.inspection.inspectedByName}, {formatDateTime(item.inspection.inspectedAt)}
          </span>
        </span>
      ) : (
        '—'
      ),
  },
];

const taskColumns: Column<BatchTaskRef>[] = [
  { header: 'Task', cell: (task) => humanize(task.type) },
  { header: 'Status', cell: (task) => humanize(task.status) },
  { header: 'Date', cell: (task) => formatDate(task.date) },
  { header: 'Agent', cell: (task) => task.agentName },
];

/** Read from the allocation page's navigation state; anything else is ignored. */
function confirmedReference(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  const value = (state as Record<string, unknown>)['confirmed'];
  return typeof value === 'string' ? value : null;
}

/** /batches/:batchId: one batch, its copies, its history and its delivery tasks. */
export function BatchDetailPage() {
  const { batchId = '' } = useParams();
  const batch = useGetBatch(batchId);
  const confirmed = confirmedReference(useLocation().state);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/batches/all" className={textLinkClass}>
          Back to all batches
        </Link>
      </div>
      {confirmed ? (
        <Notice tone="success" title={`Batch ${confirmed} confirmed`} announce="status">
          Its copies are reserved for the subscriber. Assign the delivery next.
        </Notice>
      ) : null}
      <QueryState
        query={batch}
        label="this batch"
        notFound="There is no batch at this address. Find it in the list of all batches."
      >
        {(data) => <BatchDetail batch={data} />}
      </QueryState>
    </div>
  );
}

function BatchDetail({ batch }: { batch: Batch }) {
  // Oldest first, so the history reads top to bottom.
  const history = [...batch.timeline].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="batch-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="batch-title" className="font-serif text-subheading text-ink">
            Batch {batch.reference}
          </h2>
          <BatchStatusBadge status={batch.status} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body">
          <dt className="text-muted">Subscriber</dt>
          <dd className="text-ink">{batch.subscriber.name}</dd>
          <dt className="text-muted">City</dt>
          <dd className="text-ink">{batch.city ?? '—'}</dd>
          <dt className="text-muted">Books</dt>
          <dd className="text-ink">{batch.copyCount}</dd>
          <dt className="text-muted">Created</dt>
          <dd className="text-ink">{formatDateTime(batch.createdAt)}</dd>
          <dt className="text-muted">Delivered</dt>
          <dd className="text-ink">{formatDateTime(batch.deliveredAt)}</dd>
          <dt className="text-muted">Last change</dt>
          <dd className="text-ink">{formatDateTime(batch.updatedAt)}</dd>
        </dl>
        {batch.status === 'CANCELLED' && batch.cancelReason ? (
          <Notice tone="info" title="Cancelled" announce="none">
            {batch.cancelReason}
          </Notice>
        ) : null}
      </section>

      <DataTable
        caption="Copies in this batch"
        rows={batch.items}
        rowKey={(item) => item.copyId}
        columns={copyColumns}
      />

      <section aria-labelledby="history-title" className="flex flex-col gap-3">
        <h3 id="history-title" className="font-serif text-title text-ink">
          History
        </h3>
        {history.length === 0 ? (
          <p className="text-body text-muted">No changes recorded yet.</p>
        ) : (
          <ol aria-labelledby="history-title" className="flex flex-col border-l-2 border-sand">
            {history.map((entry) => (
              <li key={`${entry.status}-${entry.at}`} className="flex flex-col gap-1 py-2 pl-4">
                <div className="flex flex-wrap items-center gap-3">
                  <BatchStatusBadge status={entry.status} />
                  <time dateTime={entry.at} className="text-body-small text-muted">
                    {formatDateTime(entry.at)}
                  </time>
                </div>
                {entry.note ? <p className="text-body text-ink">{entry.note}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="tasks-title" className="flex flex-col gap-3">
        <h3 id="tasks-title" className="font-serif text-title text-ink">
          Delivery tasks
        </h3>
        {batch.tasks.length === 0 ? (
          <p className="text-body text-muted">No delivery task yet.</p>
        ) : (
          <DataTable
            caption="Delivery tasks for this batch"
            rows={batch.tasks}
            rowKey={(task) => task.id}
            columns={taskColumns}
          />
        )}
      </section>
    </div>
  );
}
