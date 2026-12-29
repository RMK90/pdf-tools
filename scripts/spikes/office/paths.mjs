import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** The main checkout, also from a worktree: what is fetched once serves both. Git ignores it. */
const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
  cwd: import.meta.dirname,
  encoding: 'utf8',
}).trim();
export const files = path.join(path.dirname(common), 'spike-files', 'office');
