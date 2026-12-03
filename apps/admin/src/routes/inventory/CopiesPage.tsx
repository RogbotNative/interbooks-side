import type { ListCopiesParams } from '@bookz/api-client';
import { ListCopiesQuerySchema } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { CopiesTable } from './CopiesTable';
import { InventoryNav } from './InventoryNav';
import { conditionLabels, copyConditions, copyStatuses, copyStatusLabels } from './labels';
import { copySearchProblem } from './search';
import { SelectField } from './ui/fields';
import { SearchForm } from './ui/SearchForm';
import { useListFilters, validParam } from './useListFilters';

const FILTERS = ['q', 'status', 'condition'] as const;
const query = ListCopiesQuerySchema.shape;

/** /inventory/copies: every physical copy, by code, title, status and condition. */
export function CopiesPage() {
  const filters = useListFilters(FILTERS);
  const params: Omit<ListCopiesParams, 'cursor' | 'limit'> = {
    q: validParam(query.q, filters.values.q),
    status: validParam(query.status, filters.values.status),
    condition: validParam(query.condition, filters.values.condition),
  };

  return (
    <div>
      <InventoryNav />

      <SearchForm
        id="copy-search"
        label="Search copies"
        hint="Copy code (BKZ-000123) or title name"
        value={filters.values.q}
        onSearch={(q) => filters.set({ q })}
        check={copySearchProblem}
      />

      <div className="mt-4 grid grid-cols-2 items-end gap-4 lg:grid-cols-4">
        <SelectField
          id="copy-status"
          label="Status"
          value={filters.values.status}
          onChange={(status) => filters.set({ status })}
          options={[
            { value: '', label: 'All statuses' },
            ...copyStatuses.map((s) => ({ value: s, label: copyStatusLabels[s] })),
          ]}
        />
        <SelectField
          id="copy-condition"
          label="Condition"
          value={filters.values.condition}
          onChange={(condition) => filters.set({ condition })}
          options={[
            { value: '', label: 'Any condition' },
            ...copyConditions.map((c) => ({ value: c, label: conditionLabels[c] })),
          ]}
        />
        {filters.active ? (
          <div>
            <Button label="Clear filters" variant="secondary" onPress={filters.clear} />
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        <CopiesTable
          params={params}
          caption="Copies"
          showTitle
          filtered={filters.active}
          onClearFilters={filters.clear}
          empty="No copies yet. Add them from a title’s page."
        />
      </div>
    </div>
  );
}
