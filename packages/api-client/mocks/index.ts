// MSW handlers for every API operation, generated from the contract (see mocks/generated).
// Apps use them in mock mode and in tests, so screens can be built before the real endpoint lands.
import * as generated from './generated/index.msw';

export * from './generated/index.msw';

/** One handler per documented operation, picked up automatically as new tags are generated. */
export const handlers = Object.values(generated).flatMap((tagHandlers) => tagHandlers());
