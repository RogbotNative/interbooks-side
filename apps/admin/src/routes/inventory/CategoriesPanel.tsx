import {
  useCreateCategory,
  useDeleteCategory,
  useListCategories,
  useUpdateCategory,
} from '@bookz/api-client';
import type { Category } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useEffect, useRef, useState } from 'react';
import { PreviewTable } from '../../components/preview';
import { apiErrorMessage, isConflict } from './apiErrors';
import { useRefreshCatalogue } from './invalidate';
import { NameForm } from './NameForm';
import { validateCategoryName, validateCategoryRename } from './nameValues';
import { panelClass, sectionHeadingClass } from './ui/classes';
import { ConfirmInline } from './ui/ConfirmInline';
import { Notice } from './ui/Notice';
import { QueryState } from './ui/QueryState';

type Outcome = { tone: 'success' | 'error'; text: string } | null;

const alreadyNamed = (name: string) => `There’s already a category called “${name}”.`;

/** Add, rename and delete categories. A category goes only once no title uses it. */
export function CategoriesPanel() {
  const categories = useListCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const refresh = useRefreshCatalogue();
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [renaming, setRenaming] = useState<Category | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  // After a rename closes, focus goes back to that row's Rename button.
  const returnFocusTo = useRef<string | null>(null);

  useEffect(() => {
    if (renaming || !returnFocusTo.current) return;
    sectionRef.current
      ?.querySelector<HTMLButtonElement>(`[data-rename="${returnFocusTo.current}"] button`)
      ?.focus();
    returnFocusTo.current = null;
  }, [renaming]);

  function closeRename(category: Category) {
    returnFocusTo.current = category.id;
    setRenaming(null);
  }

  async function deleteCategory(category: Category) {
    try {
      await remove.mutateAsync({ categoryId: category.id });
      setOutcome({ tone: 'success', text: `Category “${category.name}” deleted.` });
      headingRef.current?.focus();
      await refresh();
    } catch (error) {
      setOutcome({
        tone: 'error',
        text: isConflict(error)
          ? `Titles still use “${category.name}”. Take it off them, then delete it.`
          : apiErrorMessage(error),
      });
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="categories-heading"
      className={`${panelClass} flex flex-col gap-5`}
    >
      <div>
        <h2
          id="categories-heading"
          ref={headingRef}
          tabIndex={-1}
          className={`${sectionHeadingClass} focus:outline-none`}
        >
          Categories
        </h2>
        <p className="mt-1 text-body text-muted">
          Subscribers browse titles by category. A category can be deleted once no title uses it.
        </p>
      </div>

      {outcome ? <Notice tone={outcome.tone}>{outcome.text}</Notice> : null}

      {renaming ? (
        <NameForm
          key={renaming.id}
          id="category-rename"
          formLabel={`Rename ${renaming.name}`}
          label={`New name for “${renaming.name}”`}
          hint="Up to 60 characters"
          submitLabel="Save name"
          initial={renaming.name}
          validate={(name) => validateCategoryRename(name, renaming.name)}
          conflictMessage={alreadyNamed}
          busy={update.isPending}
          save={async (data) => {
            await update.mutateAsync({ categoryId: renaming.id, data });
            setOutcome({
              tone: 'success',
              text: `Renamed “${renaming.name}” to “${data.name}”.`,
            });
            closeRename(renaming);
            await refresh();
          }}
          onCancel={() => closeRename(renaming)}
        />
      ) : (
        <NameForm
          id="category-new"
          formLabel="Add a category"
          label="New category"
          hint="Up to 60 characters"
          submitLabel="Add category"
          validate={validateCategoryName}
          conflictMessage={alreadyNamed}
          busy={create.isPending}
          save={async (data) => {
            const added = await create.mutateAsync({ data });
            setOutcome({ tone: 'success', text: `Category “${added.name}” added.` });
            await refresh();
          }}
        />
      )}

      <QueryState
        query={categories}
        label="categories"
        isEmpty={(list) => list.items.length === 0}
        empty="No categories yet. Add the first one above."
      >
        {(list) => (
          <PreviewTable
            caption="All categories"
            rows={list.items}
            rowKey={(category) => category.id}
            columns={[
              { header: 'Name', cell: (category) => category.name },
              {
                header: 'Slug',
                cell: (category) => <span className="text-muted">{category.slug}</span>,
              },
              { header: 'Titles', numeric: true, cell: (category) => category.titleCount },
              {
                header: 'Actions',
                cell: (category) => (
                  <div className="flex flex-wrap items-center gap-2">
                    <span data-rename={category.id}>
                      <Button
                        label="Rename"
                        accessibilityLabel={`Rename category ${category.name}`}
                        variant="secondary"
                        onPress={() => {
                          setOutcome(null);
                          setRenaming(category);
                        }}
                      />
                    </span>
                    {category.titleCount === 0 ? (
                      <ConfirmInline
                        triggerLabel="Delete"
                        triggerAccessibilityLabel={`Delete category ${category.name}`}
                        question={`Delete “${category.name}”? This can’t be undone.`}
                        confirmLabel="Delete category"
                        onConfirm={() => deleteCategory(category)}
                      />
                    ) : (
                      <span className="text-caption text-muted">
                        In use, so it can’t be deleted
                      </span>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </section>
  );
}
