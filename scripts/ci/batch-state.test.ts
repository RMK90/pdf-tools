import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { batchProblem, batchTitle, needsBatch } from './batch-state.ts';

const commit = 'a'.repeat(40);
const good = { branch: 's46-one', isClean: true, head: commit, pushed: commit, holdsMain: true };

test('a batch is tested when GitHub has exactly what is here, with all of "main"', () => {
  expect(batchProblem(good)).toBeUndefined();
});

test.each([
  ['it is not on GitHub', { pushed: undefined }, /not on GitHub/],
  ['GitHub has another commit', { pushed: 'b'.repeat(40) }, /another commit.*push:checked/],
  ['something is in no commit', { isClean: false }, /Commit/],
  ['"main" has gone on', { holdsMain: false }, /Merge "main"/],
  ['it is "main"', { branch: 'main' }, /branch of the batch/],
  ['no branch is checked out', { branch: '' }, /branch of the batch/],
])('not when %s', (_name, change, reason) => {
  expect(batchProblem({ ...good, ...change })).toMatch(reason);
});

test('a change that no browser test reads needs none of this', () => {
  expect(needsBatch(['docs/studies/some-study.md'])).toBe(false);
  expect(needsBatch(['docs/KEYWORDS.md'])).toBe(false);
  expect(needsBatch(['docs/studies/some-study.md', 'apps/web/src/pages/index.astro'])).toBe(true);
  expect(needsBatch(['a-new-file'])).toBe(true);
});

const jobsOf = (workflow: string) => {
  const [, jobs = ''] = workflow.split(/^jobs:$/m);
  return [...jobs.matchAll(/^ {2}([\w-]+):\n(?: {4}name: (.+)\n)?/gm)].map(
    // What stands in the brackets differs from part to part.
    ([, id, name = id]) => name?.replace(/ ?\(.*$/, ''),
  );
};

test('nothing that passes there is taken for a check of the pull request', () => {
  const [batch, ci] = ['batch', 'ci'].map((name) =>
    jobsOf(readFileSync(`.github/workflows/${name}.yml`, 'utf8')),
  );
  expect(ci).toEqual(expect.arrayContaining(['changes', 'lint', 'e2e', 'unit']));
  expect(batch).toHaveLength(3);
  expect(batch?.filter((name) => ci?.includes(name))).toEqual([]);
});

test('the run is found by the name that the workflow gives it', () => {
  const workflow = readFileSync('.github/workflows/batch.yml', 'utf8');
  const [, name = ''] = /^run-name: (.+)$/m.exec(workflow) ?? [];
  expect(name.replace('${{ inputs.commit }}', commit)).toBe(batchTitle(commit));
});
