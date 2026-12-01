import { useListBatches, useListBucketLists } from '@bookz/api-client';
import { formatDate, humanize, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of bucket lists and batches. */
export function BatchesPreview() {
  const bucketLists = useListBucketLists();
  const batches = useListBatches();

  return (
    <div className="flex flex-col gap-6">
      <QueryPreview
        query={bucketLists}
        label="bucket lists"
        isEmpty={(page) => page.items.length === 0}
      >
        {(page) => (
          <PreviewTable
            caption="Bucket lists"
            rows={page.items}
            rowKey={(list) => list.id}
            more={page.nextCursor !== null}
            columns={[
              { header: 'Subscriber', cell: (list) => list.subscriber.name },
              { header: 'Plan', cell: (list) => list.planName ?? '—' },
              {
                header: 'Titles',
                numeric: true,
                cell: (list) =>
                  list.booksPerBatch === null
                    ? list.itemCount
                    : `${list.itemCount} (batch of ${list.booksPerBatch})`,
              },
              { header: 'Status', cell: (list) => humanize(list.status) },
              {
                header: 'Batch going out',
                cell: (list) =>
                  list.outgoingBatch
                    ? `${list.outgoingBatch.reference}, ${humanize(list.outgoingBatch.status).toLowerCase()}`
                    : '—',
              },
              { header: 'Submitted', cell: (list) => formatDate(list.submittedAt) },
            ]}
          />
        )}
      </QueryPreview>

      <QueryPreview query={batches} label="batches" isEmpty={(page) => page.items.length === 0}>
        {(page) => (
          <PreviewTable
            caption="Batches"
            rows={page.items}
            rowKey={(batch) => batch.id}
            more={page.nextCursor !== null}
            columns={[
              { header: 'Batch', cell: (batch) => batch.reference },
              { header: 'Subscriber', cell: (batch) => batch.subscriber.name },
              { header: 'City', cell: (batch) => batch.city ?? '—' },
              { header: 'Status', cell: (batch) => humanize(batch.status) },
              { header: 'Books', numeric: true, cell: (batch) => batch.copyCount },
              { header: 'Created', cell: (batch) => formatDate(batch.createdAt) },
              { header: 'Delivered', cell: (batch) => formatDate(batch.deliveredAt) },
            ]}
          />
        )}
      </QueryPreview>
    </div>
  );
}
