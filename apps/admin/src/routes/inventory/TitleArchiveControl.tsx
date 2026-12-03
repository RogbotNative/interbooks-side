import { useArchiveTitle, useRestoreTitle } from '@bookz/api-client';
import type { Title } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from './apiErrors';
import { useRefreshCatalogue } from './invalidate';
import { ConfirmInline } from './ui/ConfirmInline';
import { Notice } from './ui/Notice';

/**
 * Archive (hide from subscribers, after a confirm) or restore a title. The API refuses to archive
 * while copies are reserved, out or in inspection, and the reason is shown.
 */
export function TitleArchiveControl({ title }: { title: Title }) {
  const archive = useArchiveTitle();
  const restore = useRestoreTitle();
  const refresh = useRefreshCatalogue();
  const [outcome, setOutcome] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // The button pressed goes away when the status flips, so focus moves to the one that replaces it.
  const focusNewControl = useRef(false);

  useEffect(() => {
    if (!focusNewControl.current) return;
    focusNewControl.current = false;
    wrapperRef.current?.querySelector('button')?.focus();
  }, [title.status]);

  async function run(action: () => Promise<unknown>, done: string) {
    setOutcome(null);
    try {
      await action();
      focusNewControl.current = true;
      await refresh();
      setOutcome({ tone: 'success', text: done });
    } catch (error) {
      setOutcome({ tone: 'error', text: apiErrorMessage(error) });
    }
  }

  return (
    <div ref={wrapperRef} className="flex max-w-md flex-col items-end gap-3">
      {title.status === 'ACTIVE' ? (
        <ConfirmInline
          triggerLabel="Archive title"
          question={`Archive “${title.name}”? Subscribers won’t see it until it is restored.`}
          confirmLabel="Archive"
          onConfirm={() =>
            run(
              () => archive.mutateAsync({ titleId: title.id }),
              'Title archived. Subscribers no longer see it.',
            )
          }
        />
      ) : (
        <Button
          label="Restore title"
          variant="secondary"
          loading={restore.isPending}
          onPress={() =>
            void run(
              () => restore.mutateAsync({ titleId: title.id }),
              'Title restored. Subscribers can see it again.',
            )
          }
        />
      )}
      {outcome ? <Notice tone={outcome.tone}>{outcome.text}</Notice> : null}
    </div>
  );
}
