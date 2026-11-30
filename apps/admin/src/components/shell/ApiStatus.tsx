import { useGetHealth } from '@bookz/api-client';

/**
 * Whether the API is reachable, shown at the foot of the sidebar. Also the smallest example of a
 * screen using a generated hook: loading, success and error states.
 */
export function ApiStatus() {
  const health = useGetHealth({ query: { retry: false } });

  let apiStatus = 'Checking the API…';
  if (health.isSuccess) apiStatus = `API: ${health.data.status} (${health.data.version})`;
  if (health.isError) apiStatus = 'API unreachable';

  return (
    <p role="status" className="text-caption text-sage">
      {apiStatus}
    </p>
  );
}
