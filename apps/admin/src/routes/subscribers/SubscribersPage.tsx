import { useListSubscribers } from '@bookz/api-client';
import { SubscriberStatusSchema } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { formatDate, humanize, PreviewTable } from '../../components/preview';
import { useCan } from '../../lib/permissions';
import {
  Pager,
  QueryStates,
  SelectField,
  StatusOf,
  subscriberTones,
  subscriptionTones,
  TextField,
  textLinkClass,
  useCursorPages,
} from './kit';
import {
  DEFAULT_STATUS_FILTER,
  parseStatusFilter,
  subscriberName,
  type StatusFilter,
} from './names';

const statusOptions = [
  ...SubscriberStatusSchema.options.map((status) => ({ value: status, label: humanize(status) })),
  { value: 'ALL', label: 'All subscribers' },
];

/** Search text the API accepts (ListSubscribersQuerySchema: 1–100 characters). */
const SEARCH_MAX = 100;

/**
 * The subscribers section: the pending approvals queue by default, or any status, with search.
 * The filter lives in the URL so the browser's Back button returns to the same view.
 * TODO(CONTRACT): the list has no sort parameter, so the queue shows newest sign-ups first; an
 * approvals queue would read better oldest first.
 */
export function SubscribersPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const status = parseStatusFilter(params.get('status'));
  const q = (params.get('q') ?? '').trim().slice(0, SEARCH_MAX);
  // The box follows the URL: Back and Forward put the earlier search text back.
  const [search, setSearch] = useState({ for: q, text: q });
  const searchText = search.for === q ? search.text : q;
  const pages = useCursorPages(`${status}|${q}`);
  const canDecide = useCan(['SUPER_ADMIN']);

  const query = useListSubscribers({
    status: status === 'ALL' ? undefined : status,
    q: q === '' ? undefined : q,
    cursor: pages.cursor,
  });

  function update(next: { status?: StatusFilter; q?: string }) {
    const nextStatus = next.status ?? status;
    const nextQ = (next.q ?? q).trim().slice(0, SEARCH_MAX);
    const nextParams = new URLSearchParams();
    if (nextStatus !== DEFAULT_STATUS_FILTER) nextParams.set('status', nextStatus);
    if (nextQ !== '') nextParams.set('q', nextQ);
    setParams(nextParams);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    update({ q: searchText });
  }

  const isQueue = status === 'PENDING_APPROVAL';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-title text-ink">
          {isQueue ? 'Pending approvals' : 'Subscribers'}
        </h2>
        <p className="text-body text-muted">
          {isQueue
            ? canDecide
              ? 'New sign-ups wait here until you approve or reject them. Open one to review it.'
              : 'New sign-ups wait here until a Super Admin approves or rejects them.'
            : 'Open a subscriber to see their profile, plan, bucket list and batches.'}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="w-60">
          <SelectField
            label="Status"
            value={status}
            options={statusOptions}
            onChange={(value) => update({ status: parseStatusFilter(value) })}
          />
        </div>
        <form role="search" onSubmit={onSearch} className="flex items-end gap-2">
          <div className="w-72">
            <TextField
              label="Search by name, phone or email"
              type="search"
              value={searchText}
              onChange={(value) => setSearch({ for: q, text: value.slice(0, SEARCH_MAX) })}
            />
          </div>
          <Button label="Search" variant="secondary" type="submit" />
        </form>
      </div>

      <QueryStates
        query={query}
        label="subscribers"
        isEmpty={(page) => page.items.length === 0 && pages.page === 1}
        empty={
          q !== ''
            ? `No subscribers match “${q}”.`
            : isQueue
              ? 'No one is waiting for approval.'
              : 'No subscribers with this status.'
        }
      >
        {(page) => (
          <div className="flex flex-col gap-4">
            <PreviewTable
              caption={isQueue ? 'Waiting for approval' : 'Subscribers'}
              rows={page.items}
              rowKey={(subscriber) => subscriber.id}
              columns={[
                {
                  header: 'Name',
                  cell: (s) => (
                    <Link
                      to={`/subscribers/${s.id}`}
                      state={{ from: location.search }}
                      className={textLinkClass}
                    >
                      {subscriberName(s)}
                    </Link>
                  ),
                },
                { header: 'Phone', cell: (s) => s.phone ?? '—' },
                { header: 'City', cell: (s) => s.city ?? '—' },
                {
                  header: 'Status',
                  cell: (s) => <StatusOf status={s.status} tones={subscriberTones} />,
                },
                { header: 'Plan', cell: (s) => s.planName ?? '—' },
                {
                  header: 'Subscription',
                  cell: (s) => <StatusOf status={s.subscriptionStatus} tones={subscriptionTones} />,
                },
                { header: 'Joined', cell: (s) => formatDate(s.joinedAt) },
              ]}
            />
            <Pager
              label="Subscriber pages"
              page={pages.page}
              nextCursor={page.nextCursor}
              onNext={pages.next}
              onPrevious={pages.previous}
            />
          </div>
        )}
      </QueryStates>
    </div>
  );
}
