import { join } from 'node:path';
import { findDotEnv, loadDotEnv } from '../dotenv';

const root = join('/', 'project');
const apiDir = join(root, 'apps', 'api');
const worktree = join(root, '.claude', 'worktrees', 'feature-x');
const worktreeApiDir = join(worktree, 'apps', 'api');

/** A fake file system that holds exactly these paths. */
function filesystem(...paths: string[]) {
  const present = new Set(paths);
  return (path: string) => present.has(path);
}

describe('findDotEnv', () => {
  it('finds the .env at the project root from the API folder', () => {
    const exists = filesystem(join(root, 'pnpm-workspace.yaml'), join(root, '.env'));

    expect(findDotEnv(apiDir, exists)).toBe(join(root, '.env'));
    expect(findDotEnv(join(apiDir, 'dist'), exists)).toBe(join(root, '.env'));
  });

  it("uses the main project folder's .env from inside a git worktree", () => {
    const exists = filesystem(
      join(root, 'pnpm-workspace.yaml'),
      join(root, '.env'),
      join(worktree, 'pnpm-workspace.yaml'),
    );

    expect(findDotEnv(worktreeApiDir, exists)).toBe(join(root, '.env'));
  });

  it("prefers a worktree's own root .env when it has one", () => {
    const exists = filesystem(
      join(root, 'pnpm-workspace.yaml'),
      join(root, '.env'),
      join(worktree, 'pnpm-workspace.yaml'),
      join(worktree, '.env'),
    );

    expect(findDotEnv(worktreeApiDir, exists)).toBe(join(worktree, '.env'));
  });

  it('never uses the old apps/api/.env, so local secrets live in one place', () => {
    const exists = filesystem(join(root, 'pnpm-workspace.yaml'), join(apiDir, '.env'));

    expect(findDotEnv(apiDir, exists)).toBeNull();
  });

  it('ignores a .env in a folder that is not a workspace root', () => {
    expect(findDotEnv(apiDir, filesystem(join(root, '.env')))).toBeNull();
  });
});

describe('loadDotEnv', () => {
  it('loads the file it finds', () => {
    const load = jest.fn();
    const exists = filesystem(join(root, 'pnpm-workspace.yaml'), join(root, '.env'));

    expect(loadDotEnv({ cwd: apiDir, exists, load })).toBe(join(root, '.env'));
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(join(root, '.env'));
  });

  it('loads nothing when there is no .env', () => {
    const load = jest.fn();

    expect(
      loadDotEnv({ cwd: apiDir, exists: filesystem(join(root, 'pnpm-workspace.yaml')), load }),
    ).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });
});
