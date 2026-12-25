import { matches } from './myers.ts';

/** Numbers of two pages that belong together, or of one that is alone. */
export type Pair = readonly [before: number | undefined, after: number | undefined];

/** Less in common than this, and two pages are not versions of one another. */
const LEAST_ALIKE = 0.3;
/** Without words there is little to go by, but two scans are more likely a pair than a scan and a text. */
const BOTH_EMPTY = 0.5;
/** Comparing every page with every other one takes time. Above this, only their order counts. */
const MOST_COMPARED = 40_000;

/** Finds the pages that belong together by their words. The order of the pages never changes. */
export function pairPages(
  before: readonly (readonly string[])[],
  after: readonly (readonly string[])[],
): Pair[] {
  const whole = (pages: readonly (readonly string[])[]) => pages.map((words) => words.join(' '));
  const pairs: Pair[] = [];
  let [a, b] = [0, 0];
  for (const [nextA, nextB] of [
    ...matches(whole(before), whole(after)),
    [before.length, after.length] as const,
  ]) {
    pairs.push(
      ...between(before.slice(a, nextA), after.slice(b, nextB)).map(([one, other]): Pair => [
        one === undefined ? undefined : one + a,
        other === undefined ? undefined : other + b,
      ]),
    );
    if (nextA < before.length || nextB < after.length) pairs.push([nextA, nextB]);
    [a, b] = [nextA + 1, nextB + 1];
  }
  return pairs;
}

/** Pages of which none is the same as another. */
function between(
  before: readonly (readonly string[])[],
  after: readonly (readonly string[])[],
): Pair[] {
  const anchors = before.length * after.length > MOST_COMPARED ? [] : mostAlike(before, after);
  const pairs: Pair[] = [];
  let [a, b] = [0, 0];
  for (const [nextA, nextB] of [...anchors, [before.length, after.length] as const]) {
    // As many on both sides: each was written anew.
    if (nextA - a === nextB - b || anchors.length === 0) {
      while (a < nextA && b < nextB) pairs.push([a++, b++]);
    }
    while (a < nextA) pairs.push([a++, undefined]);
    while (b < nextB) pairs.push([undefined, b++]);
    if (nextA < before.length && nextB < after.length) pairs.push([a++, b++]);
  }
  return pairs;
}

/** The pairs, in order, that have the most in common together. */
function mostAlike(
  before: readonly (readonly string[])[],
  after: readonly (readonly string[])[],
): (readonly [number, number])[] {
  const counts = after.map(countsOf);
  const alike = before.map((words) => {
    const own = countsOf(words);
    return after.map((other, at) => likeness(own, words.length, counts[at], other.length));
  });
  const width = after.length + 1;
  const best = new Float64Array((before.length + 1) * width);
  const value = (a: number, b: number) => best[a * width + b] ?? 0;
  const paired = (a: number, b: number) => {
    const share = alike[a]?.[b] ?? 0;
    return share < LEAST_ALIKE ? -1 : share + value(a + 1, b + 1);
  };
  for (let a = before.length - 1; a >= 0; a--)
    for (let b = after.length - 1; b >= 0; b--)
      best[a * width + b] = Math.max(value(a + 1, b), value(a, b + 1), paired(a, b));
  const pairs: (readonly [number, number])[] = [];
  for (let a = 0, b = 0; a < before.length && b < after.length;) {
    if (paired(a, b) === value(a, b)) pairs.push([a++, b++]);
    else if (value(a + 1, b) === value(a, b)) a++;
    else b++;
  }
  return pairs;
}

function countsOf(words: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
}

/** From 0 to 1: how many words two pages share, whatever their order. */
function likeness(
  one: ReadonlyMap<string, number>,
  length: number,
  other: ReadonlyMap<string, number> | undefined,
  otherLength: number,
): number {
  if (length + otherLength === 0) return BOTH_EMPTY;
  let shared = 0;
  for (const [word, count] of one) shared += Math.min(count, other?.get(word) ?? 0);
  return (2 * shared) / (length + otherLength);
}
