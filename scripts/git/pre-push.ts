import { readFileSync } from 'node:fs';
import { pushProblem } from './push-check.ts';
import { changedFiles, lastResult, treeOf } from './push-state.ts';

/** The hook before every push. Git says what it is about to send, a line for each branch. */
const lines = readFileSync(0, 'utf8').split('\n').filter(Boolean);
for (const line of lines) {
  const [name = '', commit = '', target = ''] = line.split(' ');
  // Only zeros: the branch is deleted on GitHub.
  if (/^0+$/.test(commit)) continue;
  const problem = pushProblem({
    // The name on GitHub, which is the one that a pull request has.
    branch: target,
    files: changedFiles(commit),
    tree: treeOf(commit),
    result: lastResult(),
  });
  if (problem === undefined) continue;
  console.error(`Push of ${name} rejected: ${problem}`);
  console.error('Run "pnpm push:checked", the only way to push a branch with code (CLAUDE.md).');
  process.exitCode = 1;
}
