import { useGetSubscriber, type Subscriber } from '@bookz/api-client';
import { Link, useLocation, useParams } from 'react-router';
import { useCan } from '../../lib/permissions';
import { canAssignPlan } from './actions';
import { AssignPlanForm } from './AssignPlanForm';
import { BatchesPanel } from './BatchesPanel';
import { BucketListPanel } from './BucketListPanel';
import { QueryStates, StatusOf, subscriberTones, textLinkClass } from './kit';
import { backSearch, subscriberName } from './names';
import { SubscriberActions } from './SubscriberActions';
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
  // Super Admin only (PRODUCT.md §2). Hiding is not security: the API refuses Staff too.
  const canDecide = useCan(['SUPER_ADMIN']);

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-title text-ink">{subscriberName(subscriber)}</h2>
          <StatusOf status={subscriber.status} tones={subscriberTones} />
        </div>
        {canDecide ? null : (
          <p className="text-body text-muted">
            Only a Super Admin can approve, reject, suspend or reinstate a subscriber, or assign a
            plan.
          </p>
        )}
      </div>
      {canDecide ? <SubscriberActions subscriber={subscriber} /> : null}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfilePanel subscriber={subscriber} />
        <AddressPanel address={subscriber.address} />
        <PlanPanel subscriber={subscriber}>
          {canDecide && canAssignPlan(subscriber.status) ? (
            <AssignPlanForm subscriber={subscriber} />
          ) : null}
        </PlanPanel>
        <BucketListPanel bucketList={subscriber.bucketList} />
      </div>
      <BatchesPanel subscriber={subscriber} />
    </>
  );
}
