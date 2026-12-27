import { expect, test } from 'vitest';
import { ciProblem, skipsBrowserTests } from './ci-state.ts';

const green = { name: 'CI', status: 'completed', conclusion: 'success' };

test('publishes a commit that CI on main found good', () => {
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
])('refuses when CI on main %s', (reason, runs) => {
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
