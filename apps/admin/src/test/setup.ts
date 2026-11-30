import '@testing-library/jest-dom/vitest';
import { configureApiClient } from '@bookz/api-client';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './server';

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  configureApiClient({ baseUrl: 'http://localhost' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  sessionStorage.clear();
  document.title = '';
});

afterAll(() => {
  server.close();
});
