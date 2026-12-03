import { useGetSubscriber, type Subscriber } from '@bookz/api-client';
import { Link, useLocation, useParams } from 'react-router';
import { BatchesPanel } from './BatchesPanel';
import { BucketListPanel } from './BucketListPanel';
import { QueryStates, StatusOf, subscriberTones, textLinkClass } from './kit';
import { backSearch, subscriberName } from './names';
import { AddressPanel, PlanPanel, ProfilePanel } from './SubscriberPanels';

/** /subscribers/:subscriberId: everything about one subscriber. */
export function SubscriberDetailPage() {
  const { subscriberId = '' } = useParams();
  const location = useLocation();
  const query = useGetSubscriber(subscriberId);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={`/subscribers${backSearch(location.state)}`}
        className={`${textLinkClass} self-start`}
      >
        Back to subscribers
      </Link>
      <QueryStates
        query={query}
        label="this subscriber"
        notFound="There’s no subscriber at this address. Go back to the list and pick one."
      >
        {(subscriber) => <SubscriberDetail subscriber={subscriber} />}
      </QueryStates>
    </div>
  );
}

function SubscriberDetail({ subscriber }: { subscriber: Subscriber }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-serif text-title text-ink">{subscriberName(subscriber)}</h2>
        <StatusOf status={subscriber.status} tones={subscriberTones} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfilePanel subscriber={subscriber} />
        <AddressPanel address={subscriber.address} />
        <PlanPanel subscriber={subscriber} />
        <BucketListPanel bucketList={subscriber.bucketList} />
      </div>
      <BatchesPanel subscriber={subscriber} />
    </>
  );
}
