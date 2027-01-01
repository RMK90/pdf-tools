import { expect, test } from 'vitest';
import { tableOfWaits, waitsOf, type PullRun } from './waits-table.ts';

const at = (minute: number) => new Date(Date.UTC(2027, 0, 1, 12, minute)).toISOString();
const run = (
  branch: string,
  from: number,
  to: number,
  conclusion: string | null = 'success',
  workflow: PullRun['workflow'] = 'ci',
): PullRun => ({ workflow, id: from, branch, conclusion, started: at(from), ended: at(to) });

test('counts the runs of each branch, and the time from its first push to the first green run', () => {
  const runs = [
    // In any order, as GitHub gives them.
    run('two', 100, 120),
    run('one', 70, 90),
    run('one', 30, 50, 'failure'),
    run('one', 10, 16, 'failure', 'batch'),
    run('one', 20, 27, 'success', 'batch'),
  ];
  const [one, two] = waitsOf(runs, new Map([['one', at(8)]]));
  expect(one).toEqual({
    branch: 'one',
    runs: 2,
    red: 1,
    isRedAtFirst: true,
    batchRuns: 2,
    batchRed: 1,
    minutes: 53,
    toGreen: 82,
  });
  // GitHub does not say when it came, so its first run stands for that.
  expect(two).toMatchObject({ runs: 1, red: 0, isRedAtFirst: false, toGreen: 20 });
  const table = tableOfWaits([one, two].filter((wait) => wait !== undefined));
  expect(table).toContain('| one | 2 | 1, the first | 2, 1 red | 53 | 82 |');
  expect(table).toContain('| two | 1 | 0 |  | 20 | 20 |');
  expect(table).toContain('| All | 3 | 1, in 1 the first | 2 | 73 | |');
});

test('a run that a newer commit ended, or that still runs, says nothing yet', () => {
  const runs = [run('one', 0, 5, 'cancelled'), run('one', 6, 26), run('two', 30, 30, null)];
  expect(waitsOf(runs, new Map())).toMatchObject([
    { runs: 1, red: 0, isRedAtFirst: false, toGreen: 26 },
    { runs: 0, toGreen: undefined },
  ]);
  expect(tableOfWaits(waitsOf(runs, new Map()))).toContain('| not green |');
});

test('a run that never started right is red, and a second try counts by itself', () => {
  const runs = [
    run('one', 0, 1, 'startup_failure'),
    run('one', 2, 20, 'timed_out'),
    run('one', 21, 40),
  ];
  expect(waitsOf(runs, new Map())).toMatchObject([{ runs: 3, red: 2, isRedAtFirst: true }]);
});
