import { useCreateTag, useDeleteTag, useListTags } from '@bookz/api-client';
import type { Tag } from '@bookz/schemas';
import { useRef, useState } from 'react';
import { PreviewTable } from '../../components/preview';
import { apiErrorMessage } from './apiErrors';
import { useRefreshCatalogue } from './invalidate';
import { NameForm } from './NameForm';
import { validateTagName } from './nameValues';
import { panelClass, sectionHeadingClass } from './ui/classes';
import { ConfirmInline } from './ui/ConfirmInline';
import { Notice } from './ui/Notice';
import { QueryState } from './ui/QueryState';

type Outcome = { tone: 'success' | 'error'; text: string } | null;

const titles = (count: number) => `${count} ${count === 1 ? 'title' : 'titles'}`;

function deleteQuestion(tag: Tag): string {
  return tag.titleCount === 0
    ? `Delete “${tag.name}”? This can’t be undone.`
    : `Delete “${tag.name}”? It comes off ${titles(tag.titleCount)}. This can’t be undone.`;
}

/**
 * Add and delete tags. Deleting a tag in use takes it off its titles, so the question says how many.
 * TODO(CONTRACT): the API has no way to rename a tag (categories have PATCH); add Rename here
 * once it does.
 */
export function TagsPanel() {
  const tags = useListTags();
  const create = useCreateTag();
  const remove = useDeleteTag();
  const refresh = useRefreshCatalogue();
  const [outcome, setOutcome] = useState<Outcome>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  async function deleteTag(tag: Tag) {
    try {
      await remove.mutateAsync({ tagId: tag.id });
      setOutcome({
        tone: 'success',
        text:
          tag.titleCount === 0
            ? `Tag “${tag.name}” deleted.`
            : `Tag “${tag.name}” deleted and taken off ${titles(tag.titleCount)}.`,
      });
      headingRef.current?.focus();
      await refresh();
    } catch (error) {
      setOutcome({ tone: 'error', text: apiErrorMessage(error) });
    }
  }

  return (
    <section aria-labelledby="tags-heading" className={`${panelClass} flex flex-col gap-5`}>
      <div>
        <h2
          id="tags-heading"
          ref={headingRef}
          tabIndex={-1}
          className={`${sectionHeadingClass} focus:outline-none`}
        >
          Tags
        </h2>
        <p className="mt-1 text-body text-muted">
          Short labels, such as Bestseller, that help staff and subscribers find titles.
        </p>
      </div>

      {outcome ? <Notice tone={outcome.tone}>{outcome.text}</Notice> : null}

      <NameForm
        id="tag-new"
        formLabel="Add a tag"
        label="New tag"
        hint="Up to 40 characters"
        submitLabel="Add tag"
        validate={validateTagName}
        conflictMessage={(name) => `There’s already a tag called “${name}”.`}
        busy={create.isPending}
        save={async (data) => {
          const added = await create.mutateAsync({ data });
          setOutcome({ tone: 'success', text: `Tag “${added.name}” added.` });
          await refresh();
        }}
      />

      <QueryState
        query={tags}
        label="tags"
        isEmpty={(list) => list.items.length === 0}
        empty="No tags yet. Add the first one above."
      >
        {(list) => (
          <PreviewTable
            caption="All tags"
            rows={list.items}
            rowKey={(tag) => tag.id}
            columns={[
              { header: 'Name', cell: (tag) => tag.name },
              { header: 'Titles', numeric: true, cell: (tag) => tag.titleCount },
              {
                header: 'Actions',
                cell: (tag) => (
                  <ConfirmInline
                    triggerLabel="Delete"
                    triggerAccessibilityLabel={`Delete tag ${tag.name}`}
                    question={deleteQuestion(tag)}
                    confirmLabel="Delete tag"
                    onConfirm={() => deleteTag(tag)}
                  />
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </section>
  );
}
