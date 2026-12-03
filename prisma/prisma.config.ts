import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI settings for `@bookz/db` (run every command from this folder via the package scripts).
 *
 * The CLI connects only for migration commands, with DIRECT_URL: the direct (non-pooled) connection
 * on port 5432 (DECISION-14). Nothing loads it from a file: set it for the one command that needs
 * it, pointing at the local stack (`pnpm db:up`) unless Mohith has OK'd the shared dev project
 * (AGENTS.md §5.10). `generate` and `migrate:diff` need no database at all.
 */
export default defineConfig({
  schema: 'schema.prisma',
  migrations: {
    path: 'migrations',
    seed: 'tsx seed.ts',
  },
  datasource: {
    url: process.env['DIRECT_URL'],
  },
});
