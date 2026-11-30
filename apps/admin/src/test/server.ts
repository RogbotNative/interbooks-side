import { handlers } from '@bookz/api-client/mocks';
import { setupServer } from 'msw/node';

/**
 * The contract's generated mocks stand in for the API in every test, exactly as screens use them.
 * Override one endpoint inside a test with server.use(http.get('*\/v1/…', …)).
 */
export const server = setupServer(...handlers);
