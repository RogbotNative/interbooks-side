import { useListInspectionQueue } from '@bookz/api-client';
import { formatDateTime, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of returned batches waiting for inspection. */
export function InspectionPreview() {
  const query = useListInspectionQueue();

  return (
    <QueryPreview
      query={query}
      label="returned batches"
      isEmpty={(page) => page.items.length === 0}
    >
      {(page) => (
        <PreviewTable
          caption="Returned batches waiting for inspection"
          rows={page.items}
          rowKey={(batch) => batch.batchId}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Batch', cell: (batch) => batch.reference },
            { header: 'Subscriber', cell: (batch) => batch.subscriber.name },
            { header: 'Returned', cell: (batch) => formatDateTime(batch.returnedAt) },
            {
              header: 'Still to check',
              numeric: true,
              cell: (batch) => `${batch.pendingCount} of ${batch.items.length}`,
            },
            {
              header: 'Titles',
              cell: (batch) => batch.items.map((item) => item.title.name).join(', '),
            },
          ]}
        />
      )}
    </QueryPreview>
  );
}
