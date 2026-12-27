import { expect, test } from 'vitest';
import { ciProblem, skipsBrowserTests, testedCommit } from './ci-state.ts';

const green = { name: 'CI', status: 'completed', conclusion: 'success' };

test('publishes what CI found good', () => {
  expect(ciProblem([green])).toBeUndefined();
  // Another workflow says nothing about the code.
  expect(
    ciProblem([{ ...green, name: 'Live checks', conclusion: 'failure' }, green]),
  ).toBeUndefined();
});

test.each([
  ['has not run', []],
  ['has not run', [{ ...green, name: 'Live checks' }]],
  ['is not finished', [{ ...green, status: 'in_progress', conclusion: '' }]],
  ['did not pass', [{ ...green, conclusion: 'failure' }]],
  ['did not pass', [{ ...green, conclusion: 'cancelled' }]],
])('refuses when CI %s', (reason, runs) => {
  expect(ciProblem(runs)).toContain(reason);
});

test('the newest run counts', () => {
  expect(ciProblem([{ ...green, conclusion: 'failure' }, green])).toContain('did not pass');
});

const option = '--browser-tests-from-ci';

test('leaves its own browser tests out only when asked, and when CI passed for the commit', () => {
  expect(skipsBrowserTests([option], () => [green])).toBe(true);
  // Without the option it runs them, and does not ask GitHub.
  expect(
    skipsBrowserTests(['--confirm=www.example.com'], () => {
      throw new Error('asked');
    }),
  ).toBe(false);
});

test.each([
  ['has not run', []],
  ['is not finished', [{ ...green, status: 'in_progress', conclusion: '' }]],
  ['did not pass', [{ ...green, conclusion: 'failure' }]],
])('refuses to leave them out when CI %s', (reason, runs) => {
  expect(() => skipsBrowserTests([option], () => runs)).toThrow(reason);
});

const head = { commit: 'c0ffee', tree: 'same' };

test('the tests of a merge are those of its pull request, when both hold the same files', () => {
  expect(testedCommit({ tree: 'same', head })).toBe('c0ffee');
});

test.each([
  ['was not merged from a pull request', { tree: 'same', head: undefined }],
  ['other files than its pull request', { tree: 'other', head }],
])('refuses a commit that %s', (reason, merge) => {
  expect(() => testedCommit(merge)).toThrow(reason);
});

test('a refused commit is not published without browser tests either', () => {
  const runs = () => [{ ...green, name: testedCommit({ tree: 'other', head }) }];
  expect(() => skipsBrowserTests([option], runs)).toThrow('other files');
});
