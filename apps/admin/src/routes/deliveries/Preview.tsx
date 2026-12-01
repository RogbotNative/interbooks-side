import { useListDeliveryTasks } from '@bookz/api-client';
import { formatDate, humanize, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of delivery, pickup and swap tasks. */
export function DeliveriesPreview() {
  const query = useListDeliveryTasks();

  return (
    <QueryPreview query={query} label="delivery tasks" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Delivery tasks"
          rows={page.items}
          rowKey={(task) => task.id}
          more={page.nextCursor !== null}
          columns={[
            {
              header: 'Slot',
              cell: (t) => `${formatDate(t.slot.date)}, ${t.slot.startTime}–${t.slot.endTime}`,
            },
            { header: 'Type', cell: (t) => humanize(t.type) },
            { header: 'Status', cell: (t) => humanize(t.status) },
            { header: 'Subscriber', cell: (t) => t.subscriber.name },
            { header: 'Agent', cell: (t) => t.agent.name },
            { header: 'Delivering', cell: (t) => t.deliveryBatch?.reference ?? '—' },
            { header: 'Collecting', cell: (t) => t.pickupBatch?.reference ?? '—' },
            { header: 'Failure', cell: (t) => (t.failure ? humanize(t.failure.reasonCode) : '—') },
          ]}
        />
      )}
    </QueryPreview>
  );
}
