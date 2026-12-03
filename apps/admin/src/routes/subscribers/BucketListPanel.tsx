import { useGetBucketList, type Subscriber } from '@bookz/api-client';
import { bucketListTones, Facts, Panel, QueryStates, StatusOf } from './kit';

/** The subscriber's bucket list: its status, then its titles in priority order (BR-02). */
export function BucketListPanel({ bucketList }: { bucketList: Subscriber['bucketList'] }) {
  return (
    <Panel title="Bucket list">
      {bucketList ? (
        <>
          <Facts
            items={[
              [
                'Status',
                <StatusOf key="status" status={bucketList.status} tones={bucketListTones} />,
              ],
              ['Titles', bucketList.itemCount],
            ]}
          />
          <BucketListTitles bucketListId={bucketList.id} />
        </>
      ) : (
        <p className="text-body text-muted">No bucket list yet.</p>
      )}
    </Panel>
  );
}

function BucketListTitles({ bucketListId }: { bucketListId: string }) {
  const query = useGetBucketList(bucketListId);

  return (
    <QueryStates
      query={query}
      label="the bucket list’s titles"
      isEmpty={(list) => list.items.length === 0}
      empty="The list has no titles yet."
    >
      {(list) => (
        <div className="flex flex-col gap-3">
          <ol aria-label="Titles in priority order" className="flex flex-col gap-2">
            {[...list.items]
              .sort((a, b) => a.priority - b.priority)
              .map((item) => (
                <li key={item.title.id} className="flex gap-3 text-body">
                  <span className="w-6 shrink-0 text-right tabular-nums text-muted">
                    {item.priority}.
                  </span>
                  <span className="flex flex-col">
                    <span className="font-bold text-ink">{item.title.name}</span>
                    <span className="text-body-small text-muted">
                      {item.authors.join(', ') || 'Author unknown'} ·{' '}
                      {item.availableCopies === 0
                        ? 'No copy available'
                        : `${item.availableCopies} available`}
                    </span>
                  </span>
                </li>
              ))}
          </ol>
          {list.returnNote ? (
            <p className="text-body text-ink">
              <span className="font-bold">Returned to the subscriber with this note:</span>{' '}
              {list.returnNote}
            </p>
          ) : null}
        </div>
      )}
    </QueryStates>
  );
}
