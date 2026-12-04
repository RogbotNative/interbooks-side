import type { Subscriber, SubscriberStatus } from '@bookz/api-client';
import { configure, fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiError, id, plan, recordCalls, serveSubscriber, subscriber } from './fixtures';

// The full parallel run is slow on Windows: these screens load from the mock API, so give them
// up to 5 s to appear and each test 20 s in all (as the batches tests do).
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const BASE = `/v1/admin/subscribers/${id(1)}`;

function open(account = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path: `/subscribers/${id(1)}` });
}

/** Records POSTs to one action, answering with the subscriber the API would send back. */
function onAction(
  action: 'approve' | 'reject' | 'suspend' | 'reinstate' | 'plan',
  reply: () => Response,
) {
  const recorded = recordCalls('post', `${BASE}/${action}`, reply);
  server.use(recorded.handler);
  return recorded.calls;
}

const answerWith = (record: Subscriber) => () => HttpResponse.json(record);

async function actionsPanel() {
  return within(await screen.findByRole('region', { name: 'Account actions' }));
}

async function startAction(button: string) {
  fireEvent.click((await actionsPanel()).getByRole('button', { name: button }));
}

function typeInto(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function headerStatus(name: string) {
  return within(
    screen.getByRole('heading', { level: 2, name: 'Meera Iyer' }).parentElement!,
  ).getByText(name);
}

describe('approve, reject, suspend and reinstate (BKZ-21)', () => {
  it('approves a pending subscriber without a note', async () => {
    serveSubscriber(subscriber());
    const calls = onAction('approve', answerWith(subscriber({ status: 'APPROVED' })));
    open();

    await startAction('Approve');
    fireEvent.click(screen.getByRole('button', { name: 'Approve subscriber' }));

    expect(await (await actionsPanel()).findByRole('status')).toHaveTextContent(
      'Subscriber approved.',
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toEqual({});
    expect(headerStatus('Approved')).toBeInTheDocument();
    // An approved subscriber can be suspended, not approved again.
    const panel = await actionsPanel();
    expect(panel.getByRole('button', { name: 'Suspend' })).toBeInTheDocument();
    expect(panel.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('approves with a trimmed note', async () => {
    serveSubscriber(subscriber());
    const calls = onAction('approve', answerWith(subscriber({ status: 'APPROVED' })));
    open();

    await startAction('Approve');
    typeInto('Note (optional)', '  ID checked on call  ');
    fireEvent.click(screen.getByRole('button', { name: 'Approve subscriber' }));

    await (await actionsPanel()).findByRole('status');
    expect(calls[0]!.body).toEqual({ note: 'ID checked on call' });
  });

  it('rejects with the reason, trimmed', async () => {
    serveSubscriber(subscriber());
    const calls = onAction(
      'reject',
      answerWith(subscriber({ status: 'REJECTED', statusReason: 'Outside the delivery area' })),
    );
    open();

    await startAction('Reject');
    typeInto('Reason for rejecting', '  Outside the delivery area ');
    fireEvent.click(screen.getByRole('button', { name: 'Reject subscriber' }));

    expect(await (await actionsPanel()).findByRole('status')).toHaveTextContent(
      'Subscriber rejected.',
    );
    expect(calls[0]!.body).toEqual({ reason: 'Outside the delivery area' });
    expect(
      await (
        await actionsPanel()
      ).findByText('There are no account actions for a subscriber who is rejected.'),
    ).toBeInTheDocument();
  });

  it.each([
    ['', 'Give a reason.'],
    ['   ', 'Give a reason.'],
    ['ok', 'Give a reason of at least 3 characters.'],
    ['x'.repeat(501), 'Keep the reason to 500 characters or fewer.'],
  ])('refuses to reject with the reason %j and sends nothing', async (reason, message) => {
    serveSubscriber(subscriber());
    const calls = onAction('reject', answerWith(subscriber({ status: 'REJECTED' })));
    open();

    await startAction('Reject');
    typeInto('Reason for rejecting', reason);
    fireEvent.click(screen.getByRole('button', { name: 'Reject subscriber' }));

    const field = screen.getByLabelText('Reason for rejecting');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(expect.stringContaining(message));
    expect(field).toHaveFocus();
    expect(calls).toHaveLength(0);
    expect(headerStatus('Pending approval')).toBeInTheDocument();
  });

  it('refuses to suspend without a reason and sends nothing', async () => {
    serveSubscriber(subscriber({ status: 'APPROVED' }));
    const calls = onAction('suspend', answerWith(subscriber({ status: 'SUSPENDED' })));
    open();

    await startAction('Suspend');
    fireEvent.click(screen.getByRole('button', { name: 'Suspend subscriber' }));

    expect(screen.getByLabelText('Reason for suspending')).toHaveAccessibleDescription(
      expect.stringContaining('Give a reason.'),
    );
    expect(calls).toHaveLength(0);
  });

  it('refuses a note over the limit and sends nothing', async () => {
    serveSubscriber(subscriber());
    const calls = onAction('approve', answerWith(subscriber({ status: 'APPROVED' })));
    open();

    await startAction('Approve');
    typeInto('Note (optional)', 'n'.repeat(501));
    fireEvent.click(screen.getByRole('button', { name: 'Approve subscriber' }));

    expect(screen.getByLabelText('Note (optional)')).toHaveAccessibleDescription(
      expect.stringContaining('Keep the note to 500 characters or fewer.'),
    );
    expect(calls).toHaveLength(0);
  });

  it('suspends an approved subscriber with a reason', async () => {
    serveSubscriber(subscriber({ status: 'APPROVED' }));
    const calls = onAction('suspend', answerWith(subscriber({ status: 'SUSPENDED' })));
    open();

    await startAction('Suspend');
    typeInto('Reason for suspending', 'Two batches overdue');
    fireEvent.click(screen.getByRole('button', { name: 'Suspend subscriber' }));

    expect(await (await actionsPanel()).findByRole('status')).toHaveTextContent(
      'Subscriber suspended.',
    );
    expect(calls[0]!.body).toEqual({ reason: 'Two batches overdue' });
    expect((await actionsPanel()).getByRole('button', { name: 'Reinstate' })).toBeInTheDocument();
  });

  it('reinstates a suspended subscriber', async () => {
    serveSubscriber(subscriber({ status: 'SUSPENDED', statusReason: 'Two batches overdue' }));
    const calls = onAction('reinstate', answerWith(subscriber({ status: 'APPROVED' })));
    open();

    await startAction('Reinstate');
    fireEvent.click(screen.getByRole('button', { name: 'Reinstate subscriber' }));

    expect(await (await actionsPanel()).findByRole('status')).toHaveTextContent(
      'Subscriber reinstated.',
    );
    expect(calls[0]!.body).toEqual({});
  });

  it.each<[SubscriberStatus, string[]]>([
    ['PENDING_APPROVAL', ['Approve', 'Reject']],
    ['APPROVED', ['Suspend']],
    ['SUSPENDED', ['Reinstate']],
    ['REJECTED', []],
    ['DELETION_REQUESTED', []],
    ['DELETED', []],
  ])('offers a %s subscriber only %j', async (status, offered) => {
    serveSubscriber(subscriber({ status }));
    open();

    const panel = await actionsPanel();
    const buttons = panel.queryAllByRole('button').map((button) => button.textContent);
    expect(buttons).toEqual(offered);
  });

  it('cancels without sending anything', async () => {
    serveSubscriber(subscriber());
    const calls = onAction('reject', answerWith(subscriber({ status: 'REJECTED' })));
    open();

    await startAction('Reject');
    typeInto('Reason for rejecting', 'Changed my mind');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect((await actionsPanel()).getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('shows the API’s refusal and leaves the status as it was', async () => {
    serveSubscriber(subscriber());
    onAction('approve', () => apiError(403, 'FORBIDDEN'));
    open();

    await startAction('Approve');
    fireEvent.click(screen.getByRole('button', { name: 'Approve subscriber' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your role can’t do this. Only a Super Admin can.',
    );
    expect(headerStatus('Pending approval')).toBeInTheDocument();
  });

  it('explains when the status changed in the meantime', async () => {
    serveSubscriber(subscriber({ status: 'APPROVED' }));
    onAction('suspend', () => apiError(409, 'ILLEGAL_TRANSITION'));
    open();

    await startAction('Suspend');
    typeInto('Reason for suspending', 'Two batches overdue');
    fireEvent.click(screen.getByRole('button', { name: 'Suspend subscriber' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This can’t be done from the current status.',
    );
  });

  it('puts the API’s validation message on the reason field', async () => {
    serveSubscriber(subscriber());
    onAction('reject', () =>
      HttpResponse.json(
        {
          code: 'VALIDATION_FAILED',
          message: 'Some fields are not valid.',
          details: { issues: [{ path: 'reason', message: 'Reason is too vague' }] },
        },
        { status: 400 },
      ),
    );
    open();

    await startAction('Reject');
    typeInto('Reason for rejecting', 'Because');
    fireEvent.click(screen.getByRole('button', { name: 'Reject subscriber' }));

    await screen.findByRole('alert');
    expect(screen.getByLabelText('Reason for rejecting')).toHaveAccessibleDescription(
      expect.stringContaining('Reason is too vague'),
    );
  });
});

describe('assign a plan (BKZ-21)', () => {
  function planPanel() {
    return screen.findByRole('region', { name: 'Plan and subscription' }).then(within);
  }

  it('offers only plans on sale, with the fee in rupees', async () => {
    serveSubscriber(subscriber());
    open();

    const select = await (await planPanel()).findByLabelText('Plan for the next checkout');
    const options = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toEqual(['Choose a plan', 'Reader · 6 books a batch · ₹1,499.00 a month']);
  });

  it('assigns the chosen plan', async () => {
    serveSubscriber(subscriber());
    const calls = onAction(
      'plan',
      answerWith(subscriber({ assignedPlan: { id: id(101), name: 'Reader' } })),
    );
    open();

    const panel = await planPanel();
    fireEvent.change(await panel.findByLabelText('Plan for the next checkout'), {
      target: { value: id(101) },
    });
    fireEvent.click(panel.getByRole('button', { name: 'Assign plan' }));

    expect(await panel.findByRole('status')).toHaveTextContent('Plan assigned: Reader.');
    expect(calls[0]!.body).toEqual({ planId: id(101) });
    expect(panel.getByText('Plan for next checkout').nextSibling).toHaveTextContent('Reader');
  });

  it('asks for a plan before sending anything', async () => {
    serveSubscriber(subscriber());
    const calls = onAction('plan', answerWith(subscriber()));
    open();

    const panel = await planPanel();
    await panel.findByLabelText('Plan for the next checkout');
    fireEvent.click(panel.getByRole('button', { name: 'Assign plan' }));

    expect(panel.getByLabelText('Plan for the next checkout')).toHaveAccessibleDescription(
      expect.stringContaining('Choose a plan.'),
    );
    expect(calls).toHaveLength(0);
  });

  it('does not resend the plan already assigned', async () => {
    serveSubscriber(subscriber({ assignedPlan: { id: id(101), name: 'Reader' } }));
    const calls = onAction('plan', answerWith(subscriber()));
    open();

    const panel = await planPanel();
    expect(await panel.findByLabelText('Plan for the next checkout')).toHaveValue(id(101));
    fireEvent.click(panel.getByRole('button', { name: 'Assign plan' }));

    expect(panel.getByLabelText('Plan for the next checkout')).toHaveAccessibleDescription(
      expect.stringContaining('This plan is already assigned.'),
    );
    expect(calls).toHaveLength(0);
  });

  it('says so when the plan stopped selling in the meantime', async () => {
    serveSubscriber(subscriber());
    onAction('plan', () => apiError(409, 'PLAN_INACTIVE'));
    open();

    const panel = await planPanel();
    fireEvent.change(await panel.findByLabelText('Plan for the next checkout'), {
      target: { value: id(101) },
    });
    fireEvent.click(panel.getByRole('button', { name: 'Assign plan' }));

    expect(await panel.findByRole('alert')).toHaveTextContent('That plan is no longer on sale.');
  });

  it('says so when no plan is on sale', async () => {
    serveSubscriber(subscriber(), { plans: [plan({ active: false })] });
    open();

    const panel = await planPanel();
    expect(await panel.findByText(/No plan is on sale/)).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Create a plan' })).toHaveAttribute(
      'href',
      '/plans/new',
    );
  });

  it('is not offered for a rejected subscriber', async () => {
    serveSubscriber(subscriber({ status: 'REJECTED' }));
    open();

    await actionsPanel();
    expect(screen.queryByLabelText('Plan for the next checkout')).toBeNull();
  });
});

describe('Staff never sees Super-Admin-only actions (PRODUCT.md §2)', () => {
  it.each<SubscriberStatus>(['PENDING_APPROVAL', 'APPROVED', 'SUSPENDED'])(
    'shows Staff a %s subscriber read-only, and never asks for plans',
    async (status) => {
      const { batchCalls, planCalls } = serveSubscriber(subscriber({ status }));
      open(staff);

      // Wait until the whole page, batches included, has loaded.
      expect(await screen.findByRole('table', { name: 'Batch history' })).toBeInTheDocument();
      expect(batchCalls).toHaveLength(1);

      expect(screen.queryByRole('region', { name: 'Account actions' })).toBeNull();
      for (const name of ['Approve', 'Reject', 'Suspend', 'Reinstate', 'Assign plan']) {
        expect(screen.queryByRole('button', { name })).toBeNull();
      }
      expect(screen.queryByLabelText('Plan for the next checkout')).toBeNull();
      expect(planCalls).toHaveLength(0);
      expect(
        screen.getByText(
          'Only a Super Admin can approve, reject, suspend or reinstate a subscriber, or assign a plan.',
        ),
      ).toBeInTheDocument();
    },
  );
});
