import { spawnSync } from 'node:child_process';
import { pushProblem } from './push-check.ts';
import { changedFiles, cleanTree, git, lastResult } from './push-state.ts';

/**
 * Checks the branch and pushes it, only if nothing failed. The only way to push a branch with code.
 * What was checked already, with the same files, is not checked again.
 *
 *   pnpm push:checked
 */
function stop(message: string): never {
  console.error(`\n${message} Nothing was pushed.`);
  process.exit(1);
}

const branch = git('branch', '--show-current');
if (branch === '' || branch === 'main') stop('Be on a branch of your own.');
const tree = cleanTree();
if (tree === undefined)
  stop('Commit all changes first, so that what is checked is what is pushed.');
const problem = () =>
  pushProblem({ branch, files: changedFiles('HEAD'), tree, result: lastResult() });

if (problem() !== undefined) {
  spawnSync(process.execPath, ['scripts/e2e/changed.ts'], { stdio: 'inherit' });
  // Not the exit code of that command: the result that the test runners wrote.
  const found = problem();
  if (found !== undefined) stop(found);
}
const { status } = spawnSync('git', ['push', '--set-upstream', 'origin', branch], {
  stdio: 'inherit',
});
process.exitCode = status ?? 1;
