import type { Batch } from '@bookz/api-client';
import { resetDemoStore, setDemoRole } from '@bookz/api-client/mocks';
import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import type { SignedInAccount } from '../../../lib/auth/adapter';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import {
  apiErrorResponse,
  copyOf,
  demoAllocatableList,
  fixtureBucketList,
  fixtureCopy,
  fixtureProposal,
  LIST_ID,
  recordConfirms,
  serveFixture,
  titleRef,
  uuid,
} from './fixtures';

const FULL_SIX = [
  'PROPOSED',
  'PROPOSED',
  'PROPOSED',
  'PROPOSED',
  'PROPOSED',
  'PROPOSED',
  'FULL',
] as const;

function renderAllocate(bucketListId = LIST_ID, account: SignedInAccount = superAdmin) {
  return renderAdmin({
    sections: adminRoutes,
    restored: account,
    path: `/batches/allocate/${bucketListId}`,
  });
}

const confirmButton = () => screen.getByRole('button', { name: 'Confirm batch' });

async function ready() {
  await screen.findByRole('list', { name: 'Titles in priority order' });
}

function row(titleName: string) {
  return within(screen.getByRole('heading', { name: titleName }).closest('li')!);
}

/** A batch the fixture POST answers with. */
function fixtureBatch(copyIds: readonly string[]): Batch {
  return {
    id: uuid(9000),
    reference: 'B-00099',
    subscriber: { id: uuid(2), name: 'Meera Iyer' },
    city: 'Bengaluru',
    status: 'CONFIRMED',
    copyCount: copyIds.length,
    createdAt: '2026-12-03T05:30:00.000Z',
    deliveredAt: null,
    updatedAt: '2026-12-03T05:30:00.000Z',
    bucketListId: LIST_ID,
    items: copyIds.map((copyId, index) => ({
      copyId,
      code: `BKZ-${String(900 + index).padStart(6, '0')}`,
      title: titleRef(index + 1),
      copyStatus: 'RESERVED' as const,
      condition: 'GOOD' as const,
      inspection: null,
    })),
    timeline: [{ status: 'CONFIRMED', at: '2026-12-03T05:30:00.000Z', note: null }],
    tasks: [],
    cancelReason: null,
  };
}

// The full parallel run is slow on Windows: these screens load from the demo API, so give them
// up to 5 s to appear and each test 20 s in all.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

beforeEach(() => {
  resetDemoStore();
  setDemoRole(null);
});

afterEach(() => {
  setDemoRole(null);
});

describe('allocation page: confirming against the demo API', () => {
  // PRODUCT.md §2: Super Admin and Staff both allocate.
  it.each([
    ['Super Admin', superAdmin],
    ['Staff', staff],
  ] as const)('lets %s confirm the proposal, then shows the new batch', async (_, account) => {
    setDemoRole(account.role === 'STAFF' ? 'STAFF' : 'SUPER_ADMIN');
    const { proposal } = await demoAllocatableList();
    const sent = recordConfirms();
    const view = renderAllocate(proposal.bucketListId, account);
    await ready();

    if (proposal.shortBy > 0)
      fireEvent.click(screen.getByRole('checkbox', { name: /Send it short/ }));
    fireEvent.click(confirmButton());

    expect(await screen.findByText(/^Batch B-\d{5} confirmed$/)).toBeInTheDocument();
    expect(view.pathname()).toMatch(/^\/batches\/[0-9a-f-]{36}$/);
    expect(sent).toEqual([
      {
        bucketListId: proposal.bucketListId,
        copyIds: proposal.proposedCopyIds,
        allowShort: proposal.shortBy > 0,
      },
    ]);
    const copies = await screen.findByRole('table', { name: 'Copies in this batch' });
    const statuses = within(copies)
      .getAllByRole('row')
      .slice(1)
      .map((tableRow) => within(tableRow).getAllByRole('cell')[2]!.textContent);
    expect(statuses).toEqual(proposal.proposedCopyIds.map(() => 'Reserved'));
  });

  it('recovers when a copy was taken meanwhile: shows it, refreshes, and confirms the new pick', async () => {
    const db = resetDemoStore();
    // A title with a second available copy, so the refreshed proposal can suggest another.
    const { proposal } = await demoAllocatableList((p, list) =>
      p.items.some(
        (item) =>
          item.copy !== null &&
          (list.items.find((i) => i.title.id === item.title.id)?.availableCopies ?? 0) >= 2,
      ),
    );
    const list = db.bucketLists.find((l) => l.id === proposal.bucketListId)!;
    const target = proposal.items.find(
      (item) =>
        item.copy !== null &&
        db.copies.filter((c) => c.titleId === item.title.id && c.status === 'AVAILABLE').length >=
          2,
    )!;
    expect(list).toBeDefined();
    const taken = target.copy!;

    // Another allocation takes the copy between the proposal and the confirm.
    server.use(
      http.post(
        '*/v1/admin/batches',
        () => {
          const copy = db.copies.find((c) => c.id === taken.id)!;
          copy.status = 'RESERVED';
          copy.batchId = db.batches[0]!.id;
          return apiErrorResponse(
            409,
            'COPY_NOT_AVAILABLE',
            'Some copies were taken meanwhile; refresh the proposal.',
            {
              copyIds: [taken.id],
            },
          );
        },
        { once: true },
      ),
    );
    const sent = recordConfirms();
    const view = renderAllocate(proposal.bucketListId);
    await ready();
    if (proposal.shortBy > 0)
      fireEvent.click(screen.getByRole('checkbox', { name: /Send it short/ }));
    fireEvent.click(confirmButton());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nothing was confirmed: some copies were taken meanwhile');
    expect(alert).toHaveTextContent(`${taken.code} (${target.title.name})`);
    const targetRow = row(target.title.name);
    expect(targetRow.getByText('Taken meanwhile')).toBeInTheDocument();
    expect(
      targetRow.getByText(`${taken.code} was taken by another allocation.`),
    ).toBeInTheDocument();

    // The refreshed proposal suggests another copy of the same title.
    const useSuggestion = await targetRow.findByRole('button', {
      name: new RegExp(`^Use BKZ-\\d{6} for ${target.title.name}$`),
    });
    expect(useSuggestion).not.toHaveAccessibleName(`Use ${taken.code} for ${target.title.name}`);
    fireEvent.click(useSuggestion);
    expect(targetRow.queryByText('Taken meanwhile')).toBeNull();

    if (proposal.shortBy > 0)
      fireEvent.click(screen.getByRole('checkbox', { name: /Send it short/ }));
    fireEvent.click(confirmButton());

    expect(await screen.findByText(/^Batch B-\d{5} confirmed$/)).toBeInTheDocument();
    expect(view.pathname()).toMatch(/^\/batches\/[0-9a-f-]{36}$/);
    expect(sent).toHaveLength(2);
    expect(sent[1]!.copyIds).not.toContain(taken.id);
    expect(sent[1]!.copyIds).toHaveLength(sent[0]!.copyIds.length);
  });
});

describe('allocation page: one confirmation at a time', () => {
  it('sends one request for a double click, and locks every control while it is in flight', async () => {
    const proposal = fixtureProposal(FULL_SIX);
    serveFixture(proposal);
    let answer: (response: Response) => void = () => {};
    server.use(
      http.post(
        '*/v1/admin/batches',
        () =>
          new Promise<Response>((resolve) => {
            answer = resolve;
          }),
      ),
    );
    const sent = recordConfirms();
    renderAllocate();
    await ready();

    fireEvent.click(confirmButton());
    fireEvent.click(confirmButton());

    await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-busy', 'true'));
    expect(confirmButton()).toBeDisabled();
    fireEvent.click(confirmButton());
    expect(sent).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Remove Title 1 from the batch' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Swap the copy of Title 1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reset to the proposal' })).toBeDisabled();

    answer(HttpResponse.json(fixtureBatch(proposal.proposedCopyIds), { status: 201 }));
    await waitFor(() =>
      expect(screen.queryByRole('list', { name: 'Titles in priority order' })).toBeNull(),
    );
    expect(sent).toHaveLength(1);
  });
});

describe('allocation page: limits', () => {
  it('never lets the batch grow past the plan’s N (BR-01)', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    renderAllocate();
    await ready();

    expect(screen.getByText('6 of 6 books in this batch')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a copy of Title 7' })).toBeDisabled();
    expect(
      screen.getByText('The batch is full. To add a title, remove one first.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Title 3 from the batch' }));
    expect(screen.getByText('5 of 6 books in this batch')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add a copy of Title 7' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Use BKZ-000072 · Like new/ }));

    expect(screen.getByText('6 of 6 books in this batch')).toBeInTheDocument();
    expect(row('Title 7').getByText('Added')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a copy of Title 3' })).toBeDisabled();
  });

  it('offers only copies of this title that can move to Reserved and are in no batch', async () => {
    const proposal = fixtureProposal(FULL_SIX);
    serveFixture(proposal, {
      copies: () => [
        fixtureCopy(2, 1),
        fixtureCopy(2, 2, { status: 'RESERVED' }),
        fixtureCopy(2, 3, { status: 'DAMAGED' }),
        fixtureCopy(2, 4, { status: 'RETIRED' }),
        fixtureCopy(2, 5, { status: 'OUT_WITH_SUBSCRIBER' }),
        fixtureCopy(2, 6, {
          currentBatch: { id: uuid(9001), reference: 'B-00001', subscriberName: 'Someone else' },
        }),
        // A copy of another title, and one already in this batch for another title.
        fixtureCopy(3, 7),
        { ...fixtureCopy(2, 8), id: copyOf(1).id },
        // The copy already proposed for this title.
        { ...fixtureCopy(2, 0) },
      ],
    });
    renderAllocate();
    await ready();

    fireEvent.click(screen.getByRole('button', { name: 'Swap the copy of Title 2' }));
    const picker = within(
      await screen.findByRole('region', { name: 'Available copies of Title 2' }),
    );
    await picker.findByRole('button', { name: /^Use BKZ-000021/ });

    expect(picker.getAllByRole('button', { name: /^Use / }).map((b) => b.textContent)).toEqual([
      expect.stringMatching(/^Use BKZ-000021 · Good/),
    ]);
  });

  it('asks the API only for AVAILABLE copies of the title', async () => {
    const proposal = fixtureProposal(FULL_SIX);
    serveFixture(proposal);
    const asked: URLSearchParams[] = [];
    server.use(
      http.get('*/v1/admin/copies', ({ request }) => {
        asked.push(new URL(request.url).searchParams);
      }),
    );
    renderAllocate();
    await ready();

    fireEvent.click(screen.getByRole('button', { name: 'Swap the copy of Title 4' }));
    await screen.findByRole('button', { name: /^Use BKZ-000041/ });

    expect(asked[0]?.get('titleId')).toBe(titleRef(4).id);
    expect(asked[0]?.get('status')).toBe('AVAILABLE');
  });

  it('swaps a copy and sends the swapped copy', async () => {
    const proposal = fixtureProposal(FULL_SIX);
    serveFixture(proposal);
    server.use(
      http.post('*/v1/admin/batches', () =>
        HttpResponse.json(fixtureBatch(proposal.proposedCopyIds), { status: 201 }),
      ),
    );
    const sent = recordConfirms();
    renderAllocate();
    await ready();

    fireEvent.click(screen.getByRole('button', { name: 'Swap the copy of Title 2' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Use BKZ-000022 · Like new/ }));
    expect(row('Title 2').getByText('Swapped')).toBeInTheDocument();
    fireEvent.click(confirmButton());

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.copyIds[1]).toBe(copyOf(2, 2).id);
    expect(sent[0]!.allowShort).toBe(false);
  });

  it('confirms a short batch only after staff accept that exact shortfall', async () => {
    serveFixture(
      fixtureProposal(['PROPOSED', 'PROPOSED', 'PROPOSED', 'PROPOSED', 'PROPOSED', 'NONE']),
    );
    renderAllocate();
    await ready();

    expect(screen.getByText('5 of 6 books in this batch')).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();
    const shortBox = screen.getByRole('checkbox', {
      name: 'Send it short: 1 book fewer than the plan’s 6',
    });
    fireEvent.click(shortBox);
    expect(confirmButton()).toBeEnabled();

    // A different count needs a fresh tick.
    fireEvent.click(screen.getByRole('button', { name: 'Remove Title 1 from the batch' }));
    expect(
      screen.getByRole('checkbox', { name: 'Send it short: 2 books fewer than the plan’s 6' }),
    ).not.toBeChecked();
    expect(confirmButton()).toBeDisabled();
  });

  it('can’t confirm an empty batch', async () => {
    serveFixture(fixtureProposal(['NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'NONE']));
    renderAllocate();
    await ready();

    expect(screen.getByText('No title in this list has an available copy')).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();
    expect(screen.getByText('Pick at least one copy.')).toBeInTheDocument();
  });

  it('holds confirm while the subscriber has a batch going out (BR-03, swap rule)', async () => {
    const proposal = fixtureProposal(FULL_SIX, { hasOutgoingBatch: true });
    serveFixture(proposal, {
      list: fixtureBucketList(proposal, {
        id: uuid(9002),
        reference: 'B-00012',
        status: 'DELIVERED',
      }),
    });
    renderAllocate();
    await ready();

    expect(screen.getByText('Meera Iyer already has a batch going out')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See B-00012 (delivered)' })).toHaveAttribute(
      'href',
      `/batches/${uuid(9002)}`,
    );
    expect(confirmButton()).toBeDisabled();
  });

  it('resets the draft to the proposal', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    renderAllocate();
    await ready();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Title 1 from the batch' }));
    expect(screen.getByText('5 of 6 books in this batch')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset to the proposal' }));

    expect(screen.getByText('6 of 6 books in this batch')).toBeInTheDocument();
  });
});

describe('allocation page: refusals', () => {
  async function confirmAndGetAlert() {
    renderAllocate();
    await ready();
    fireEvent.click(confirmButton());
    return screen.findByRole('alert');
  }

  it('resets to a fresh proposal when a conflict names no copies', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(409, 'COPY_NOT_AVAILABLE', 'Some copies were taken meanwhile.'),
      ),
    );
    renderAllocate();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Title 1 from the batch' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Send it short/ }));
    fireEvent.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The batch has been reset to a fresh proposal',
    );
    await waitFor(() => expect(screen.getByText('6 of 6 books in this batch')).toBeInTheDocument());
  });

  it('resets too when a conflict names only copies that weren’t sent', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(409, 'COPY_NOT_AVAILABLE', 'Some copies were taken meanwhile.', {
          copyIds: [uuid(7777)],
        }),
      ),
    );

    const alert = await confirmAndGetAlert();
    expect(alert).toHaveTextContent('The batch has been reset to a fresh proposal');
    expect(alert).not.toHaveTextContent('Another allocation took');
  });

  it('links to the open batch on OPEN_BATCH_EXISTS', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(
          409,
          'OPEN_BATCH_EXISTS',
          'Meera Iyer already has an open batch (B-00012).',
          {
            batchId: uuid(9002),
          },
        ),
      ),
    );

    const alert = await confirmAndGetAlert();
    expect(alert).toHaveTextContent(
      'Nothing was confirmed: Meera Iyer already has a batch going out',
    );
    expect(within(alert).getByRole('link', { name: 'See that batch' })).toHaveAttribute(
      'href',
      `/batches/${uuid(9002)}`,
    );
  });

  it('says so when the list is no longer submitted, and holds confirm', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(
          409,
          'BUCKET_LIST_NOT_SUBMITTED',
          'Only a submitted bucket list can be allocated.',
        ),
      ),
      http.get('*/v1/admin/bucket-lists/:id/allocation-proposal', () =>
        apiErrorResponse(
          409,
          'BUCKET_LIST_NOT_SUBMITTED',
          'Only a submitted bucket list can be allocated.',
        ),
      ),
    );
    // The first proposal load succeeds; only the refresh after the refusal sees the change.
    let loads = 0;
    server.use(
      http.get('*/v1/admin/bucket-lists/:id/allocation-proposal', () => {
        loads += 1;
        if (loads === 1) return HttpResponse.json(fixtureProposal(FULL_SIX));
      }),
    );

    const alert = await confirmAndGetAlert();
    expect(alert).toHaveTextContent('This bucket list isn’t waiting for allocation any more');
    await waitFor(() => expect(confirmButton()).toBeDisabled());
    expect(
      screen.getAllByText('This bucket list isn’t waiting for allocation any more'),
    ).toHaveLength(1);
  });

  it('shows the API’s reason for any other refusal and says nothing was confirmed', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(
          409,
          'ILLEGAL_TRANSITION',
          'Only an approved subscriber with an active subscription gets a batch (BR-06).',
        ),
      ),
    );

    const alert = await confirmAndGetAlert();
    expect(alert).toHaveTextContent('Nothing was confirmed');
    expect(alert).toHaveTextContent('active subscription');
  });

  it('never claims a failure when the answer was lost', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(http.post('*/v1/admin/batches', () => HttpResponse.error()));

    const alert = await confirmAndGetAlert();
    expect(alert).toHaveTextContent('We couldn’t tell whether the batch was confirmed');
    expect(alert).not.toHaveTextContent('Nothing was confirmed');
  });

  it('shows the no-permission message when the API refuses the role on confirm', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    server.use(
      http.post('*/v1/admin/batches', () =>
        apiErrorResponse(403, 'FORBIDDEN', 'Your role can’t do this.'),
      ),
    );

    expect(await confirmAndGetAlert()).toHaveTextContent('Your role can’t confirm allocations');
  });
});

describe('allocation page: loading states', () => {
  it('shows the no-permission state when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/bucket-lists/:id/allocation-proposal', () =>
        apiErrorResponse(403, 'FORBIDDEN', 'Your role can’t do this.'),
      ),
    );
    renderAllocate(LIST_ID, staff);

    expect(await screen.findByRole('alert')).toHaveTextContent('You don’t have access to this');
    expect(screen.queryByRole('button', { name: 'Confirm batch' })).toBeNull();
  });

  it('says when the bucket list doesn’t exist', async () => {
    renderAllocate(uuid(4040));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'There is no bucket list at this address',
    );
  });

  it('says when the list is no longer waiting for allocation', async () => {
    server.use(
      http.get('*/v1/admin/bucket-lists/:id/allocation-proposal', () =>
        apiErrorResponse(
          409,
          'BUCKET_LIST_NOT_SUBMITTED',
          'Only a submitted bucket list can be allocated.',
        ),
      ),
    );
    renderAllocate();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This bucket list isn’t waiting for allocation any more',
    );
  });

  it('says it is loading first', async () => {
    serveFixture(fixtureProposal(FULL_SIX));
    renderAllocate();

    expect(await screen.findByText('Loading the allocation proposal…')).toBeInTheDocument();
    await ready();
  });
});
