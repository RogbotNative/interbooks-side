// ESLint config for the NestJS API.
import globals from 'globals';
import base from './base.mjs';

/** @type {import('eslint').Linter.Config[]} */
export default [
  ...base,
  {
    name: 'bookz/node',
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      // Nest's dependency injection reads constructor parameter types at runtime
      // (emitDecoratorMetadata). `import type` would erase them and break DI.
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
