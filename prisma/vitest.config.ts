import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['__tests__/**/*.test.ts'],
    // The migration test runs the Prisma CLI, which takes a few seconds to start.
    testTimeout: 60_000,
  },
});
