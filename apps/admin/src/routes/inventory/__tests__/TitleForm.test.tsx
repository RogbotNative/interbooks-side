import { demoStore, resetDemoStore } from '@bookz/api-client/mocks';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { staff } from '../../../test/fakeAuthAdapter';
import { server } from '../../../test/server';
import { renderInventory, watchRequests } from './helpers';

beforeEach(() => {
  resetDemoStore();
});

const monsoon = () => demoStore().titles.find((title) => title.name === 'Monsoon Palaces')!;

/** An active title none of whose copies are reserved, out or in inspection: archivable. */
function archivableTitle() {
  const { titles, copies } = demoStore();
  return titles.find(
    (title) =>
      title.status === 'ACTIVE' &&
      copies
        .filter((copy) => copy.titleId === title.id)
        .every((copy) => ['AVAILABLE', 'DAMAGED', 'RETIRED'].includes(copy.status)),
  )!;
}

function field(form: HTMLElement, name: RegExp) {
  return within(form).getByRole('textbox', { name });
}

function type(form: HTMLElement, name: RegExp, value: string) {
  fireEvent.change(field(form, name), { target: { value } });
}

async function newTitleForm() {
  return screen.findByRole('form', { name: 'Add title' });
}

function fillRequired(form: HTMLElement) {
  type(form, /^Name/, 'Salt Roads');
  type(form, /^Authors/, 'Meera Pillai\nKabir Shah');
  type(form, /^Publisher/, 'Marigold Press');
}

function apiError(status: number, code: string, details?: Record<string, unknown>) {
  return () => HttpResponse.json({ code, message: 'Refused.', details }, { status });
}

describe('adding a title', () => {
  it('sends the checked form and opens the new title to add copies', async () => {
    const posts = watchRequests('post', '/v1/admin/titles');
    const { router } = renderInventory('/inventory/titles/new');
    const form = await newTitleForm();
    const [category] = demoStore().categories;

    fillRequired(form);
    type(form, /^ISBN-13/, '978-0-14-300072-3');
    type(form, /^Year published/, '2024');
    fireEvent.click(await within(form).findByRole('checkbox', { name: category!.name }));
    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    expect(await screen.findByText('Title added. Add its copies below.')).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(/^\/inventory\/titles\/[0-9a-f-]{36}$/);
    expect(screen.getByRole('heading', { level: 2, name: 'Salt Roads' })).toBeInTheDocument();
    expect(posts.map((request) => request.body)).toEqual([
      {
        name: 'Salt Roads',
        authors: ['Meera Pillai', 'Kabir Shah'],
        publisher: 'Marigold Press',
        isbn13: '9780143000723',
        publishedYear: 2024,
        categoryIds: [category!.id],
        tagIds: [],
      },
    ]);
  });

  it('announces the problems, marks each field and focuses the first, without sending', async () => {
    const posts = watchRequests('post', '/v1/admin/titles');
    renderInventory('/inventory/titles/new');
    const form = await newTitleForm();

    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Check the 3 highlighted fields.',
    );
    const name = field(form, /^Name/);
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Enter the title’s name.');
    expect(name).toHaveFocus();
    expect(field(form, /^Authors/)).toHaveAccessibleDescription(
      'One author per line Add at least one author.',
    );
    expect(field(form, /^Publisher/)).toHaveAccessibleDescription('Enter the publisher.');
    expect(posts).toHaveLength(0);
  });

  it('refuses a bad number before sending', async () => {
    const posts = watchRequests('post', '/v1/admin/titles');
    renderInventory('/inventory/titles/new');
    const form = await newTitleForm();
    fillRequired(form);
    type(form, /^Pages/, '0');

    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    expect(await within(form).findByText('Use 1 or more.')).toBeInTheDocument();
    expect(field(form, /^Pages/)).toHaveFocus();
    expect(posts).toHaveLength(0);
  });

  it('puts the API’s duplicate-ISBN refusal on the ISBN field', async () => {
    server.use(http.post('*/v1/admin/titles', apiError(409, 'DUPLICATE_ISBN')));
    renderInventory('/inventory/titles/new');
    const form = await newTitleForm();
    fillRequired(form);
    type(form, /^ISBN-13/, '9780143000723');

    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    const message = 'A title with this ISBN and edition already exists.';
    expect(await within(form).findByRole('alert')).toHaveTextContent(message);
    const isbn = field(form, /^ISBN-13/);
    expect(isbn).toHaveAttribute('aria-invalid', 'true');
    expect(isbn).toHaveAccessibleDescription(`13 digits; spaces and hyphens are fine ${message}`);
    expect(isbn).toHaveFocus();
  });

  it('maps the API’s own validation issues back to their fields', async () => {
    server.use(
      http.post(
        '*/v1/admin/titles',
        apiError(400, 'VALIDATION_FAILED', {
          issues: [{ path: 'publisher', message: 'The API says no.' }],
        }),
      ),
    );
    renderInventory('/inventory/titles/new');
    const form = await newTitleForm();
    fillRequired(form);

    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    await waitFor(() =>
      expect(field(form, /^Publisher/)).toHaveAccessibleDescription('The API says no.'),
    );
    expect(within(form).getByRole('alert')).toHaveTextContent('Some fields aren’t valid.');
  });

  it('says so when the API refuses the role', async () => {
    server.use(http.post('*/v1/admin/titles', apiError(403, 'FORBIDDEN')));
    renderInventory('/inventory/titles/new', staff);
    const form = await newTitleForm();
    fillRequired(form);

    fireEvent.click(within(form).getByRole('button', { name: 'Add title' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Your role can’t do this. Ask a Super Admin if you need it.',
    );
  });
});

describe('editing a title', () => {
  async function editForm(path = `/inventory/titles/${monsoon().id}`) {
    renderInventory(path);
    return screen.findByRole('form', { name: 'Save changes' });
  }

  it('starts from the saved title and shows its images read-only', async () => {
    const form = await editForm();

    expect(field(form, /^Name/)).toHaveValue('Monsoon Palaces');
    expect(field(form, /^Authors/)).toHaveValue('Aditi Rathore');
    expect(within(form).getByRole('img', { name: 'Cover of Monsoon Palaces' })).toBeInTheDocument();
    expect(form.querySelector('input[type="file"]')).toBeNull();
  });

  it('sends only the changed field, then says it saved', async () => {
    const patches = watchRequests('patch', `/v1/admin/titles/${monsoon().id}`);
    const form = await editForm();

    type(form, /^Subtitle/, 'Stepwells and Lakes');
    fireEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await within(form).findByText('Changes saved.')).toBeInTheDocument();
    expect(patches.map((request) => request.body)).toEqual([{ subtitle: 'Stepwells and Lakes' }]);

    // The saved values are the new starting point: saving again has nothing to send.
    fireEvent.click(within(form).getByRole('button', { name: 'Save changes' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Change something before saving.',
    );
    expect(patches).toHaveLength(1);
  });

  it('refuses to save when nothing changed', async () => {
    const patches = watchRequests('patch', `/v1/admin/titles/${monsoon().id}`);
    const form = await editForm();

    fireEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Change something before saving.',
    );
    expect(patches).toHaveLength(0);
  });

  it('says a saved ISBN can’t be removed yet', async () => {
    const patches = watchRequests('patch', `/v1/admin/titles/${monsoon().id}`);
    const form = await editForm();

    type(form, /^ISBN-13/, '');
    fireEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await within(form).findByText('A saved ISBN can’t be removed yet.')).toBeInTheDocument();
    expect(patches).toHaveLength(0);
  });

  it('archives after a confirm, then restores', async () => {
    const title = archivableTitle();
    renderInventory(`/inventory/titles/${title.id}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Archive title' }));
    const question = screen.getByRole('group', { name: /^Archive “/ });
    expect(within(question).getByText(/Subscribers won’t see it/)).toHaveFocus();
    fireEvent.click(within(question).getByRole('button', { name: 'Archive' }));

    expect(
      await screen.findByText('Title archived. Subscribers no longer see it.'),
    ).toBeInTheDocument();
    // The pressed button is gone, so focus lands on the one that replaced it.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Restore title' })).toHaveFocus(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Restore title' }));
    expect(
      await screen.findByText('Title restored. Subscribers can see it again.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Archive title' })).toHaveFocus(),
    );
  });

  it('keeps the title when the archive is cancelled', async () => {
    const posts = watchRequests('post', `/v1/admin/titles/${monsoon().id}/archive`);
    renderInventory(`/inventory/titles/${monsoon().id}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Archive title' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('button', { name: 'Archive title' })).toHaveFocus();
    expect(posts).toHaveLength(0);
  });

  it('explains why the API refuses to archive a title with copies out', async () => {
    server.use(
      http.post('*/v1/admin/titles/:titleId/archive', apiError(409, 'TITLE_HAS_COPIES_OUT')),
    );
    renderInventory(`/inventory/titles/${monsoon().id}`);

    fireEvent.click(await screen.findByRole('button', { name: 'Archive title' }));
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /still reserved, out with subscribers or being inspected/,
    );
  });

  it('goes back to the list with the filters it came from', async () => {
    const { router } = renderInventory('/inventory?status=ARCHIVED');
    const table = await screen.findByRole('table', { name: 'Titles' });
    fireEvent.click(within(table).getAllByRole('link')[0]!);

    fireEvent.click(await screen.findByRole('link', { name: 'Back to titles' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/inventory'));
    expect(router.state.location.search).toBe('?status=ARCHIVED');
  });
});

describe('title page states', () => {
  it('says when there is no such title', async () => {
    renderInventory('/inventory/titles/3f2a9c1e-8b7d-4e6f-a5c4-000000000999');

    expect(await screen.findByRole('alert')).toHaveTextContent('There’s no such title.');
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('says when the API refuses the role', async () => {
    server.use(http.get('*/v1/admin/titles/:titleId', apiError(403, 'FORBIDDEN')));
    renderInventory(`/inventory/titles/${monsoon().id}`, staff);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You don’t have permission to see this title.',
    );
  });
});
