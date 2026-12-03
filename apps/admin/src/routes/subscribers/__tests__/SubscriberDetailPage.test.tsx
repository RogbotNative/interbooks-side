import type { BatchSummary, BucketList, Subscriber } from '@bookz/api-client';
import { fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiError, batch, bucketList, id, recordCalls, subscriber, summary } from './fixtures';

const DETAIL = `/v1/admin/subscribers/${id(1)}`;

/** Serves one subscriber with its bucket list and batches; returns the batch-list calls. */
export function serveSubscriber(
  record: Subscriber,
  {
    list = bucketList(),
    batches = [batch()],
  }: { list?: BucketList; batches?: BatchSummary[] } = {},
) {
  const batchCalls = recordCalls('get', '/v1/admin/batches', () =>
    HttpResponse.json({ items: batches, nextCursor: null }),
  );
  server.use(
    recordCalls('get', `/v1/admin/subscribers/${record.id}`, () => HttpResponse.json(record))
      .handler,
    recordCalls('get', `/v1/admin/bucket-lists/${list.id}`, () => HttpResponse.json(list)).handler,
    batchCalls.handler,
  );
  return batchCalls.calls;
}

function open(account = superAdmin, path = `/subscribers/${id(1)}`) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

async function panel(name: string) {
  return within(await screen.findByRole('region', { name }));
}

describe('subscriber detail (BKZ-21)', () => {
  it('shows the profile, address, plan, subscription, bucket list and batches', async () => {
    const batchCalls = serveSubscriber(
      subscriber({
        status: 'APPROVED',
        approvedAt: '2026-12-02T05:30:00.000Z',
        assignedPlan: { id: id(101), name: 'Reader' },
        subscription: {
          id: id(501),
          plan: { id: id(101), name: 'Reader' },
          status: 'ACTIVE',
          currentPeriodStart: '2026-12-01',
          currentPeriodEnd: '2026-12-31',
          cancelAt: null,
        },
        bucketList: { id: id(201), status: 'SUBMITTED', itemCount: 2 },
        openBatch: { id: id(401), reference: 'B-00042', status: 'DELIVERED' },
        booksOut: 6,
      }),
    );
    open(staff);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Meera Iyer' }),
    ).toBeInTheDocument();

    const profile = await panel('Profile');
    expect(profile.getByText('+919876543210')).toBeInTheDocument();
    expect(profile.getByText('meera@example.test')).toBeInTheDocument();
    expect(profile.getByText('2 Dec 2026')).toBeInTheDocument();
    expect(profile.getByText('Terms (version 2026-11), 1 Dec 2026')).toBeInTheDocument();

    const address = await panel('Address');
    expect(address.getByText('12, 4th Cross, Indiranagar')).toBeInTheDocument();
    expect(address.getByText('Bengaluru, Karnataka 560038')).toBeInTheDocument();

    const plan = await panel('Plan and subscription');
    expect(plan.getByText('Active')).toBeInTheDocument();
    expect(plan.getByText('1 Dec 2026 to 31 Dec 2026')).toBeInTheDocument();

    const bucket = await panel('Bucket list');
    const titles = await bucket.findByRole('list', { name: 'Titles in priority order' });
    const items = within(titles).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('The Art of the Atlas');
    expect(items[0]).toHaveTextContent('2 available');
    expect(items[1]).toHaveTextContent('Gardens of the Deccan');
    expect(items[1]).toHaveTextContent('No copy available');

    const batches = await panel('Batches');
    expect(batches.getByText('Books with the subscriber').nextSibling).toHaveTextContent('6');
    const history = await batches.findByRole('table', { name: 'Batch history' });
    expect(within(history).getByText('B-00042')).toBeInTheDocument();
    expect(batchCalls[0]!.url.searchParams.get('subscriberId')).toBe(id(1));
  });

  it('shows titles in priority order even when the API sends them out of order', async () => {
    const list = bucketList();
    serveSubscriber(
      subscriber({ bucketList: { id: list.id, status: 'SUBMITTED', itemCount: 2 } }),
      {
        list: { ...list, items: [...list.items].reverse() },
      },
    );
    open();

    const titles = await (
      await panel('Bucket list')
    ).findByRole('list', {
      name: 'Titles in priority order',
    });
    expect(within(titles).getAllByRole('listitem')[0]).toHaveTextContent('The Art of the Atlas');
  });

  it('shows the reason for a suspension', async () => {
    serveSubscriber(subscriber({ status: 'SUSPENDED', statusReason: 'Books returned damaged' }));
    open();

    const profile = await panel('Profile');
    expect(profile.getByText('Reason for suspension')).toBeInTheDocument();
    expect(profile.getByText('Books returned damaged')).toBeInTheDocument();
  });

  it('says what is missing for a brand-new sign-up', async () => {
    serveSubscriber(subscriber({ address: null, consents: [] }), { batches: [] });
    open();

    expect(await (await panel('Address')).findByText('No address yet.')).toBeInTheDocument();
    expect((await panel('Profile')).getByText('None recorded')).toBeInTheDocument();
    expect(
      (await panel('Plan and subscription')).getByText('No subscription yet'),
    ).toBeInTheDocument();
    expect((await panel('Bucket list')).getByText('No bucket list yet.')).toBeInTheDocument();
    expect(await (await panel('Batches')).findByText('No batches yet.')).toBeInTheDocument();
  });

  it('says it is loading', async () => {
    serveSubscriber(subscriber());
    open();

    expect(await screen.findByText('Loading this subscriber…')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Meera Iyer' }),
    ).toBeInTheDocument();
  });

  it('says so when there is no such subscriber', async () => {
    server.use(recordCalls('get', DETAIL, () => apiError(404, 'NOT_FOUND')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'There’s no subscriber at this address',
    );
  });

  it('says so when the API refuses the role', async () => {
    server.use(recordCalls('get', DETAIL, () => apiError(403, 'FORBIDDEN')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You don’t have access to this subscriber',
    );
  });

  it('says so when the subscriber could not load', async () => {
    server.use(recordCalls('get', DETAIL, () => apiError(409, 'CONFLICT')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this subscriber');
  });

  it('goes back to the list with the same filter', async () => {
    server.use(
      recordCalls('get', '/v1/admin/subscribers', () =>
        HttpResponse.json({ items: [summary({ status: 'APPROVED' })], nextCursor: null }),
      ).handler,
    );
    serveSubscriber(subscriber({ status: 'APPROVED' }));
    const { pathname } = open(superAdmin, '/subscribers?status=ALL');

    fireEvent.click(await screen.findByRole('link', { name: 'Meera Iyer' }));
    const back = await screen.findByRole('link', { name: 'Back to subscribers' });

    expect(pathname()).toBe(`/subscribers/${id(1)}`);
    expect(back).toHaveAttribute('href', '/subscribers?status=ALL');
  });
});
