import { useListAnnouncements } from '@bookz/api-client';
import { formatDateTime, humanize, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of sent in-app announcements. */
export function AnnouncementsPreview() {
  const query = useListAnnouncements();

  return (
    <QueryPreview query={query} label="announcements" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Announcements"
          rows={page.items}
          rowKey={(announcement) => announcement.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Title', cell: (a) => a.title },
            {
              header: 'Sent to',
              cell: (a) => (a.recipient ? a.recipient.name : humanize(a.audience)),
            },
            {
              header: 'Read',
              numeric: true,
              cell: (a) => `${a.readCount} of ${a.recipientCount}`,
            },
            { header: 'By', cell: (a) => a.createdByName },
            { header: 'Sent', cell: (a) => formatDateTime(a.createdAt) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
