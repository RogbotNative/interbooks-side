import type { Address, Subscriber } from '@bookz/api-client';
import type { ReactNode } from 'react';
import { formatDate, humanize } from '../../components/preview';
import { Facts, Panel, StatusOf, subscriptionTones } from './kit';

/** The read-only cards on the subscriber page: profile, address, plan and subscription. */

const reasonLabels: Partial<Record<Subscriber['status'], string>> = {
  REJECTED: 'Reason for rejection',
  SUSPENDED: 'Reason for suspension',
};

export function ProfilePanel({ subscriber }: { subscriber: Subscriber }) {
  const facts: [string, ReactNode][] = [
    ['Phone', subscriber.phone ?? '—'],
    ['Email', subscriber.email ?? '—'],
    ['Joined', formatDate(subscriber.joinedAt)],
    ['Approved', formatDate(subscriber.approvedAt)],
  ];
  if (subscriber.statusReason) {
    facts.push([reasonLabels[subscriber.status] ?? 'Last status reason', subscriber.statusReason]);
  }
  if (subscriber.deletionRequestedAt) {
    facts.push(['Deletion requested', formatDate(subscriber.deletionRequestedAt)]);
  }
  facts.push([
    'Consents',
    subscriber.consents.length === 0 ? (
      'None recorded'
    ) : (
      <ul className="flex flex-col gap-1">
        {subscriber.consents.map((consent) => (
          <li key={consent.kind}>
            {humanize(consent.kind)} (version {consent.version}), {formatDate(consent.acceptedAt)}
          </li>
        ))}
      </ul>
    ),
  ]);

  return (
    <Panel title="Profile">
      <Facts items={facts} />
    </Panel>
  );
}

export function AddressPanel({ address }: { address: Address | null }) {
  return (
    <Panel title="Address">
      {address ? (
        <address className="flex flex-col text-body not-italic text-ink">
          <span>{address.line1}</span>
          {address.line2 ? <span>{address.line2}</span> : null}
          {address.landmark ? <span>Landmark: {address.landmark}</span> : null}
          <span>
            {address.city}, {address.state} {address.pincode}
          </span>
        </address>
      ) : (
        <p className="text-body text-muted">No address yet.</p>
      )}
    </Panel>
  );
}

/**
 * The assigned plan (for the next checkout) and the subscription. Only the payment webhook
 * changes a subscription (hard rule 4), so this card shows it and never edits it.
 */
export function PlanPanel({
  subscriber,
  children,
}: {
  subscriber: Subscriber;
  /** The Super Admin's assign-plan form, when they may use it. */
  children?: ReactNode;
}) {
  const { subscription } = subscriber;
  const facts: [string, ReactNode][] = [
    ['Plan for next checkout', subscriber.assignedPlan?.name ?? 'None assigned'],
    [
      'Subscription',
      subscription ? (
        <StatusOf status={subscription.status} tones={subscriptionTones} />
      ) : (
        'No subscription yet'
      ),
    ],
  ];
  if (subscription) {
    facts.push(['Subscribed plan', subscription.plan.name]);
    if (subscription.currentPeriodStart) {
      facts.push([
        'Current period',
        `${formatDate(subscription.currentPeriodStart)} to ${formatDate(subscription.currentPeriodEnd)}`,
      ]);
    }
    if (subscription.cancelAt) facts.push(['Cancels on', formatDate(subscription.cancelAt)]);
  }

  return (
    <Panel title="Plan and subscription">
      <Facts items={facts} />
      {children}
    </Panel>
  );
}
