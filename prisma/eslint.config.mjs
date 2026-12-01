import node from '@bookz/config/eslint/node';

export default [
  // Rebuilt by `prisma generate`; never edited by hand.
  { ignores: ['generated/**', 'migrations/**'] },
  ...node,
];
