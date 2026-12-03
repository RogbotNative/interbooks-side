import type { Plan } from '@bookz/api-client';
import { configure, fireEvent, screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiError, id, plan, recordCalls } from '../../subscribers/__tests__/fixtures';

// The full parallel run is slow on Windows: these screens load from the mock API, so give them
// up to 5 s to appear and each test 20 s in all (as the batches tests do).
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const PLANS = '/v1/admin/plans';
const ONE = `${PLANS}/${id(101)}`;

function open(path: string) {
  // The list page loads after a save.
  server.use(recordCalls('get', PLANS, () => HttpResponse.json({ items: [plan()] })).handler);
  return renderAdmin({ sections: adminRoutes, restored: superAdmin, path });
}

function onCreate(reply: (body: unknown) => Response = (body) => created(body)) {
  const recorded = recordCalls('post', PLANS, reply);
  server.use(recorded.handler);
  return recorded.calls;
}

function created(body: unknown) {
  return HttpResponse.json(plan({ ...(body as Partial<Plan>) }), { status: 201 });
}

function fill(values: Partial<Record<string, string>>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

const valid = {
  'Plan name': 'Reader',
  'Books per batch': '6',
  'Monthly fee in rupees': '1,499.50',
  'Deposit in rupees': '0',
};

describe('new plan: rupees typed in, integer paise saved (BKZ-21)', () => {
  it('creates a plan with every amount in whole paise', async () => {
    const calls = onCreate();
    const { pathname } = open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill({ ...valid, 'Description (optional)': '  Six books a month  ' });
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    expect(await screen.findByText('Plan created: Reader.')).toHaveAttribute('role', 'status');
    expect(pathname()).toBe('/plans');
    expect(calls[0]!.body).toEqual({
      name: 'Reader',
      description: 'Six books a month',
      booksPerBatch: 6,
      monthlyFeePaise: 149950,
      depositPaise: 0,
    });
    const body = calls[0]!.body as Record<string, number>;
    expect(Number.isInteger(body['monthlyFeePaise'])).toBe(true);
    expect(Number.isInteger(body['depositPaise'])).toBe(true);
  });

  it('leaves out an empty description', async () => {
    const calls = onCreate();
    open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill(valid);
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    await screen.findByText('Plan created: Reader.');
    expect(calls[0]!.body).not.toHaveProperty('description');
  });

  it('keeps exact paise where float maths would not: ₹4.35 is 435 paise', async () => {
    const calls = onCreate();
    open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill({ ...valid, 'Monthly fee in rupees': '4.35', 'Deposit in rupees': '0.29' });
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    await screen.findByText('Plan created: Reader.');
    expect(calls[0]!.body).toMatchObject({ monthlyFeePaise: 435, depositPaise: 29 });
  });

  // One negative test per rule. Each leaves every other field valid and sends nothing.
  it.each([
    ['Plan name', '', 'Give the plan a name of up to 60 characters.'],
    ['Plan name', '   ', 'Give the plan a name of up to 60 characters.'],
    ['Plan name', 'x'.repeat(61), 'Give the plan a name of up to 60 characters.'],
    ['Description (optional)', 'd'.repeat(501), 'Keep the description to 500 characters or fewer.'],
    ['Books per batch', '', 'Enter the number of books per batch.'],
    ['Books per batch', '5', 'Books per batch must be from 6 to 10.'],
    ['Books per batch', '11', 'Books per batch must be from 6 to 10.'],
    ['Books per batch', '0', 'Books per batch must be from 6 to 10.'],
    ['Books per batch', '7.5', 'Use a whole number from 6 to 10.'],
    ['Books per batch', '-6', 'Use a whole number from 6 to 10.'],
    ['Books per batch', 'six', 'Use a whole number from 6 to 10.'],
    ['Monthly fee in rupees', '', 'Enter an amount in rupees.'],
    ['Monthly fee in rupees', '-1', 'The amount can’t be negative.'],
    ['Monthly fee in rupees', '0', 'The monthly fee must be more than ₹0.'],
    ['Monthly fee in rupees', '0.00', 'The monthly fee must be more than ₹0.'],
    ['Monthly fee in rupees', '1.234', 'Use at most 2 decimal places'],
    ['Monthly fee in rupees', 'abc', 'Use digits only, like 1499 or 1499.50.'],
    ['Monthly fee in rupees', '1e3', 'Use digits only, like 1499 or 1499.50.'],
    ['Deposit in rupees', '', 'Enter the deposit in rupees, or 0 for no deposit.'],
    ['Deposit in rupees', '-500', 'The amount can’t be negative.'],
    ['Deposit in rupees', '0.001', 'Use at most 2 decimal places'],
  ])('refuses %s = %j and sends nothing', async (label, value, message) => {
    const calls = onCreate();
    open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill({ ...valid, [label]: value });
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    const field = screen.getByLabelText(label);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(expect.stringContaining(message));
    expect(field).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent('Check the field marked below.');
    expect(calls).toHaveLength(0);
  });

  it('counts every problem and focuses the first', async () => {
    const calls = onCreate();
    open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill({ ...valid, 'Books per batch': '12', 'Deposit in rupees': '-1' });
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Check the 2 fields marked below.');
    expect(screen.getByLabelText('Books per batch')).toHaveFocus();
    expect(calls).toHaveLength(0);
  });

  it('puts the API’s validation problems on their fields', async () => {
    onCreate(() =>
      HttpResponse.json(
        {
          code: 'VALIDATION_FAILED',
          message: 'Some fields are not valid.',
          details: { issues: [{ path: 'monthlyFeePaise', message: 'Too small for a plan' }] },
        },
        { status: 400 },
      ),
    );
    open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill(valid);
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Some fields are not valid.');
    expect(screen.getByLabelText('Monthly fee in rupees')).toHaveAccessibleDescription(
      expect.stringContaining('Too small for a plan'),
    );
  });

  it('shows the API’s refusal and stays on the form', async () => {
    onCreate(() => apiError(403, 'FORBIDDEN'));
    const { pathname } = open('/plans/new');
    await screen.findByLabelText('Plan name');

    fill(valid);
    fireEvent.click(screen.getByRole('button', { name: 'Create plan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Your role can’t do this.');
    expect(pathname()).toBe('/plans/new');
  });
});

describe('edit plan (BKZ-21)', () => {
  function serveOne(record: Plan = plan()) {
    server.use(recordCalls('get', ONE, () => HttpResponse.json(record)).handler);
  }

  function onPatch(reply: (body: unknown) => Response) {
    const recorded = recordCalls('patch', ONE, reply);
    server.use(recorded.handler);
    return recorded.calls;
  }

  it('fills the form from the plan, with paise shown as rupees', async () => {
    serveOne(plan({ monthlyFeePaise: 149950, depositPaise: 250000 }));
    open(`/plans/${id(101)}`);

    expect(await screen.findByLabelText('Plan name')).toHaveValue('Reader');
    expect(screen.getByLabelText('Books per batch')).toHaveValue('6');
    expect(screen.getByLabelText('Monthly fee in rupees')).toHaveValue('1499.50');
    expect(screen.getByLabelText('Deposit in rupees')).toHaveValue('2500.00');
    expect(screen.getByText('12 subscribers are on this plan.')).toBeInTheDocument();
  });

  it('sends only what changed', async () => {
    serveOne();
    const calls = onPatch((body) => HttpResponse.json(plan(body as Partial<Plan>)));
    const { pathname } = open(`/plans/${id(101)}`);
    await screen.findByLabelText('Plan name');

    fill({ 'Monthly fee in rupees': '1599', 'Books per batch': '8' });
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));

    expect(await screen.findByText('Plan saved: Reader.')).toHaveAttribute('role', 'status');
    expect(pathname()).toBe('/plans');
    expect(calls[0]!.body).toEqual({ monthlyFeePaise: 159900, booksPerBatch: 8 });
  });

  it('sends a cleared description as empty', async () => {
    serveOne();
    const calls = onPatch(() => HttpResponse.json(plan({ description: null })));
    open(`/plans/${id(101)}`);
    await screen.findByLabelText('Plan name');

    fill({ 'Description (optional)': '' });
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));

    await screen.findByText('Plan saved: Reader.');
    expect(calls[0]!.body).toEqual({ description: '' });
  });

  it('says so when nothing changed, and sends nothing', async () => {
    serveOne();
    const calls = onPatch(() => HttpResponse.json(plan()));
    open(`/plans/${id(101)}`);
    await screen.findByLabelText('Plan name');

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing changed.');
    expect(calls).toHaveLength(0);
  });

  it('refuses books per batch outside 6–10 when editing too', async () => {
    serveOne();
    const calls = onPatch(() => HttpResponse.json(plan()));
    open(`/plans/${id(101)}`);
    await screen.findByLabelText('Plan name');

    fill({ 'Books per batch': '11' });
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));

    expect(screen.getByLabelText('Books per batch')).toHaveAccessibleDescription(
      expect.stringContaining('Books per batch must be from 6 to 10.'),
    );
    expect(calls).toHaveLength(0);
  });

  it('says so when there is no such plan', async () => {
    server.use(recordCalls('get', ONE, () => apiError(404, 'NOT_FOUND')).handler);
    open(`/plans/${id(101)}`);

    expect(await screen.findByRole('alert')).toHaveTextContent('There’s no plan at this address');
  });

  it('stops selling a plan', async () => {
    serveOne();
    const calls = recordCalls('post', `${ONE}/deactivate`, () =>
      HttpResponse.json(plan({ active: false })),
    );
    server.use(calls.handler);
    open(`/plans/${id(101)}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Stop selling' }));

    expect(
      await screen.findByText('The plan is no longer on sale. Existing subscriptions continue.'),
    ).toHaveAttribute('role', 'status');
    expect(calls.calls).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Start selling' })).toBeInTheDocument();
  });

  it('starts selling a plan again', async () => {
    serveOne(plan({ active: false }));
    const calls = recordCalls('post', `${ONE}/activate`, () =>
      HttpResponse.json(plan({ active: true })),
    );
    server.use(calls.handler);
    open(`/plans/${id(101)}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Start selling' }));

    expect(await screen.findByText('The plan is on sale again.')).toHaveAttribute('role', 'status');
    await waitFor(() => expect(calls.calls).toHaveLength(1));
  });
});
