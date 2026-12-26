import { expect, test } from 'vitest';
import { ciProblem } from './ci-state.ts';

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
