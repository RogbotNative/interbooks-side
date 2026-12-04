import { demoStore, resetDemoStore } from '@bookz/api-client/mocks';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { staff } from '../../../test/fakeAuthAdapter';
import { server } from '../../../test/server';
import { bodyRows, renderInventory, watchRequests } from './helpers';

beforeEach(() => {
  resetDemoStore();
});

const empty = { items: [], nextCursor: null };

async function titlesTable() {
  return screen.findByRole('table', { name: 'Titles' });
}

function lastQuery(seen: { url: URL }[]) {
  return seen.at(-1)?.url.searchParams;
}

describe('titles list', () => {
  it('lists the titles 25 to a page, with their status and copies', async () => {
    renderInventory();

    const rows = bodyRows(await titlesTable());
    expect(rows).toHaveLength(25);
    expect(within(rows[0]!).getByText(/^\d+ of \d+$/)).toBeInTheDocument();
    expect(within(rows[0]!).getByText(/Active|Archived/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Titles', current: 'page' })).toBeInTheDocument();
  });

  it('pages forward with the API’s cursor and back again', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    renderInventory();
    const firstName = within(bodyRows(await titlesTable())[0]!).getAllByRole('cell')[1]!
      .textContent;

    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    await waitFor(() => expect(lastQuery(seen)?.get('cursor')).toBe('25'));
    await waitFor(() =>
      expect(within(bodyRows(screen.getByRole('table'))[0]!).queryByText(firstName!)).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(await screen.findByText('Page 1')).toBeInTheDocument();
    expect(await screen.findByText(firstName!)).toBeInTheDocument();
  });

  it('searches by name and keeps the search in the URL', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    const { router } = renderInventory();
    await titlesTable();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search titles' }), {
      target: { value: '  Monsoon Palaces ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(lastQuery(seen)?.get('q')).toBe('Monsoon Palaces'));
    await waitFor(() => expect(bodyRows(screen.getByRole('table'))).toHaveLength(1));
    expect(screen.getByText('Monsoon Palaces')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=Monsoon+Palaces');
  });

  it('refuses a search longer than the contract allows, without asking the API', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    renderInventory();
    await titlesTable();
    const box = screen.getByRole('searchbox', { name: 'Search titles' });

    fireEvent.change(box, { target: { value: 'x'.repeat(101) } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('Use 100 characters or fewer.')).toBeInTheDocument();
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(box).toHaveFocus();
    expect(seen.some((request) => request.url.searchParams.has('q'))).toBe(false);
  });

  it('filters by category, tag, status and availability', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    renderInventory();
    await titlesTable();
    const [category] = demoStore().categories;
    const [tag] = demoStore().tags;

    await waitFor(() =>
      expect(screen.getByRole('option', { name: category!.name })).toBeInTheDocument(),
    );
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: category!.id } });
    await waitFor(() => expect(lastQuery(seen)?.get('categoryId')).toBe(category!.id));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: tag!.name })).toBeInTheDocument(),
    );
    fireEvent.change(screen.getByLabelText('Tag'), { target: { value: tag!.id } });
    await waitFor(() => expect(lastQuery(seen)?.get('tagId')).toBe(tag!.id));

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } });
    await waitFor(() => expect(lastQuery(seen)?.get('status')).toBe('ACTIVE'));

    fireEvent.change(screen.getByLabelText('Availability'), { target: { value: 'IN_STOCK' } });
    await waitFor(() => expect(lastQuery(seen)?.get('availability')).toBe('IN_STOCK'));
    expect(lastQuery(seen)?.get('categoryId')).toBe(category!.id);
  });

  it('shows only archived titles when asked', async () => {
    renderInventory('/inventory?status=ARCHIVED');

    await waitFor(async () => expect(bodyRows(await titlesTable())).toHaveLength(2));
    for (const row of bodyRows(screen.getByRole('table'))) {
      expect(within(row).getByText('Archived')).toBeInTheDocument();
    }
  });

  it('turns one page per press while the next page loads', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    renderInventory();
    await titlesTable();
    const next = screen.getByRole('button', { name: 'Next page' });

    fireEvent.click(next);
    fireEvent.click(next);

    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    await waitFor(() => expect(lastQuery(seen)?.get('cursor')).toBe('25'));
    expect(seen.filter((request) => request.url.searchParams.has('cursor'))).toHaveLength(1);
    expect(screen.queryByText('Page 3')).toBeNull();
  });

  it('still goes back while the next page loads', async () => {
    renderInventory();
    await titlesTable();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Page 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));

    expect(await screen.findByText('Page 1')).toBeInTheDocument();
  });

  it('starts again at page 1 when a filter changes', async () => {
    renderInventory();
    await titlesTable();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Page 2')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ACTIVE' } });

    expect(await screen.findByText('Page 1')).toBeInTheDocument();
  });

  it('ignores filter values in the URL that the contract wouldn’t accept', async () => {
    const seen = watchRequests('get', '/v1/admin/titles');
    renderInventory('/inventory?status=BOGUS&categoryId=not-a-uuid&availability=SOME');
    await titlesTable();

    const query = lastQuery(seen)!;
    expect(query.has('status')).toBe(false);
    expect(query.has('categoryId')).toBe(false);
    expect(query.has('availability')).toBe(false);
  });

  it('gives Staff the same list', async () => {
    renderInventory('/inventory', staff);

    expect(bodyRows(await titlesTable())).toHaveLength(25);
  });
});

describe('titles list states', () => {
  it('says it is loading first', async () => {
    renderInventory();

    expect(await screen.findByText('Loading titles…')).toBeInTheDocument();
    expect(await titlesTable()).toBeInTheDocument();
  });

  it('invites the first title when the catalogue is empty', async () => {
    server.use(http.get('*/v1/admin/titles', () => HttpResponse.json(empty)));
    renderInventory();

    expect(await screen.findByText('No titles yet. Add the first one.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says nothing matches, and clears the filters on request', async () => {
    server.use(http.get('*/v1/admin/titles', () => HttpResponse.json(empty)));
    const { router } = renderInventory('/inventory?status=ARCHIVED&q=zzz');

    expect(await screen.findByText('No titles match your search and filters.')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.getByRole('searchbox', { name: 'Search titles' })).toHaveValue('');
  });

  it('says so when the list can’t load, and tries again on request', async () => {
    server.use(
      http.get(
        '*/v1/admin/titles',
        () => HttpResponse.json({ code: 'CONFLICT', message: 'Busy.' }, { status: 409 }),
        { once: true },
      ),
    );
    renderInventory();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Couldn’t load titles.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await titlesTable()).toBeInTheDocument();
  });

  it('says when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/titles', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'No.' }, { status: 403 }),
      ),
    );
    renderInventory('/inventory', staff);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You don’t have permission to see titles.',
    );
    expect(screen.queryByRole('table')).toBeNull();
  });
});
