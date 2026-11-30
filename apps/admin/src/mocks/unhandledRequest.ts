import type { UnhandledRequestCallback } from 'msw';

/** True for the API's own paths: /v1 and anything under /v1/, on any origin. */
function isApiPath(url: string): boolean {
  const { pathname } = new URL(url);
  return pathname === '/v1' || pathname.startsWith('/v1/');
}

/**
 * What mock mode does with a request no mock answers. An API call with no mock gets MSW's warning
 * in the console (the contract has no handler for it yet); everything else (Google Fonts, Vite's
 * modules and hot reload) goes to the network as usual, silently.
 */
export const onUnhandledRequest: UnhandledRequestCallback = (request, print) => {
  if (isApiPath(request.url)) print.warning();
};
