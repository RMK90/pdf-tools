import { expect, test } from 'vitest';
import {
  addSightings,
  lineOf,
  readList,
  readLines,
  sessionsOf,
  sightingsIn,
  tableOf,
  withoutCause,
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
  expect(tableOf(once, 'S45')).toContain('| mobile | 2 | 0 | **not known** |');
  // Two failures on one day here are two, and the third is one more.
  const day = { ...waits, where: 'here, 2026-12-31' };
  const twice = addSightings(none, 'S45', [day, day]);
  expect(addSightings(twice, 'S45', [day, day, day]).tests[0]?.seen).toHaveLength(3);
});

test('a run of the day of the last report belongs to the session that has named it', () => {
  const first = addSightings(none, 'S45', [{ ...waits, where: run(1) }]);
  const second = addSightings(
    first,
    'S46',
    [1, 2].map((id) => ({ ...waits, where: run(id) })),
  );
  expect(second.tests[0]?.seen.map(({ session }) => session)).toEqual(['S45', 'S46']);
});

test('what was written by hand stays', () => {
  const byHand: UnsteadyList = {
    tests: [{ ...waits, seen: [{ session: 'S45', project: 'mobile', where: 'run 1, by hand' }] }],
  };
  expect(addSightings(byHand, 'S45', []).tests).toHaveLength(1);
});

const withCause = (list: UnsteadyList, session: string, isMended: boolean): UnsteadyList => ({
  tests: list.tests.map((one) => ({
    ...one,
    cause: { session, of: 'test', what: 'did not wait', isMended },
  })),
});

test('named in two sessions, it has to be mended, and after that the count begins anew', () => {
  const first = addSightings(none, 'S45', [{ ...waits, where: run(1) }]);
  expect(tableOf(first, 'S45')).not.toContain('mend');
  const second = addSightings(first, 'S46', [{ ...waits, where: run(2) }]);
  expect(tableOf(second, 'S46')).toMatch(/so mend or rewrite:\n- scan-to-word/);
  const mended = withCause(second, 'S46', true);
  expect(tableOf(mended, 'S46')).not.toContain('rewrite');
  const again = addSightings(mended, 'S47', [{ ...waits, where: run(3) }]);
  expect(again.tests.map(sessionsOf)).toEqual([['S47']]);
  expect(tableOf(again, 'S47')).toContain('| mobile | 1 | 2 | **not known** |');
});

test('every test needs a cause, and one that is seen later needs it again', () => {
  const first = addSightings(none, 'S46', [{ ...waits, where: run(1) }]);
  expect(withoutCause(first, [])).toEqual([waits.test]);
  expect(tableOf(first, 'S46')).toContain(
    `Without a cause, so find it and write it into the list:\n- ${waits.test}`,
  );
  const known = withCause(first, 'S46', false);
  expect(withoutCause(known, [{ ...waits, where: run(1) }])).toEqual([]);
  expect(tableOf(known, 'S46')).toContain('| test: did not wait |');
  expect(tableOf(known, 'S46')).not.toContain('Without a cause');

  // Not in the list yet, such as from a run after the report.
  expect(withoutCause(known, [{ ...waits, where: run(2) }])).toEqual([waits.test]);
  // In the same session, after its cause was written.
  const after = addSightings(
    known,
    'S46',
    [1, 2].map((id) => ({ ...waits, where: run(id) })),
  );
  expect(withoutCause(after, [])).toEqual([waits.test]);
  expect(withoutCause(addSightings(known, 'S47', [{ ...waits, where: run(2) }]), [])).toEqual([
    waits.test,
  ]);
  // Somebody has looked, and it was the same one.
  const looked = {
    tests: after.tests.map((one) => ({
      ...one,
      seen: one.seen.map(({ session, project, where }) => ({ session, project, where })),
    })),
  };
  expect(withoutCause(looked, [])).toEqual([]);
});

test('causes are written by hand, so a list that is written wrongly is an error', () => {
  const one = addSightings(none, 'S46', [{ ...waits, where: run(1) }]);
  for (const list of [none, one, withCause(one, 'S46', true)])
    expect(readList(JSON.stringify(list))).toEqual(list);
  const [known] = withCause(one, 'S46', true).tests;
  const { cause } = known ?? {};
  for (const wrong of [
    { ...cause, of: 'machine' },
    { ...cause, what: '' },
    { ...cause, session: 'now' },
    { session: 'S46', of: 'test', what: 'did not wait' },
    'did not wait',
  ])
    expect(() => readList(JSON.stringify({ tests: [{ ...known, cause: wrong }] }))).toThrow(
      /scan-to-word/,
    );
  for (const text of ['', '{}', '{"tests":[{}]}', '{"tests":[{"test":"a","seen":[{}]}]}'])
    expect(() => readList(text)).toThrow();
});

test('a session without one says so', () => {
  expect(tableOf(none, 'S45')).toBe('No test was unsteady in S45.');
});
