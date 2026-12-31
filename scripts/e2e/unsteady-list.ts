/** Tests that failed and then passed alone, over the sessions. Titles of tests, and nothing about people. */

/** Of the note that a job on GitHub leaves, which scripts/e2e/unsteady.ts looks for. */
export const UNSTEADY_TITLE = 'Unsteady tests';

interface Unsteady {
  readonly project: string;
  /** Its file and its title. */
  readonly test: string;
}
export interface Sighting extends Unsteady {
  /** The address of a run, or a day on the computer where the work is done. */
  readonly where: string;
}
interface Known {
  readonly test: string;
  readonly seen: readonly {
    readonly session: string;
    readonly project: string;
    readonly where: string;
  }[];
  /** Written by hand: the session, and what was wrong. */
  readonly mended?: { readonly session: string; readonly cause: string };
}
export interface UnsteadyList {
  readonly tests: readonly Known[];
}

export const lineOf = ({ project, test }: Unsteady): string => `${project} | ${test}`;

export const readLines = (text: string): Unsteady[] =>
  text.split('\n').flatMap((line) => {
    const [, project, test] = /^(\S+) \| (.+)$/.exec(line.trim()) ?? [];
    return project === undefined || test === undefined ? [] : [{ project, test }];
  });

/** From the file of this computer, whose lines begin with their day. */
export const sightingsIn = (text: string, since: string): Sighting[] =>
  text.split('\n').flatMap((line) => {
    const day = line.slice(0, 10);
    return day >= since
      ? readLines(line.slice(11)).map((one) => ({ ...one, where: `here, ${day}` }))
      : [];
  });

/** The same run is not counted twice, however often it is asked. Two failures on one day here are two. */
export function addSightings(
  list: UnsteadyList,
  session: string,
  seen: readonly Sighting[],
): UnsteadyList {
  const tests = new Map(
    list.tests.map((one) => [
      one.test,
      // What this session said before is said again now.
      { ...one, seen: one.seen.filter((at) => at.session !== session || !isFound(at.where)) },
    ]),
  );
  for (const { test, project, where } of seen) {
    const known = tests.get(test) ?? { test, seen: [] };
    tests.set(test, { ...known, seen: [...known.seen, { session, project, where }] });
  }
  return {
    tests: [...tests.values()]
      .filter((one) => one.seen.length > 0)
      .sort((a, b) => a.test.localeCompare(b.test)),
  };
}

/** Found by the command, and not written by hand. */
const isFound = (where: string) => /^(https:\/\/|here, \d)/.test(where);

const numberOf = (session: string) => Number(session.slice(1));

/** The sessions that saw it since it was mended. With two of them it has to be mended, or written anew. */
export function sessionsOf({ seen, mended }: Known): string[] {
  const from = mended === undefined ? 0 : numberOf(mended.session);
  return [...new Set(seen.map(({ session }) => session))].filter(
    (session) => numberOf(session) > from,
  );
}

/** For the report. */
export function tableOf(list: UnsteadyList, session: string): string {
  const now = list.tests.filter(({ seen }) => seen.some((at) => at.session === session));
  const due = list.tests.filter((one) => sessionsOf(one).length > 1);
  const rows = now.map((one) => {
    const here = one.seen.filter((at) => at.session === session);
    const projects = [...new Set(here.map(({ project }) => project))].join(', ');
    const before = one.seen.length - here.length;
    const state = one.mended?.session === session ? 'mended' : due.includes(one) ? 'mend now' : '';
    return `| ${one.test.replaceAll('|', '\\|')} | ${projects} | ${String(here.length)} | ${String(before)} | ${state} |`;
  });
  const table =
    rows.length === 0
      ? `No test was unsteady in ${session}.`
      : [
          `| Test | In | Times in ${session} | Before | |`,
          '| --- | --- | --- | --- | --- |',
          ...rows,
        ].join('\n');
  const names = due.map(({ test }) => `- ${test}`);
  return names.length === 0
    ? table
    : `${table}\n\nNamed in two sessions, so mend or rewrite:\n${names.join('\n')}`;
}
