import {
  useListCategories,
  useListTags,
  useListTitles,
  type ListTitlesParams,
} from '@bookz/api-client';
import { ListTitlesQuerySchema, type TitleSummary } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { keepPreviousData } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { formatDate, PreviewTable } from '../../components/preview';
import { InventoryNav } from './InventoryNav';
import {
  availabilityLabels,
  titleAvailabilities,
  titleStatuses,
  titleStatusLabels,
} from './labels';
import type { InventoryNavState } from './navState';
import { primaryLinkClass, textLinkClass } from './ui/classes';
import { Pager } from './ui/Pager';
import { QueryState } from './ui/QueryState';
import { SearchForm } from './ui/SearchForm';
import { SelectField } from './ui/fields';
import { TitleStatusBadge } from './ui/StatusBadge';
import { useCursorPages } from './useCursorPages';
import { titleSearchProblem } from './search';
import { useListFilters, validParam } from './useListFilters';

const FILTERS = ['q', 'categoryId', 'tagId', 'status', 'availability'] as const;
const query = ListTitlesQuerySchema.shape;

/** /inventory: every title, with search, filters and paging (BKZ-15). */
export function TitlesPage() {
  const filters = useListFilters(FILTERS);
  const params: ListTitlesParams = {
    q: validParam(query.q, filters.values.q),
    categoryId: validParam(query.categoryId, filters.values.categoryId),
    tagId: validParam(query.tagId, filters.values.tagId),
    status: validParam(query.status, filters.values.status),
    availability: validParam(query.availability, filters.values.availability),
  };
  const pages = useCursorPages(JSON.stringify(params));
  const titles = useListTitles(
    { ...params, cursor: pages.cursor },
    { query: { placeholderData: keepPreviousData } },
  );
  const categories = useListCategories();
  const tags = useListTags();
  // Links carry the list's search and filters, so "Back to titles" returns to this view.
  const linkState: InventoryNavState = { listSearch: useLocation().search, added: false };

  return (
    <div>
      <InventoryNav />

      <div className="flex flex-wrap items-end gap-4">
        <SearchForm
          id="title-search"
          label="Search titles"
          hint="Name, author, publisher or ISBN"
          value={filters.values.q}
          onSearch={(q) => filters.set({ q })}
          check={titleSearchProblem}
        />
        <Link to="/inventory/titles/new" state={linkState} className={primaryLinkClass}>
          Add a title
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 items-end gap-4 lg:grid-cols-4">
        <SelectField
          id="title-category"
          label="Category"
          value={filters.values.categoryId}
          onChange={(categoryId) => filters.set({ categoryId })}
          options={[
            { value: '', label: 'All categories' },
            ...(categories.data?.items ?? []).map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <SelectField
          id="title-tag"
          label="Tag"
          value={filters.values.tagId}
          onChange={(tagId) => filters.set({ tagId })}
          options={[
            { value: '', label: 'All tags' },
            ...(tags.data?.items ?? []).map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
        <SelectField
          id="title-status"
          label="Status"
          value={filters.values.status}
          onChange={(status) => filters.set({ status })}
          options={[
            { value: '', label: 'All statuses' },
            ...titleStatuses.map((s) => ({ value: s, label: titleStatusLabels[s] })),
          ]}
        />
        <SelectField
          id="title-availability"
          label="Availability"
          value={filters.values.availability}
          onChange={(availability) => filters.set({ availability })}
          options={[
            { value: '', label: 'Any availability' },
            ...titleAvailabilities.map((a) => ({ value: a, label: availabilityLabels[a] })),
          ]}
        />
      </div>
      {filters.active ? (
        <div className="mt-3">
          <Button label="Clear filters" variant="secondary" onPress={filters.clear} />
        </div>
      ) : null}

      <div className="mt-6">
        <QueryState
          query={titles}
          label="titles"
          isEmpty={(page) => page.items.length === 0}
          filtered={filters.active}
          onClearFilters={filters.clear}
          empty="No titles yet. Add the first one."
        >
          {(page) => (
            <>
              <TitlesTable titles={page.items} linkState={linkState} />
              <Pager
                label="Titles"
                page={pages.page}
                hasPrevious={pages.hasPrevious}
                hasNext={page.nextCursor !== null}
                onPrevious={pages.previous}
                onNext={() => page.nextCursor && pages.next(page.nextCursor)}
                busy={titles.isPlaceholderData}
              />
            </>
          )}
        </QueryState>
      </div>
    </div>
  );
}

function TitlesTable({
  titles,
  linkState,
}: {
  titles: readonly TitleSummary[];
  linkState: InventoryNavState;
}) {
  return (
    <PreviewTable
      caption="Titles"
      rows={titles}
      rowKey={(title) => title.id}
      columns={[
        {
          header: 'Cover',
          cell: (title) =>
            title.coverUrl ? (
              // The name is in the next column, so the picture itself needs no words.
              <img
                src={title.coverUrl}
                alt=""
                className="h-14 w-10 rounded-cover object-cover shadow-cover"
              />
            ) : (
              <span aria-hidden="true" className="block h-14 w-10 rounded-cover bg-sand-soft" />
            ),
        },
        {
          header: 'Title',
          cell: (title) => (
            <Link to={`/inventory/titles/${title.id}`} state={linkState} className={textLinkClass}>
              {title.name}
            </Link>
          ),
        },
        { header: 'Authors', cell: (title) => title.authors.join(', ') },
        { header: 'Publisher', cell: (title) => title.publisher },
        {
          header: 'Categories',
          cell: (title) => title.categories.map((c) => c.name).join(', ') || '—',
        },
        {
          header: 'Available',
          numeric: true,
          cell: (title) => `${title.copyCounts.available} of ${title.copyCounts.total}`,
        },
        { header: 'Status', cell: (title) => <TitleStatusBadge status={title.status} /> },
        { header: 'Updated', cell: (title) => formatDate(title.updatedAt) },
      ]}
    />
  );
}
