import { defineConfig } from 'vitest/config';

// Web components and tokens run here (jsdom). Mobile components (*.native.test.tsx) run in Jest
// with jest-expo — see jest.config.cjs. `pnpm test` runs both.
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    exclude: ['**/*.native.test.tsx', '**/node_modules/**'],
    // Vitest blanks CSS imports by default; the theme sync test reads theme.css as text (?raw).
    css: { include: [/theme\.css/] },
  },
});
