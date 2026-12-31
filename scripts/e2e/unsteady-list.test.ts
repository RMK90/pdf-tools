import { expect, test } from 'vitest';
import {
  addSightings,
  lineOf,
  readLines,
  sessionsOf,
  sightingsIn,
  tableOf,
  type UnsteadyList,
} from './unsteady-list.ts';

const waits = { project: 'mobile', test: 'scan-to-word.spec.ts › a file waits › for a language' };
const run = (id: number) => `https://github.com/x/y/actions/runs/${String(id)}`;
const none: UnsteadyList = { tests: [] };

test('what a run writes can be read again, and nothing else is taken for it', () => {
  expect(readLines(`${lineOf(waits)}\r\nsomething else\n`)).toEqual([waits]);
  const file = `2026-12-30 ${lineOf(waits)}\n2026-12-31 ${lineOf(waits)}\n`;
  expect(sightingsIn(file, '2026-12-31')).toEqual([{ ...waits, where: 'here, 2026-12-31' }]);
});

test('asking twice in a session counts nothing twice', () => {
  const seen = [1, 2].map((id) => ({ ...waits, where: run(id) }));
  const once = addSightings(none, 'S45', seen);
  expect(addSightings(once, 'S45', seen)).toEqual(once);
  expect(once.tests[0]?.seen).toHaveLength(2);
  expect(tableOf(once, 'S45')).toContain('| mobile | 2 | 0 |  |');
});

test('what was written by hand stays', () => {
  const byHand: UnsteadyList = {
    tests: [{ ...waits, seen: [{ session: 'S45', project: 'mobile', where: 'run 1, by hand' }] }],
  };
  expect(addSightings(byHand, 'S45', []).tests).toHaveLength(1);
});

test('named in two sessions, it has to be mended, and after that the count begins anew', () => {
  const first = addSightings(none, 'S45', [{ ...waits, where: run(1) }]);
  expect(tableOf(first, 'S45')).not.toContain('mend');
  const second = addSightings(first, 'S46', [{ ...waits, where: run(2) }]);
  expect(tableOf(second, 'S46')).toMatch(/mend now[^]*so mend or rewrite:\n- scan-to-word/);
  const mended = {
    tests: second.tests.map((one) => ({
      ...one,
      mended: { session: 'S46', cause: 'did not wait' },
    })),
  };
  expect(tableOf(mended, 'S46')).not.toContain('rewrite');
  const again = addSightings(mended, 'S47', [{ ...waits, where: run(3) }]);
  expect(again.tests.map(sessionsOf)).toEqual([['S47']]);
  expect(tableOf(again, 'S47')).toContain('| mobile | 1 | 2 |  |');
});

test('a session without one says so', () => {
  expect(tableOf(none, 'S45')).toBe('No test was unsteady in S45.');
});
