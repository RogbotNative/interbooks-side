import { CategoriesPanel } from './CategoriesPanel';
import { InventoryNav } from './InventoryNav';
import { TagsPanel } from './TagsPanel';

/** /inventory/categories: the categories and tags titles are grouped by (BKZ-15). */
export function CategoriesPage() {
  return (
    <div>
      <InventoryNav />
      <div className="flex flex-col gap-6">
        <CategoriesPanel />
        <TagsPanel />
      </div>
    </div>
  );
}
