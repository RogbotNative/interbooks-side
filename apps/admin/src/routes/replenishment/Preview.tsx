import { useListReplenishmentRequests } from '@bookz/api-client';
import {
  formatDate,
  formatDateTime,
  humanize,
  PreviewTable,
  QueryPreview,
} from '../../components/preview';

/** BKZ-56 preview of the replenishment queue. */
export function ReplenishmentPreview() {
  const query = useListReplenishmentRequests();

  return (
    <QueryPreview
      query={query}
      label="replenishment requests"
      isEmpty={(page) => page.items.length === 0}
    >
      {(page) => (
        <PreviewTable
          caption="Replenishment requests"
          rows={page.items}
          rowKey={(request) => request.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Subscriber', cell: (r) => r.subscriber.name },
            { header: 'Current batch', cell: (r) => r.currentBatch.reference },
            {
              header: 'Slot',
              cell: (r) => `${formatDate(r.slot.date)}, ${r.slot.startTime}–${r.slot.endTime}`,
            },
            { header: 'Status', cell: (r) => humanize(r.status) },
            { header: 'Bucket list', cell: (r) => humanize(r.bucketListStatus) },
            { header: 'Requested', cell: (r) => formatDateTime(r.requestedAt) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
