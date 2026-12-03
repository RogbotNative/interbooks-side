import node from '@bookz/config/eslint/node';

export default [
  // The CommonJS Prisma client, rebuilt by `pnpm db:generate` (BKZ-10).
  { name: 'api/generated', ignores: ['src/generated/**'] },
  ...node,
];
