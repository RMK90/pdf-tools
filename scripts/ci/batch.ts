import { changedFiles, cleanTree, git } from '../git/push-state.ts';
import { batchProblem, batchTitle, needsBatch } from './batch-state.ts';
import { runOnGitHub } from './github-run.ts';

/**
 * Runs the browser tests that this branch calls for on Linux, in Chromium and the phone profile, before its pull
 * request is opened, and waits for them (docs/TESTING.md, "The way of a batch"). What passes there counts nowhere else.
 *
 *   pnpm check:batch
 */
function stop(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

git('fetch', '--quiet', 'origin', 'main');
const branch = git('branch', '--show-current');
const head = git('rev-parse', 'HEAD');
// Asked there, since what is known here can be old.
const [pushed] = git('ls-remote', 'origin', `refs/heads/${branch}`).split('\t');
const problem = batchProblem({
  branch,
  isClean: cleanTree() !== undefined,
  head,
  pushed: pushed === '' ? undefined : pushed,
  holdsMain: git('merge-base', 'origin/main', 'HEAD') === git('rev-parse', 'origin/main'),
});
if (problem !== undefined) stop(problem);
if (!needsBatch(changedFiles('HEAD'))) {
  console.log('This change calls for no browser test. Open the pull request.');
  process.exit();
}
const red = await runOnGitHub({
  workflow: 'batch.yml',
  title: batchTitle(head),
  ref: branch,
  fields: { commit: head },
  what: 'check of the batch',
});
if (red !== undefined) stop(`${red} Mend it before you open the pull request.`);
console.log('Now open the pull request.');
