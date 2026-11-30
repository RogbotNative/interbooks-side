import { describe, expect, it, vi } from 'vitest';
import { onUnhandledRequest } from '../unhandledRequest';

function handle(url: string) {
  const print = { warning: vi.fn(), error: vi.fn() };
  onUnhandledRequest(new Request(url), print);
  return print;
}

describe('onUnhandledRequest (mock mode)', () => {
  it.each([
    'http://localhost:5173/v1/titles',
    'http://localhost:5173/v1/batches/42?include=copies',
    'http://localhost:5173/v1',
    'https://api.example.com/v1/subscribers',
  ])('warns about an API call with no mock: %s', (url) => {
    const print = handle(url);

    expect(print.warning).toHaveBeenCalledTimes(1);
    expect(print.error).not.toHaveBeenCalled();
  });

  it.each([
    'https://fonts.googleapis.com/css2?family=Literata',
    'https://fonts.gstatic.com/s/literata/v1/font.woff2',
    'http://localhost:5173/src/main.tsx',
    'http://localhost:5173/@vite/client',
    'http://localhost:5173/node_modules/.vite/deps/react.js',
    'http://localhost:5173/v1x/not-the-api',
    'http://localhost:5173/assets/v1/logo.svg',
  ])('lets everything else through silently: %s', (url) => {
    const print = handle(url);

    expect(print.warning).not.toHaveBeenCalled();
    expect(print.error).not.toHaveBeenCalled();
  });
});
