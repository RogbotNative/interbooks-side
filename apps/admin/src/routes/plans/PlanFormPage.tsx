import {
  getGetPlanQueryKey,
  getListPlansQueryKey,
  useActivatePlan,
  useCreatePlan,
  useDeactivatePlan,
  useGetPlan,
  useUpdatePlan,
  type Plan,
} from '@bookz/api-client';
import { Button } from '@bookz/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  apiErrorMessage,
  Notice,
  Panel,
  QueryStates,
  StatusBadge,
  textLinkClass,
  validationIssues,
} from '../subscribers/kit';
import { PlanForm, type SaveFailure } from './PlanForm';
import { emptyPlanForm, fieldErrorsFrom, planToForm, toPlanUpdate } from './planValues';

function failureOf(error: unknown): SaveFailure {
  return { message: apiErrorMessage(error), fields: fieldErrorsFrom(validationIssues(error)) };
}

function BackToPlans() {
  return (
    <Link to="/plans" className={`${textLinkClass} self-start`}>
      Back to plans
    </Link>
  );
}

/** /plans/new (Super Admin only). */
export function NewPlanPage() {
  const create = useCreatePlan();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-6">
      <BackToPlans />
      <h2 className="font-serif text-title text-ink">New plan</h2>
      <PlanForm
        initial={emptyPlanForm}
        submitLabel="Create plan"
        onSave={async (data) => {
          try {
            const plan = await create.mutateAsync({ data });
            await queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
            void navigate('/plans', { state: { notice: `Plan created: ${plan.name}.` } });
            return null;
          } catch (error) {
            return failureOf(error);
          }
        }}
      />
    </div>
  );
}

/** /plans/:planId (Super Admin only): edit a plan, and take it off sale or put it back. */
export function EditPlanPage() {
  const { planId = '' } = useParams();
  const query = useGetPlan(planId);

  return (
    <div className="flex flex-col gap-6">
      <BackToPlans />
      <QueryStates
        query={query}
        label="this plan"
        notFound="There’s no plan at this address. Go back to the plans and pick one."
      >
        {(plan) => <EditPlan plan={plan} />}
      </QueryStates>
    </div>
  );
}

function EditPlan({ plan }: { plan: Plan }) {
  const update = useUpdatePlan();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-title text-ink">{plan.name}</h2>
          {plan.active ? (
            <StatusBadge tone="success">On sale</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">Not on sale</StatusBadge>
          )}
        </div>
        <p className="text-body text-muted">
          {plan.activeSubscriberCount === 1
            ? '1 subscriber is on this plan.'
            : `${plan.activeSubscriberCount} subscribers are on this plan.`}
        </p>
      </div>
      <PlanForm
        key={plan.id}
        initial={planToForm(plan)}
        submitLabel="Save plan"
        onSave={async (data) => {
          const changes = toPlanUpdate(plan, data);
          if (changes === null) return { message: 'Nothing changed.', fields: {} };
          try {
            const saved = await update.mutateAsync({ planId: plan.id, data: changes });
            queryClient.setQueryData(getGetPlanQueryKey(plan.id), saved);
            await queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
            void navigate('/plans', { state: { notice: `Plan saved: ${saved.name}.` } });
            return null;
          } catch (error) {
            return failureOf(error);
          }
        }}
      />
      <SaleStatus plan={plan} />
    </>
  );
}

/** Taking a plan off sale stops new subscribers choosing it; existing subscriptions continue. */
function SaleStatus({ plan }: { plan: Plan }) {
  const deactivate = useDeactivatePlan();
  const activate = useActivatePlan();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const mutation = plan.active ? deactivate : activate;

  function toggle() {
    setNotice(null);
    mutation.mutate(
      { planId: plan.id },
      {
        onSuccess: (saved) => {
          queryClient.setQueryData(getGetPlanQueryKey(plan.id), saved);
          void queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
          setNotice({
            tone: 'success',
            text: saved.active
              ? 'The plan is on sale again.'
              : 'The plan is no longer on sale. Existing subscriptions continue.',
          });
        },
        onError: (error) => setNotice({ tone: 'error', text: apiErrorMessage(error) }),
      },
    );
  }

  return (
    <Panel title="On sale">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      <p className="text-body text-muted">
        {plan.active
          ? 'New subscribers can choose this plan. Stopping sales doesn’t change existing subscriptions.'
          : 'New subscribers can’t choose this plan. Existing subscriptions continue.'}
      </p>
      <div>
        <Button
          label={plan.active ? 'Stop selling' : 'Start selling'}
          variant="secondary"
          loading={mutation.isPending}
          onPress={toggle}
        />
      </div>
    </Panel>
  );
}
