import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../test/server';
import { ApiStatus } from '../ApiStatus';

function renderApiStatus() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ApiStatus />
    </QueryClientProvider>,
  );
}

describe('ApiStatus', () => {
  it('shows the API as ok when the health check succeeds', async () => {
    renderApiStatus();

    expect(await screen.findByText(/^API: ok/)).toBeInTheDocument();
  });

  it('shows "API unreachable" when the API answers with a server error', async () => {
    server.use(
      http.get('*/v1/health', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'boom' }, { status: 500 }),
      ),
    );
    renderApiStatus();

    expect(await screen.findByText('API unreachable')).toBeInTheDocument();
  });

  it('shows "API unreachable" when the network request fails', async () => {
    server.use(http.get('*/v1/health', () => HttpResponse.error()));
    renderApiStatus();

    expect(await screen.findByText('API unreachable')).toBeInTheDocument();
  });
});
