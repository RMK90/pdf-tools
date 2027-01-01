import type { Cluster } from './clusters.ts';
import type { Part } from './lines.ts';
import { kindOf } from './script.ts';

/**
 * Shares of the size of the letter beside it: how small a sign is at most, and how far above the line it stands. Up to
 * the first height it is on that line anyway ("lines.ts").
 */
const SMALLER = 0.85;
const [LOWEST, HIGHEST] = [0.35, 0.6];
/** How far it stands from the letter, and how far it may reach over what follows. */
const [NEAR, OVER] = [0.25, 0.15];
/** A share of its own size: as far apart as the signs of one group are. */
const TOGETHER = 0.35;
/** In letters, as in "142,143,144,145". Longer ones, and words, stand there for themselves, such as a label. */
const MOST = 16;
const WORD = /\p{L}{3}/u;
/** Letters of a label that is set in spaced letters, in shares of their size. */
const SPACED = 1;
/** Signs of one group differ by less in height, as the brackets around a small letter do. */
const LEVEL = 0.1;
/** A letter this many times as large is decoration, and no line (see "lines.ts"). */
const LARGEST = 6;

const isInk = ({ text }: Cluster) => text.trim() !== '';

/**
 * The stars and numbers after a name or a word, where they are raised by more than a third of the size of the
 * letters, as TeX does it. They would be a line of their own, and their room a space in the line that they belong
 * to: "Andreas Gal , Brendan Eich ,". Here they get the line of the letter that they stand beside, and only if they
 * fit between that letter and the next one. Counted on 56 public files: docs/tools/pdf-to-text.md, "Raised signs".
 */
export function withRaised(clusters: readonly Cluster[]): Cluster[] {
  const ink = clusters.filter(isInk);
  const sizes = new Set(ink.map(({ size }) => size));
  if (sizes.size < 2) return [...clusters];
  const lines = linesOf(ink);
  const largest = Math.max(...sizes);
  const raised = new Map<Cluster, number>();
  for (const [baseline, line] of lines) {
    // A page has few lines, so the ones below this one are soon found.
    const below = [...lines].filter(
      ([other]) => other > baseline && other - baseline < largest * HIGHEST,
    );
    if (below.length === 0) continue;
    const words = new Set(runsOf(line, SPACED).filter(hasWord).flat());
    for (const run of runsOf(line)) {
      if (run.some((one) => words.has(one))) continue;
      const own = below
        .filter(
          ([other, letters]) =>
            standsIn(run, letters, other - baseline) && !isOverAnother(run, lines, other),
        )
        .sort(([one], [other]) => one - other)[0];
      if (own !== undefined) for (const one of run) raised.set(one, own[0]);
    }
  }
  return raised.size === 0
    ? [...clusters]
    : clusters.map((one) => {
        const baseline = raised.get(one);
        return baseline === undefined ? one : { ...one, baseline };
      });
}

function linesOf(ink: readonly Cluster[]): Map<number, Cluster[]> {
  const lines = new Map<number, Cluster[]>();
  let [line, baseline]: [Cluster[], number] = [[], -Infinity];
  for (const one of ink.toSorted((a, b) => a.baseline - b.baseline)) {
    if (one.baseline - baseline > one.size * LEVEL) {
      [line, baseline] = [[], one.baseline];
      lines.set(baseline, line);
    }
    line.push(one);
  }
  for (const one of lines.values()) one.sort((a, b) => a.left - b.left);
  return lines;
}

const hasWord = (run: readonly Cluster[]) => WORD.test(run.map(({ text }) => text).join(''));

/** Letters of one line and one size without a space between them. */
function runsOf(line: readonly Cluster[], space = TOGETHER): Cluster[][] {
  const runs: Cluster[][] = [];
  let last: Cluster | undefined;
  for (const one of line) {
    const goesOn =
      last !== undefined && last.size === one.size && one.left - last.right < one.size * space;
    if (!goesOn) runs.push([]);
    runs.at(-1)?.push(one);
    last = one;
  }
  return runs;
}

/** Right beside a letter of this line, which is larger, with room up to the next one. */
function standsIn(run: readonly Cluster[], line: readonly Cluster[], height: number): boolean {
  const [first, last] = [run[0], run.at(-1)];
  if (first === undefined || last === undefined || run.length > MOST) return false;
  const isLarger = ({ size }: Cluster) =>
    first.size < size * SMALLER &&
    size < first.size * LARGEST &&
    height >= size * LOWEST &&
    height < size * HIGHEST;
  // The last one that begins before the signs do, and the first one after them.
  const at = line.findLastIndex(({ left }) => left < first.left);
  const [before, after] = [line[at], line[at + 1]];
  const isBeside = (one: Cluster | undefined, room: number) =>
    one !== undefined && isLarger(one) && Math.abs(room) < one.size * NEAR;
  const isFree = (one: Cluster | undefined, room: number) =>
    one === undefined || room > -one.size * OVER;
  const [left, right] = [
    first.left - (before?.right ?? -Infinity),
    (after?.left ?? Infinity) - last.right,
  ];
  const followsLatin = isBeside(before, left) && kindOf(before?.text ?? '') !== 'rtl';
  const followsArabic = isBeside(after, right) && kindOf(after?.text ?? '') === 'rtl';
  return (followsLatin && isFree(after, right)) || (followsArabic && isFree(before, left));
}

/** Over a longer sign below the line, as in a formula. Read in between, it would part that one in two. */
function isOverAnother(
  run: readonly Cluster[],
  lines: ReadonlyMap<number, readonly Cluster[]>,
  baseline: number,
): boolean {
  const [first, last] = [run[0], run.at(-1)];
  if (first === undefined || last === undefined) return true;
  const reach = first.size * TOGETHER;
  return [...lines]
    .filter(([other]) => other > baseline && other - baseline < first.size * HIGHEST)
    .some(([, letters]) =>
      runsOf(letters).some((own) => {
        const [from, to] = [own[0]?.left ?? 0, own.at(-1)?.right ?? 0];
        return from < last.right && to > last.right + reach;
      }),
    );
}

const isDigit = ({ text }: Cluster) => kindOf(text) === 'number';
/** A share of the larger size: what stands on one line differs by less. */
const OFF_LINE = 0.15;

/** The number of a note, or a power, beside a number: "400" and a raised 5 are not "4005". */
export function withNotesApart(part: Part): Part {
  if (!part.some((_, at) => isNote(part, at))) return part;
  return part.flatMap((one, at) => {
    const before = part[at - 1];
    return before !== undefined && isNote(part, at)
      ? [{ ...one, text: ' ', left: before.right, right: one.left }, one]
      : [one];
  });
}

/** Whether a raised number ends before this letter, or begins with it. */
function isNote(part: Part, at: number): boolean {
  const [before, one] = [part[at - 1], part[at]];
  if (before === undefined || one === undefined || !isDigit(before) || !isDigit(one)) return false;
  const [small, large] = before.size < one.size ? [before, one] : [one, before];
  const height = large.letter.baseline - small.letter.baseline;
  if (small.size >= large.size * SMALLER || height <= large.size * OFF_LINE) return false;
  // In a poor scan every letter has a size of its own.
  let [from, to] = [at - 1, at];
  while (from > 0 && isDigit(part[from - 1] as Cluster)) from--;
  while (to + 1 < part.length && isDigit(part[to + 1] as Cluster)) to++;
  const sizes = part.slice(from, to + 1).map(({ size }) => size);
  return sizes.every((size) => size === small.size || size === large.size);
}
