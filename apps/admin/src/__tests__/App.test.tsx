import { configureApiClient } from '@bookz/api-client';
import { handlers } from '@bookz/api-client/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { App } from '../App';

// The contract's generated mocks stand in for the API, exactly as screens will use them.
const server = setupServer(...handlers);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  configureApiClient({ baseUrl: 'http://localhost' });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderApp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
}

describe('App', () => {
  it('shows the API as ok when the health check succeeds', async () => {
    renderApp();

    expect(await screen.findByText(/^API: ok/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bookz Admin' })).toBeInTheDocument();
  });

  it('shows "API unreachable" when the API answers with a server error', async () => {
    server.use(
      http.get('*/v1/health', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'boom' }, { status: 500 }),
      ),
    );
    renderApp();

    expect(await screen.findByText('API unreachable')).toBeInTheDocument();
  });

  it('shows "API unreachable" when the network request fails', async () => {
    server.use(http.get('*/v1/health', () => HttpResponse.error()));
    renderApp();

    expect(await screen.findByText('API unreachable')).toBeInTheDocument();
  });
});
