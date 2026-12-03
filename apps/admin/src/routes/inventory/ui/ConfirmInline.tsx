/**
 * A two-step action without a modal: the button opens a question in place, with Confirm and
 * Cancel. Focus moves to the question, and back to the button on Cancel.
 * TODO(BKZ-06): replace with the UI kit's confirm dialog once it exists.
 */
import { Button } from '@bookz/ui';
import { useEffect, useRef, useState } from 'react';

export interface ConfirmInlineProps {
  /** The first button's text, such as "Delete". */
  triggerLabel: string;
  /** Its accessible name when the text alone is vague: "Delete category Travel". */
  triggerAccessibilityLabel?: string;
  /** The question shown in place: "Delete “Travel”? This can’t be undone." */
  question: string;
  /** The confirm button's text, such as "Delete category". */
  confirmLabel: string;
  /** Runs on confirm; the question closes when it settles. */
  onConfirm: () => Promise<unknown>;
}

export function ConfirmInline({
  triggerLabel,
  triggerAccessibilityLabel,
  question,
  confirmLabel,
  onConfirm,
}: ConfirmInlineProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) questionRef.current?.focus();
    else if (wasOpen.current) triggerRef.current?.querySelector('button')?.focus();
    wasOpen.current = open;
  }, [open]);

  if (!open) {
    return (
      <span ref={triggerRef}>
        <Button
          label={triggerLabel}
          accessibilityLabel={triggerAccessibilityLabel}
          variant="secondary"
          onPress={() => setOpen(true)}
        />
      </span>
    );
  }

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <div
      role="group"
      aria-label={question}
      className="flex flex-wrap items-center gap-3 rounded-md bg-amber-soft px-3 py-2"
    >
      <p ref={questionRef} tabIndex={-1} className="text-body text-ink focus:outline-none">
        {question}
      </p>
      <Button label={confirmLabel} loading={busy} onPress={() => void confirm()} />
      <Button label="Cancel" variant="secondary" disabled={busy} onPress={() => setOpen(false)} />
    </div>
  );
}
