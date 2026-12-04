import {
  getGetDashboardQueryKey,
  getGetSubscriberQueryKey,
  getListSubscribersQueryKey,
  type Subscriber,
} from '@bookz/api-client';
import { useQueryClient } from '@tanstack/react-query';

/**
 * After an action, show the subscriber the API sent back, and refetch what counts subscribers:
 * every list page (the approvals queue) and the dashboard's pending-approvals tile.
 */
export function useSubscriberUpdated() {
  const queryClient = useQueryClient();
  return (updated: Subscriber) => {
    queryClient.setQueryData(getGetSubscriberQueryKey(updated.id), updated);
    void queryClient.invalidateQueries({ queryKey: getListSubscribersQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
  };
}
