import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * Finds the local `.env`: the nearest one at or above `start` that sits in a workspace root (a
 * folder holding `pnpm-workspace.yaml`). Only workspace roots count, so `apps/api/.env` is never
 * used. Searching upward means a git worktree under `.claude/worktrees/` uses the main project
 * folder's `.env`, so there is one file for every checkout (DECISION-15).
 */
export function findDotEnv(
  start: string,
  exists: (path: string) => boolean = existsSync,
): string | null {
  let dir = start;
  for (;;) {
    const file = join(dir, '.env');
    if (exists(join(dir, 'pnpm-workspace.yaml')) && exists(file)) return file;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Loads the local `.env` when there is one. Real environments (staging, production) set their
 * variables directly, so no file is fine. Returns the file it loaded, or null.
 */
export function loadDotEnv({
  cwd = process.cwd(),
  exists = existsSync,
  load = (path: string) => process.loadEnvFile(path),
}: {
  cwd?: string;
  exists?: (path: string) => boolean;
  load?: (path: string) => void;
} = {}): string | null {
  const file = findDotEnv(cwd, exists);
  if (file) load(file);
  return file;
}
