import { expect, test } from 'vitest';
import { checkTitle, stagingProblem } from './github-check.ts';

const commit = 'a'.repeat(40);
const other = 'b'.repeat(40);
const green = {
  databaseId: 1,
  displayTitle: checkTitle('staging', commit),
  status: 'completed',
  conclusion: 'success',
};

test('publishes what the check of staging found good', () => {
  expect(stagingProblem([green], [commit])).toBeUndefined();
  // The pull request that this commit merged holds the same files.
  expect(stagingProblem([green], [other, commit])).toBeUndefined();
});

test.each([
  ['has not run', []],
  ['has not run', [{ ...green, displayTitle: checkTitle('staging', other) }]],
  ['has not run', [{ ...green, displayTitle: checkTitle('production', commit) }]],
  ['is not finished', [{ ...green, status: 'in_progress', conclusion: '' }]],
  ['did not pass', [{ ...green, conclusion: 'failure' }, green]],
])('refuses when the check of staging %s', (reason, runs) => {
  expect(stagingProblem(runs, [commit])).toContain(reason);
});
