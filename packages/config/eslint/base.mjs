// Base ESLint flat config shared by every InterBooks Café workspace.
// Lint rules here are not type-aware on purpose: `pnpm typecheck` covers types, and lint stays fast.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export const ignores = {
  name: 'bookz/ignores',
  ignores: [
    '**/node_modules/**',
    '**/dist/**',
    '**/dist-demo/**',
    '**/coverage/**',
    '**/.expo/**',
    '**/.turbo/**',
    '**/*.tsbuildinfo',
  ],
};

/** @type {import('eslint').Linter.Config[]} */
export default [
  ignores,
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    name: 'bookz/base',
    files: ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
    rules: {
      // AGENTS.md §5.1: types come from packages/schemas or the generated client, never `any`.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    name: 'bookz/config-files',
    files: ['**/*.config.{js,mjs,cjs,ts}', '**/*.cjs'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  // Must stay last: turns off rules that would fight Prettier.
  prettier,
];
