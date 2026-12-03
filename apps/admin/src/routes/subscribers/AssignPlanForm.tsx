import { useAssignPlan, useListPlans, type Subscriber } from '@bookz/api-client';
import { AssignPlanSchema } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { formatRupees } from '../../components/preview';
import { useCan } from '../../lib/permissions';
import { apiErrorMessage, Notice, QueryStates, SelectField, textLinkClass } from './kit';
import { useSubscriberUpdated } from './useSubscriberUpdated';

/**
 * Super Admin only: the plan the subscriber checks out with next. It never changes a running
 * subscription; only the payment webhook does (AGENTS.md hard rule 4).
 * TODO(BKZ-22): switching an ACTIVE subscription to another plan goes through the gateway.
 */
export function AssignPlanForm({ subscriber }: { subscriber: Subscriber }) {
  // The page only renders this for a Super Admin; `enabled` makes sure Staff never asks for plans.
  const canManagePlans = useCan(['SUPER_ADMIN']);
  const plans = useListPlans({ query: { enabled: canManagePlans } });

  if (!canManagePlans) return null;
  return (
    <section
      aria-labelledby="assign-plan-title"
      className="flex flex-col gap-3 border-t border-sand pt-4"
    >
      <h4 id="assign-plan-title" className="font-serif text-subheading text-ink">
        Assign a plan
      </h4>
      <QueryStates
        query={plans}
        label="plans"
        isEmpty={(list) => list.items.every((plan) => !plan.active)}
        empty={
          <p>
            No plan is on sale.{' '}
            <Link to="/plans/new" className={textLinkClass}>
              Create a plan
            </Link>
          </p>
        }
      >
        {(list) => (
          <PlanChoice subscriber={subscriber} plans={list.items.filter((plan) => plan.active)} />
        )}
      </QueryStates>
    </section>
  );
}

function PlanChoice({
  subscriber,
  plans,
}: {
  subscriber: Subscriber;
  plans: { id: string; name: string; booksPerBatch: number; monthlyFeePaise: number }[];
}) {
  const assignedId = subscriber.assignedPlan?.id ?? '';
  const [choice, setChoice] = useState(
    plans.some((plan) => plan.id === assignedId) ? assignedId : '',
  );
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const assign = useAssignPlan();
  const updated = useSubscriberUpdated();

  function submit(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    const parsed = AssignPlanSchema.safeParse({ planId: choice });
    if (!parsed.success) {
      setFieldError('Choose a plan.');
      selectRef.current?.focus();
      return;
    }
    if (parsed.data.planId === assignedId) {
      setFieldError('This plan is already assigned.');
      selectRef.current?.focus();
      return;
    }
    setFieldError(null);
    const name = plans.find((plan) => plan.id === parsed.data.planId)?.name ?? 'the plan';
    assign.mutate(
      { subscriberId: subscriber.id, data: parsed.data },
      {
        onSuccess: (subscriberNow) => {
          updated(subscriberNow);
          setNotice({ tone: 'success', text: `Plan assigned: ${name}.` });
        },
        onError: (failure) => setNotice({ tone: 'error', text: apiErrorMessage(failure) }),
      },
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      <SelectField
        label="Plan for the next checkout"
        hint="The subscriber pays for it when they next check out. It doesn’t change a running subscription."
        value={choice}
        onChange={setChoice}
        error={fieldError}
        inputRef={selectRef}
        options={[
          { value: '', label: 'Choose a plan' },
          ...plans.map((plan) => ({
            value: plan.id,
            label: `${plan.name} · ${plan.booksPerBatch} books a batch · ${formatRupees(plan.monthlyFeePaise)} a month`,
          })),
        ]}
      />
      <div>
        <Button type="submit" label="Assign plan" variant="secondary" loading={assign.isPending} />
      </div>
    </form>
  );
}
