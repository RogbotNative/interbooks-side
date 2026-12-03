import { useListTitles } from '@bookz/api-client';
import { humanize, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of the catalogue: titles and how many copies are on the shelf. */
export function InventoryPreview() {
  const query = useListTitles();

  return (
    <QueryPreview query={query} label="titles" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Titles"
          rows={page.items}
          rowKey={(title) => title.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Title', cell: (title) => title.name },
            { header: 'Authors', cell: (title) => title.authors.join(', ') },
            { header: 'Publisher', cell: (title) => title.publisher },
            {
              header: 'Available',
              numeric: true,
              cell: (title) => `${title.copyCounts.available} of ${title.copyCounts.total}`,
            },
            { header: 'Out', numeric: true, cell: (title) => title.copyCounts.outWithSubscriber },
            { header: 'Status', cell: (title) => humanize(title.status) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
