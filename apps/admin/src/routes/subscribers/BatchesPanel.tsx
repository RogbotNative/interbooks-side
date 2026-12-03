import { useListBatches, type Subscriber } from '@bookz/api-client';
import { formatDate, PreviewTable } from '../../components/preview';
import { batchTones, Facts, Pager, Panel, QueryStates, StatusOf, useCursorPages } from './kit';

/**
 * The subscriber's open batch and batch history.
 * TODO(BKZ-27): link each batch to its page once the batches section has one.
 */
export function BatchesPanel({ subscriber }: { subscriber: Subscriber }) {
  const pages = useCursorPages(subscriber.id);
  const query = useListBatches({ subscriberId: subscriber.id, cursor: pages.cursor });
  const { openBatch } = subscriber;

  return (
    <Panel title="Batches">
      <Facts
        items={[
          [
            'Open batch',
            openBatch ? (
              <span className="inline-flex items-center gap-2">
                {openBatch.reference}
                <StatusOf status={openBatch.status} tones={batchTones} />
              </span>
            ) : (
              'None'
            ),
          ],
          ['Books with the subscriber', subscriber.booksOut],
        ]}
      />
      <QueryStates
        query={query}
        label="batches"
        isEmpty={(page) => page.items.length === 0 && pages.page === 1}
      >
        {(page) => (
          <div className="flex flex-col gap-4">
            <PreviewTable
              caption="Batch history"
              rows={page.items}
              rowKey={(batch) => batch.id}
              columns={[
                { header: 'Batch', cell: (b) => b.reference },
                {
                  header: 'Status',
                  cell: (b) => <StatusOf status={b.status} tones={batchTones} />,
                },
                { header: 'Copies', numeric: true, cell: (b) => b.copyCount },
                { header: 'Created', cell: (b) => formatDate(b.createdAt) },
                { header: 'Delivered', cell: (b) => formatDate(b.deliveredAt) },
              ]}
            />
            <Pager
              label="Batch pages"
              page={pages.page}
              nextCursor={page.nextCursor}
              onNext={pages.next}
              onPrevious={pages.previous}
            />
          </div>
        )}
      </QueryStates>
    </Panel>
  );
}
