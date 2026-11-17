// ESLint config for the Expo mobile app (Customer + Delivery personas).
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import base from './base.mjs';
import { clientGuardrails, clientTestOverrides } from './client-guardrails.mjs';

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...base,
  reactHooks.configs.flat['recommended-latest'],
  {
    name: 'bookz/expo',
    languageOptions: {
      globals: { ...globals.browser, __DEV__: 'readonly' },
    },
  },
  {
    name: 'bookz/expo-node-files',
    files: ['*.config.{js,ts}', 'jest.config.js', 'metro.config.js', 'babel.config.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    name: 'bookz/expo-tests',
    files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.jest },
    },
  },
  clientGuardrails,
  clientTestOverrides,
];
