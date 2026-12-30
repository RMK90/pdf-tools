import type { Cluster } from './clusters.ts';
import type { Part } from './lines.ts';
import { kindOf } from './script.ts';

export interface OrderedPart {
  /** In the order in which it is read. */
  readonly line: readonly Cluster[];
  readonly isRtl: boolean;
}

/**
 * From left to right on the page to the order in which a line is read. This turns around what the
 * bidirectional algorithm of Unicode (UAX #9) did when the line was written.
 */
export function inReadingOrder(part: Part, isRtl: boolean): OrderedPart {
  const hasRtl = isRtl || part.some(({ text }) => kindOf(text) === 'rtl');
  const runs = runsOf(hasRtl ? withThousands(part) : part, isRtl);
  const ordered = isRtl ? runs.toReversed() : runs;
  const line = ordered.flatMap((run) =>
    run.some(({ text }) => kindOf(text) === 'rtl') ? turnedAround(run) : run,
  );
  return { line, isRtl };
}

/** A letter of a number that stands on the page as it is typed, also in an Arabic line. */
export interface NumberLetter extends Cluster {
  readonly isInNumber?: true;
}
export const isInNumber = (cluster: NumberLetter): boolean => cluster.isInNumber === true;

/**
 * "4 968,4": groups of three digits, and what stands beside them. The parts of a telephone number are no
 * groups, nor is a number with a small one in front of it, which leads to a note.
 */
const THOUSANDS =
  /(?<!\p{Nd}[.,:/\u066B\u066C]?|\+)[1-9\u0661-\u0669\u06F1-\u06F9]\p{Nd}{0,2}(?: \p{Nd}{3})+(?!\p{Nd})/gu;
const SHORT_BEFORE = /(?:^|[^\p{Nd}.,\u066B\u066C])\p{Nd}{1,2} $/u;
const SHORT_AFTER = /^ \p{Nd}{1,2}(?![\p{Nd}.,\u066B\u066C])/u;
/** Shares of the size: how much sizes may differ, and the room of a group. The cells of a row stand further apart. */
const SAME_SIZE = 0.1;
const GROUP_SPACE = 0.55;

/** The letters, where those of a number with groups say so. */
function withThousands(part: Part): Part {
  const starts: number[] = [];
  let text = '';
  for (const one of part) {
    starts.push(text.length);
    text += one.text;
  }
  const inNumber = new Set<Cluster>();
  for (const { 0: found, index } of text.matchAll(THOUSANDS)) {
    const end = index + found.length;
    if (SHORT_BEFORE.test(text.slice(0, index)) || SHORT_AFTER.test(text.slice(end))) continue;
    const own = part.filter((_, at) => (starts[at] ?? 0) >= index && (starts[at] ?? 0) < end);
    const sizes = own.filter(({ text }) => text !== ' ').map(({ size }) => size);
    const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
    const isNear = own.every(
      (one) => one.text !== ' ' || one.right - one.left < most * GROUP_SPACE,
    );
    if (isNear && most - least < most * SAME_SIZE) for (const one of own) inNumber.add(one);
  }
  return inNumber.size === 0
    ? part
    : part.map((one): NumberLetter => (inNumber.has(one) ? { ...one, isInNumber: true } : one));
}

/** Pieces that run in one direction. */
function runsOf(part: Part, isRtl: boolean): Cluster[][] {
  const kinds = kindsIn(part, isRtl);
  const other = isRtl ? 'ltr' : 'rtl';
  const runs: Cluster[][] = [];
  for (let at = 0; at < part.length;) {
    let to = at + 1;
    if (kinds[at] === other) {
      // Up to the last letter of its direction. In Arabic lines, a number after a Latin word goes along.
      for (let next = to; next < part.length; next++) {
        const kind = kinds[next];
        if (kind === other || (isRtl && kind === 'number')) to = next + 1;
        else if (kind !== 'sign' && kind !== 'number') break;
      }
    } else if (kinds[at] === 'number') while (kinds[to] === 'number') to++;
    runs.push(part.slice(at, to));
    at = to;
  }
  return runs;
}

const IN_NUMBER = /^[.,:/\u066B\u066C]$/;
const IN_NUMBER_LTR = /^[-.,:/\u066B\u066C]$/;
/** After Arabic, the bidirectional algorithm keeps a percent sign apart from its number. */
const BESIDE_NUMBER = /^[-%$+#\u066A]$/;
const IN_ADDRESS = /^[-@._/:]$/;

/** The kinds of the letters, where signs inside a number or an address belong to it. */
function kindsIn(part: Part, isRtl: boolean) {
  const kinds = part.map((one) => (isInNumber(one) ? 'number' : kindOf(one.text)));
  for (const [at, { text }] of part.entries()) {
    if (kinds[at] !== 'sign') continue;
    const [before, after] = [kinds[at - 1], kinds[at + 1]];
    const isInside = before === 'number' && after === 'number';
    if (isInside && (isRtl ? IN_NUMBER : IN_NUMBER_LTR).test(text)) kinds[at] = 'number';
    else if (!isRtl && BESIDE_NUMBER.test(text) && (before === 'number' || after === 'number'))
      kinds[at] = 'number';
    else if (IN_ADDRESS.test(text) && before === 'ltr' && after === 'ltr') kinds[at] = 'ltr';
  }
  return kinds;
}

const OF_NUMBER = /[\d\u0660-\u0669\u06F0-\u06F9.,/:\u066B\u066C]/;

/** Letters from the right, with the numbers among them still from the left. */
function turnedAround(run: readonly Cluster[]): Cluster[] {
  const out: Cluster[] = [];
  for (let at = run.length - 1; at >= 0;) {
    let from = at;
    if (kindOf(run[at]?.text ?? '') === 'number')
      for (let next = run[from - 1]; next !== undefined; next = run[from - 1]) {
        if (!isInNumber(next) && !OF_NUMBER.test(next.text)) break;
        from--;
      }
    out.push(...run.slice(from, at + 1));
    at = from - 1;
  }
  return out;
}

const PAIRS: Readonly<Record<string, string>> = {
  '(': ')',
  ')': '(',
  '[': ']',
  ']': '[',
  '«': '»',
  '»': '«',
  '{': '}',
  '}': '{',
};

const other = (bracket: string) => PAIRS[bracket] ?? bracket;

/** How many brackets of these find the one that closes them. */
function pairsIn(brackets: readonly string[]): number {
  const open: string[] = [];
  let pairs = 0;
  for (const bracket of brackets) {
    if ('([«{'.includes(bracket)) open.push(bracket);
    else if (open.at(-1) === other(bracket)) {
      open.pop();
      pairs++;
    }
  }
  return pairs;
}

/** Above 0 if these are the brackets that are meant, below 0 if they are the ones that are seen. */
const areMeant = (brackets: readonly string[]) => pairsIn(brackets) - pairsIn(brackets.map(other));

/**
 * Some files store the bracket that is seen, others the one that is meant. A line whose brackets make pairs
 * one way only says which. One with half of a pair goes with the other lines in its direction on the page,
 * all in the order in which they are read. If they say nothing either, a bracket that closes first was seen.
 */
export function withBracketsMeant(parts: readonly OrderedPart[]): (readonly Cluster[])[] {
  const all = parts.map(({ line, isRtl }) =>
    isRtl || line.some(({ text }) => kindOf(text) === 'rtl')
      ? line.map(({ text }) => text).filter((text) => text in PAIRS)
      : [],
  );
  const page = areMeant(all.filter((_, at) => parts[at]?.isRtl).flat());
  return parts.map(({ line, isRtl }, at) => {
    const own = all[at] ?? [];
    const first = own[0];
    if (first === undefined) return line;
    const said = areMeant(own) || (isRtl ? page : 0) || (')]»}'.includes(first) ? -1 : 1);
    return said > 0 ? line : line.map((one) => ({ ...one, text: other(one.text) }));
  });
}
