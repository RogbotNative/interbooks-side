import { useGetHealth } from '@bookz/api-client';

/** Placeholder home until the admin shell (BKZ-14). Shows whether the API is reachable. */
export function App() {
  const health = useGetHealth({ query: { retry: false } });

  let apiStatus = 'Checking the API…';
  if (health.isSuccess) apiStatus = `API: ${health.data.status} (${health.data.version})`;
  if (health.isError) apiStatus = 'API unreachable';

  return (
    <main className="min-h-screen bg-white p-8 text-black">
      <h1 className="text-2xl font-semibold">Bookz Admin</h1>
      <p role="status" className="mt-4 text-base">
        {apiStatus}
      </p>
    </main>
  );
}
