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
interface Seen {
  readonly session: string;
  readonly project: string;
  readonly where: string;
  /**
   * Written by the command: found after the cause was named, so that cause may be wrong, or not the only one. Who
   * has looked and found the same cause takes this away by hand.
   */
  readonly afterCause?: true;
}
interface Known {
  readonly test: string;
  readonly seen: readonly Seen[];
  /** Written by hand, in the session that saw it: whether the test was wrong or the tool, and what. */
  readonly cause?: {
    readonly session: string;
    readonly of: 'test' | 'tool';
    readonly what: string;
    readonly isMended: boolean;
  };
}
export interface UnsteadyList {
  readonly tests: readonly Known[];
}

const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';
const isSession = (value: unknown) => typeof value === 'string' && /^S\d+$/.test(value);

/** Reads the list. Causes are written by hand, and one that is written wrongly must not count as one. */
export function readList(text: string): UnsteadyList {
  const list = JSON.parse(text) as { readonly tests?: readonly Partial<Known>[] };
  if (!Array.isArray(list.tests)) throw new Error('The list of unsteady tests has no tests');
  for (const { test, seen, cause } of list.tests as readonly Partial<Known>[]) {
    const isSeen = seen?.every((one) => isSession(one.session) && isText(one.where)) === true;
    const isKnown =
      cause === undefined ||
      (isSession(cause.session) &&
        ['test', 'tool'].includes(cause.of) &&
        isText(cause.what) &&
        typeof cause.isMended === 'boolean');
    if (!isText(test) || !isSeen || !isKnown)
      throw new Error(`The list of unsteady tests is written wrongly at ${String(test)}`);
  }
  return list as UnsteadyList;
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

const isSame = (one: Sighting | (Seen & { readonly test: string }), other: Sighting) =>
  one.test === other.test && one.project === other.project && one.where === other.where;

/** Those that the list has not, each for itself: two failures on one day here are two. */
function newIn(known: readonly (Seen & { readonly test: string })[], seen: readonly Sighting[]) {
  const left = [...known];
  return seen.filter((one) => {
    const at = left.findIndex((other) => isSame(other, one));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}
const allSeen = ({ tests }: UnsteadyList) =>
  tests.flatMap(({ test, seen }) => seen.map((one) => ({ ...one, test })));

/** Adds what a session has seen. What is in the list already is not counted twice, whichever session found it. */
export function addSightings(
  list: UnsteadyList,
  session: string,
  seen: readonly Sighting[],
): UnsteadyList {
  const tests = new Map(list.tests.map((one) => [one.test, one]));
  for (const { test, project, where } of newIn(allSeen(list), seen)) {
    const known = tests.get(test) ?? { test, seen: [] };
    const one = { session, project, where, ...(known.cause && { afterCause: true as const }) };
    tests.set(test, { ...known, seen: [...known.seen, one] });
  }
  return { tests: [...tests.values()].sort((a, b) => a.test.localeCompare(b.test)) };
}

const numberOf = (session: string) => Number(session.slice(1));
const isLater = ({ session, afterCause }: Seen, than: string) =>
  afterCause === true || numberOf(session) > numberOf(than);

/** The sessions that saw it since it was mended. With two of them it has to be mended, or written anew. */
export function sessionsOf({ seen, cause }: Known): string[] {
  const counted = seen.filter((one) => cause?.isMended !== true || isLater(one, cause.session));
  return [...new Set(counted.map(({ session }) => session))];
}

/** Whether nobody knows why, for one of the times at least. */
export const lacksCause = ({ seen, cause }: Known): boolean =>
  cause === undefined || seen.some((one) => isLater(one, cause.session));

/** The names of the tests without a cause: those of the list, and what was seen and is not in it yet. */
export function withoutCause(list: UnsteadyList, seen: readonly Sighting[]): string[] {
  const names = [
    ...list.tests.filter(lacksCause).map(({ test }) => test),
    ...newIn(allSeen(list), seen).map(({ test }) => test),
  ];
  return [...new Set(names)].sort();
}

/** For the report. */
export function tableOf(list: UnsteadyList, session: string): string {
  const now = list.tests.filter(({ seen }) => seen.some((at) => at.session === session));
  const unknown = list.tests.filter(lacksCause);
  const due = list.tests.filter((one) => sessionsOf(one).length > 1);
  const rows = now.map((one) => {
    const here = one.seen.filter((at) => at.session === session);
    const projects = [...new Set(here.map(({ project }) => project))].join(', ');
    const before = one.seen.length - here.length;
    const { cause } = one;
    const why =
      cause === undefined || unknown.includes(one)
        ? '**not known**'
        : `${cause.of}: ${cause.what}${cause.isMended ? ' (mended)' : ''}`;
    const cells = [one.test, projects, String(here.length), String(before), why];
    return `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`;
  });
  const table =
    rows.length === 0
      ? `No test was unsteady in ${session}.`
      : [
          `| Test | In | Times in ${session} | Before | Cause |`,
          '| --- | --- | --- | --- | --- |',
          ...rows,
        ].join('\n');
  const named = (title: string, tests: readonly Known[]) =>
    tests.length === 0 ? '' : `\n\n${title}:\n${tests.map(({ test }) => `- ${test}`).join('\n')}`;
  return [
    table,
    named('Without a cause, so find it and write it into the list', unknown),
    named('Named in two sessions, so mend or rewrite', due),
  ].join('');
}
