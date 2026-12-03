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

const PATH = '/inventory/categories';

function byName<T extends { name: string }>(records: readonly T[]): T[] {
  return [...records].sort((a, b) => a.name.localeCompare(b.name));
}

function usedBy(kind: 'categoryIds' | 'tagIds', id: string): number {
  return demoStore().titles.filter((title) => title[kind].includes(id)).length;
}

function rowFor(table: HTMLElement, name: string): HTMLElement {
  const row = bodyRows(table).find((candidate) => within(candidate).queryByText(name));
  if (!row) throw new Error(`no row for ${name}`);
  return row;
}

function region(name: 'Categories' | 'Tags') {
  return screen.findByRole('region', { name });
}

/** The panel's one-line outcome, announced politely. */
async function expectStatus(name: 'Categories' | 'Tags', text: string) {
  expect(await within(await region(name)).findByText(text)).toHaveAttribute('role', 'status');
}

async function addName(form: HTMLElement, label: RegExp, name: string, submit: string) {
  fireEvent.change(within(form).getByRole('textbox', { name: label }), {
    target: { value: name },
  });
  fireEvent.click(within(form).getByRole('button', { name: submit }));
}

describe('categories', () => {
  it('lists every category with its slug and how many titles use it', async () => {
    renderInventory(PATH);

    // The file's first render also loads the page's modules, so give it longer.
    const table = await screen.findByRole('table', { name: 'All categories' }, { timeout: 5000 });
    const expected = byName(demoStore().categories);
    expect(bodyRows(table)).toHaveLength(expected.length);
    const first = expected[0]!;
    const row = rowFor(table, first.name);
    expect(within(row).getByText(first.slug)).toBeInTheDocument();
    expect(within(row).getByText(String(usedBy('categoryIds', first.id)))).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Categories and tags', current: 'page' }),
    ).toBeInTheDocument();
  });

  it('adds a category, trimmed, and lists it', async () => {
    const posts = watchRequests('post', '/v1/admin/categories');
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });

    await addName(
      screen.getByRole('form', { name: 'Add a category' }),
      /^New category/,
      '  Travel journals ',
      'Add category',
    );

    await expectStatus('Categories', 'Category “Travel journals” added.');
    expect(posts.map((request) => request.body)).toEqual([{ name: 'Travel journals' }]);
    await waitFor(() =>
      expect(
        rowFor(screen.getByRole('table', { name: 'All categories' }), 'Travel journals'),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole('textbox', { name: /^New category/ })).toHaveValue('');
  });

  it.each([
    ['an empty name', '  ', 'Enter a name.'],
    ['a name over 60 characters', 'c'.repeat(61), 'Use 60 characters or fewer.'],
  ])('refuses %s before sending', async (_case, name, error) => {
    const posts = watchRequests('post', '/v1/admin/categories');
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });
    const form = screen.getByRole('form', { name: 'Add a category' });

    await addName(form, /^New category/, name, 'Add category');

    const field = within(form).getByRole('textbox', { name: /^New category/ });
    expect(await within(form).findByText(error)).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveFocus();
    expect(posts).toHaveLength(0);
  });

  it('says when the name is taken', async () => {
    const taken = byName(demoStore().categories)[0]!.name;
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });
    const form = screen.getByRole('form', { name: 'Add a category' });

    await addName(form, /^New category/, taken.toUpperCase(), 'Add category');

    expect(
      await within(form).findByText(`There’s already a category called “${taken.toUpperCase()}”.`),
    ).toBeInTheDocument();
  });

  it('renames a category in place, then hands focus back', async () => {
    const category = byName(demoStore().categories)[0]!;
    const patches = watchRequests('patch', `/v1/admin/categories/${category.id}`);
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });

    fireEvent.click(screen.getByRole('button', { name: `Rename category ${category.name}` }));
    const form = screen.getByRole('form', { name: `Rename ${category.name}` });
    const field = within(form).getByRole('textbox', { name: /^New name for/ });
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveValue(category.name);
    expect(screen.queryByRole('form', { name: 'Add a category' })).toBeNull();

    fireEvent.change(field, { target: { value: 'Grand Interiors' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save name' }));

    await expectStatus('Categories', `Renamed “${category.name}” to “Grand Interiors”.`);
    expect(patches.map((request) => request.body)).toEqual([{ name: 'Grand Interiors' }]);
    expect(screen.getByRole('form', { name: 'Add a category' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Rename category Grand Interiors' })).toHaveFocus(),
    );
  });

  it('refuses a rename that changes nothing, and Cancel closes it', async () => {
    const category = byName(demoStore().categories)[0]!;
    const patches = watchRequests('patch', `/v1/admin/categories/${category.id}`);
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });

    fireEvent.click(screen.getByRole('button', { name: `Rename category ${category.name}` }));
    const form = screen.getByRole('form', { name: `Rename ${category.name}` });
    fireEvent.click(within(form).getByRole('button', { name: 'Save name' }));

    expect(await within(form).findByText('Change the name before saving.')).toBeInTheDocument();
    expect(patches).toHaveLength(0);

    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('form', { name: `Rename ${category.name}` })).toBeNull();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: `Rename category ${category.name}` }),
      ).toHaveFocus(),
    );
  });

  it('offers no delete for a category titles use', async () => {
    const inUse = byName(demoStore().categories).find((c) => usedBy('categoryIds', c.id) > 0)!;
    renderInventory(PATH);

    const row = rowFor(await screen.findByRole('table', { name: 'All categories' }), inUse.name);
    expect(within(row).getByText('In use, so it can’t be deleted')).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: /^Delete/ })).toBeNull();
  });

  it('deletes an unused category after a confirm step', async () => {
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });
    await addName(
      screen.getByRole('form', { name: 'Add a category' }),
      /^New category/,
      'Travel journals',
      'Add category',
    );
    const trigger = await screen.findByRole('button', { name: 'Delete category Travel journals' });

    fireEvent.click(trigger);
    const question = screen.getByRole('group', {
      name: 'Delete “Travel journals”? This can’t be undone.',
    });
    fireEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(demoStore().categories.some((c) => c.name === 'Travel journals')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Delete category Travel journals' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete category' }));

    await expectStatus('Categories', 'Category “Travel journals” deleted.');
    expect(demoStore().categories.some((c) => c.name === 'Travel journals')).toBe(false);
    await waitFor(() => expect(screen.queryByText('Travel journals')).toBeNull());
  });

  it('explains the API’s refusal when titles took the category meanwhile', async () => {
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All categories' });
    await addName(
      screen.getByRole('form', { name: 'Add a category' }),
      /^New category/,
      'Travel journals',
      'Add category',
    );
    await screen.findByRole('button', { name: 'Delete category Travel journals' });
    server.use(
      http.delete('*/v1/admin/categories/:categoryId', () =>
        HttpResponse.json(
          { code: 'CONFLICT', message: 'Titles still use this category.' },
          { status: 409 },
        ),
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete category Travel journals' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete category' }));

    expect(await within(await region('Categories')).findByRole('alert')).toHaveTextContent(
      'Titles still use “Travel journals”. Take it off them, then delete it.',
    );
  });
});

describe('tags', () => {
  it('lists every tag with how many titles use it', async () => {
    renderInventory(PATH);

    const table = await screen.findByRole('table', { name: 'All tags' });
    const expected = byName(demoStore().tags);
    expect(bodyRows(table)).toHaveLength(expected.length);
    const first = expected[0]!;
    expect(
      within(rowFor(table, first.name)).getByText(String(usedBy('tagIds', first.id))),
    ).toBeInTheDocument();
  });

  it('adds a tag', async () => {
    const posts = watchRequests('post', '/v1/admin/tags');
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All tags' });

    await addName(screen.getByRole('form', { name: 'Add a tag' }), /^New tag/, 'Signed', 'Add tag');

    await expectStatus('Tags', 'Tag “Signed” added.');
    expect(posts.map((request) => request.body)).toEqual([{ name: 'Signed' }]);
  });

  it.each([
    ['an empty name', '', 'Enter a name.'],
    ['a name over 40 characters', 't'.repeat(41), 'Use 40 characters or fewer.'],
  ])('refuses %s before sending', async (_case, name, error) => {
    const posts = watchRequests('post', '/v1/admin/tags');
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All tags' });
    const form = screen.getByRole('form', { name: 'Add a tag' });

    await addName(form, /^New tag/, name, 'Add tag');

    expect(await within(form).findByText(error)).toBeInTheDocument();
    expect(within(form).getByRole('textbox', { name: /^New tag/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(posts).toHaveLength(0);
  });

  it('says when the tag exists', async () => {
    const taken = byName(demoStore().tags)[0]!.name;
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All tags' });
    const form = screen.getByRole('form', { name: 'Add a tag' });

    await addName(form, /^New tag/, taken, 'Add tag');

    expect(
      await within(form).findByText(`There’s already a tag called “${taken}”.`),
    ).toBeInTheDocument();
  });

  it('deletes a tag in use, saying how many titles it comes off', async () => {
    const tag = byName(demoStore().tags).find((t) => usedBy('tagIds', t.id) > 1)!;
    const count = usedBy('tagIds', tag.id);
    renderInventory(PATH);
    await screen.findByRole('table', { name: 'All tags' });

    fireEvent.click(screen.getByRole('button', { name: `Delete tag ${tag.name}` }));
    expect(
      screen.getByRole('group', {
        name: `Delete “${tag.name}”? It comes off ${count} titles. This can’t be undone.`,
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete tag' }));

    await expectStatus('Tags', `Tag “${tag.name}” deleted and taken off ${count} titles.`);
    expect(usedBy('tagIds', tag.id)).toBe(0);
    expect(screen.getByRole('heading', { name: 'Tags' })).toHaveFocus();
  });
});

describe('categories and tags states', () => {
  it('says both lists are loading first', async () => {
    renderInventory(PATH);

    expect(await screen.findByText('Loading categories…')).toBeInTheDocument();
    expect(screen.getByText('Loading tags…')).toBeInTheDocument();
  });

  it('says how to start when there are none', async () => {
    server.use(
      http.get('*/v1/admin/categories', () => HttpResponse.json({ items: [] })),
      http.get('*/v1/admin/tags', () => HttpResponse.json({ items: [] })),
    );
    renderInventory(PATH);

    expect(
      await screen.findByText('No categories yet. Add the first one above.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('No tags yet. Add the first one above.')).toBeInTheDocument();
  });

  it('says so when a list can’t load, and offers to try again', async () => {
    server.use(
      http.get('*/v1/admin/tags', () =>
        HttpResponse.json({ code: 'CONFLICT', message: 'Busy.' }, { status: 409 }),
      ),
    );
    renderInventory(PATH);

    const alert = await within(await region('Tags')).findByRole('alert');
    expect(alert).toHaveTextContent('Couldn’t load tags.');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('says when the API refuses the role to read', async () => {
    server.use(
      http.get('*/v1/admin/categories', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'No.' }, { status: 403 }),
      ),
    );
    renderInventory(PATH, staff);

    expect(await within(await region('Categories')).findByRole('alert')).toHaveTextContent(
      'You don’t have permission to see categories.',
    );
  });

  it('says when the API refuses the role to write', async () => {
    server.use(
      http.post('*/v1/admin/tags', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'No.' }, { status: 403 }),
      ),
    );
    renderInventory(PATH, staff);
    await screen.findByRole('table', { name: 'All tags' });
    const form = screen.getByRole('form', { name: 'Add a tag' });

    await addName(form, /^New tag/, 'Signed', 'Add tag');

    expect(await within(form).findByRole('alert')).toHaveTextContent('Your role can’t do this.');
  });
});
