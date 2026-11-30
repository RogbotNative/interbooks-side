/* global module */
// Mobile (React Native) component tests: *.native.test.tsx, run with jest-expo.
// Web components and tokens run in Vitest — see vitest.config.ts. `pnpm test` runs both.
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.native.test.tsx'],
};
