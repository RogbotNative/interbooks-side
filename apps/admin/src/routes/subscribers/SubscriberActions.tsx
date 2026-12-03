import {
  useApproveSubscriber,
  useRejectSubscriber,
  useReinstateSubscriber,
  useSuspendSubscriber,
  type Subscriber,
} from '@bookz/api-client';
import { Button } from '@bookz/ui';
import { useRef, useState, type FormEvent } from 'react';
import { humanize } from '../../components/preview';
import {
  actionCopy,
  availableActions,
  NOTE_MAX,
  noteProblem,
  REASON_MAX,
  REASON_MIN,
  reasonProblem,
  type SubscriberAction,
} from './actions';
import { apiErrorMessage, Notice, Panel, TextArea, validationIssues } from './kit';
import { useSubscriberUpdated } from './useSubscriberUpdated';

/**
 * Approve, reject, suspend and reinstate. Super Admin only: the page renders this only for
 * them (useCan), and the API must refuse everyone else too (AGENTS.md hard rule 2).
 */
export function SubscriberActions({ subscriber }: { subscriber: Subscriber }) {
  const actions = availableActions(subscriber.status);
  const [open, setOpen] = useState<SubscriberAction | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const openAction = open !== null && actions.includes(open) ? open : null;

  return (
    <Panel title="Account actions">
      {done ? <Notice tone="success">{done}</Notice> : null}
      {actions.length === 0 ? (
        <p className="text-body text-muted">
          There are no account actions for a subscriber who is{' '}
          {humanize(subscriber.status).toLowerCase()}.
        </p>
      ) : openAction === null ? (
        <div className="flex flex-wrap gap-3">
          {actions.map((action) => (
            <Button
              key={action}
              label={actionCopy[action].button}
              variant={action === 'approve' || action === 'reinstate' ? 'primary' : 'secondary'}
              onPress={() => {
                setDone(null);
                setOpen(action);
              }}
            />
          ))}
        </div>
      ) : (
        <ActionForm
          key={openAction}
          action={openAction}
          subscriber={subscriber}
          onCancel={() => setOpen(null)}
          onDone={(message) => {
            setOpen(null);
            setDone(message);
          }}
        />
      )}
    </Panel>
  );
}

function ActionForm({
  action,
  subscriber,
  onCancel,
  onDone,
}: {
  action: SubscriberAction;
  subscriber: Subscriber;
  onCancel: () => void;
  onDone: (message: string) => void;
}) {
  const copy = actionCopy[action];
  const [text, setText] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const updated = useSubscriberUpdated();

  const approve = useApproveSubscriber();
  const reject = useRejectSubscriber();
  const suspend = useSuspendSubscriber();
  const reinstate = useReinstateSubscriber();
  const pending = { approve, reject, suspend, reinstate }[action].isPending;

  const callbacks = {
    onSuccess: (subscriberNow: Subscriber) => {
      updated(subscriberNow);
      onDone(copy.done);
    },
    onError: (failure: unknown) => {
      const issue = validationIssues(failure).find((i) => i.path === copy.field);
      if (issue) setFieldError(issue.message);
      setError(apiErrorMessage(failure));
    },
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const problem = copy.field === 'reason' ? reasonProblem(text) : noteProblem(text);
    if (problem) {
      setFieldError(problem);
      fieldRef.current?.focus();
      return;
    }
    setFieldError(null);

    const subscriberId = subscriber.id;
    const trimmed = text.trim();
    const note = trimmed === '' ? {} : { note: trimmed };
    switch (action) {
      case 'approve':
        approve.mutate({ subscriberId, data: note }, callbacks);
        break;
      case 'reinstate':
        reinstate.mutate({ subscriberId, data: note }, callbacks);
        break;
      case 'reject':
        reject.mutate({ subscriberId, data: { reason: trimmed } }, callbacks);
        break;
      case 'suspend':
        suspend.mutate({ subscriberId, data: { reason: trimmed } }, callbacks);
        break;
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <TextArea
        label={copy.label}
        hint={
          copy.field === 'reason'
            ? `Between ${REASON_MIN} and ${REASON_MAX} characters. It’s kept in the audit log and may be shown to the subscriber.`
            : `Up to ${NOTE_MAX} characters, kept in the audit log.`
        }
        value={text}
        onChange={setText}
        error={fieldError}
        inputRef={fieldRef}
      />
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          label={copy.confirm}
          variant={action === 'approve' || action === 'reinstate' ? 'primary' : 'secondary'}
          loading={pending}
        />
        <Button label="Cancel" variant="secondary" disabled={pending} onPress={onCancel} />
      </div>
    </form>
  );
}
