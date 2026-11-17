// ESLint config for the admin web app (React + Vite).
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import base from './base.mjs';
import { clientGuardrails, clientTestOverrides } from './client-guardrails.mjs';

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...base,
  reactHooks.configs.flat['recommended-latest'],
  reactRefresh.configs.vite,
  {
    name: 'bookz/react',
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  clientGuardrails,
  clientTestOverrides,
];
