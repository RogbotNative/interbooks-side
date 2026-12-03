import { useListAuditLog } from '@bookz/api-client';
import { formatDateTime, humanize, PreviewTable, QueryPreview } from '../../components/preview';

/**
 * BKZ-56 preview of the audit log. It never shows an entry's `before` or `after`: those can hold
 * payment amounts, and Staff never sees money (PRODUCT.md §2).
 */
export function AuditPreview() {
  const query = useListAuditLog();

  return (
    <QueryPreview query={query} label="audit entries" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Audit log"
          rows={page.items}
          rowKey={(entry) => entry.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'When', cell: (e) => formatDateTime(e.at) },
            { header: 'Who', cell: (e) => (e.actor ? e.actor.name : 'System') },
            { header: 'Action', cell: (e) => e.action },
            { header: 'Record', cell: (e) => humanize(e.entityType) },
            { header: 'What changed', cell: (e) => e.summary },
          ]}
        />
      )}
    </QueryPreview>
  );
}
