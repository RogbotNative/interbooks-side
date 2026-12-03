import { useListSubscribers } from '@bookz/api-client';
import { formatDate, humanize, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of the subscriber list. */
export function SubscribersPreview() {
  const query = useListSubscribers();

  return (
    <QueryPreview query={query} label="subscribers" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Subscribers"
          rows={page.items}
          rowKey={(subscriber) => subscriber.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Name', cell: (s) => s.name ?? 'Not given yet' },
            { header: 'City', cell: (s) => s.city ?? '—' },
            { header: 'Plan', cell: (s) => s.planName ?? '—' },
            { header: 'Status', cell: (s) => humanize(s.status) },
            { header: 'Subscription', cell: (s) => humanize(s.subscriptionStatus) },
            { header: 'Open batch', cell: (s) => humanize(s.openBatchStatus) },
            { header: 'Joined', cell: (s) => formatDate(s.joinedAt) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
