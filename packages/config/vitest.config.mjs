import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Linting real code is slower than a unit test, especially on a busy CI runner.
    testTimeout: 20_000,
  },
});
