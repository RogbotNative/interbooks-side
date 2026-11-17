// Guardrails for the client apps (admin web and mobile). They turn hard rules into lint errors.

/** @type {import('eslint').Linter.Config} */
export const clientGuardrails = {
  name: 'bookz/client-guardrails',
  files: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
  rules: {
    // DECISION-14 / AGENTS.md §5.10: apps never talk to Supabase; only the API does.
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@supabase/*', 'supabase'],
            message:
              'Apps never call Supabase directly (DECISION-14). Go through the API via @bookz/api-client.',
          },
        ],
      },
    ],
    // Screens get data through @bookz/api-client hooks (TanStack Query), never raw fetch.
    'no-restricted-globals': [
      'error',
      {
        name: 'fetch',
        message:
          'Use the generated hooks from @bookz/api-client instead of calling fetch directly.',
      },
    ],
  },
};

/** Tests may stub network calls, so the fetch guardrail is relaxed there. */
export const clientTestOverrides = {
  name: 'bookz/client-test-overrides',
  files: ['**/__tests__/**', '**/*.test.{ts,tsx}', '**/test/**'],
  rules: {
    'no-restricted-globals': 'off',
  },
};
