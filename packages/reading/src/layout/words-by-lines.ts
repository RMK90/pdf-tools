import type { Box } from '../letter.ts';
import type { RecognisedLine, RecognisedPage, RecognisedWord } from '../recognised.ts';

/**
 * Text recognition takes a line between two columns for a letter, "|" or "l", or for the end of a number, and a
 * word that touches the line for one that crosses it. The lines are known here, so such signs go and the words
 * end where the line stands (docs/tools/scan-to-excel.md).
 */
export function withWordsBesideLines(page: RecognisedPage): RecognisedPage {
  const upright = [...uprightOf(page), ...linesOfStrokes(page)];
  if (upright.length === 0) return page;
  const lines = page.lines.flatMap((line): RecognisedLine[] => {
    const words = line.words.flatMap((word) => besideLines(word, upright));
    return words.length === 0 ? [] : [{ ...line, words }];
  });
  return { ...page, lines };
}

export const uprightOf = ({ drawnLines = [] }: RecognisedPage): Box[] =>
  drawnLines.filter(([left, top, right, bottom]) => bottom - top > right - left);

/** What the engine makes of a line that stands alone, and at the end of a word. */
const STROKE = /^[|¦!lIiا1ا[\](){}/\\.,:;'‘’`´*_-]{1,3}$/u;
const STROKES = '[|¦!\\[\\]{}]+';
const AT_START = new RegExp(`^${STROKES}`, 'u');
const AT_END = new RegExp(`${STROKES}$`, 'u');
/** In points. */
const NARROW = 5;
const BESIDE = 4;
/** So much of a word is at one side of the line that it stands there. */
const MOST = 0.65;

/** Strokes that stand alone and below each other are a line that was too faint, or too broken, to be found. */
const ALONE = /^[|¦]$/u;
const LEAST = 3;
/** In points: how far one of them can be aside, and how far the next one is below. */
const ASIDE = 3;
const BELOW = 60;
function linesOfStrokes(page: RecognisedPage): Box[] {
  const strokes = page.lines
    .flatMap(({ words }) => words.filter(({ text }) => ALONE.test(text)))
    .map(({ box }) => box)
    .toSorted((one, other) => one[1] - other[1]);
  const runs: Box[][] = [];
  const middleOf = (box: Box | undefined) => ((box?.[0] ?? 0) + (box?.[2] ?? 0)) / 2;
  for (const box of strokes) {
    const run = runs.find((own) => {
      const last = own.at(-1);
      return (
        Math.abs(middleOf(last) - middleOf(box)) <= ASIDE && box[1] - (last?.[3] ?? 0) <= BELOW
      );
    });
    if (run === undefined) runs.push([box]);
    else run.push(box);
  }
  return runs
    .filter(({ length }) => length >= LEAST)
    .map((own) => {
      const x = own.reduce((sum, box) => sum + middleOf(box), 0) / own.length;
      return [x - 0.5, own[0]?.[1] ?? 0, x + 0.5, own.at(-1)?.[3] ?? 0];
    });
}

function besideLines(word: RecognisedWord, upright: readonly Box[]): RecognisedWord[] {
  const [left, top, right, bottom] = word.box;
  const middle = (top + bottom) / 2;
  const near = upright
    .filter((rule) => rule[1] <= middle && rule[3] >= middle)
    .map((rule) => (rule[0] + rule[2]) / 2)
    .filter((x) => x > left - BESIDE && x < right + BESIDE);
  let own = word;
  for (const x of near) {
    const isIn = x > left - 1 && x < right + 1;
    if (isIn && right - left <= NARROW && STROKE.test(own.text)) return [];
    own = trimmed(own, x);
    if (own.text === '') return [];
    const [from, , to] = own.box;
    if (x <= from || x >= to) continue;
    const share = (x - from) / (to - from);
    if (share >= MOST) own = { ...own, box: [from, own.box[1], x - 0.5, own.box[3]] };
    else if (share <= 1 - MOST) own = { ...own, box: [x + 0.5, own.box[1], to, own.box[3]] };
    else {
      const parts = own.text.split(/[|¦]/u);
      const [one, other, ...more] = own.direction === 'rtl' ? parts.toReversed() : parts;
      if (one === undefined || other === undefined || more.length > 0) continue;
      return [
        { ...own, text: one, box: [from, own.box[1], x - 0.5, own.box[3]] as const },
        { ...own, text: other, box: [x + 0.5, own.box[1], to, own.box[3]] as const },
      ].filter(({ text }) => text !== '');
    }
  }
  return [own];
}

/** Without the signs for the line at the end where the line is. */
function trimmed(word: RecognisedWord, x: number): RecognisedWord {
  const [left, top, right, bottom] = word.box;
  const isAtLeft = x - left < right - x;
  const isAtStart = isAtLeft === (word.direction === 'ltr');
  const text = word.text.replace(isAtStart ? AT_START : AT_END, '');
  if (text === word.text) return word;
  const box: Box = isAtLeft
    ? [Math.min(Math.max(left, x + 0.5), right - 1), top, right, bottom]
    : [left, top, Math.max(Math.min(right, x - 0.5), left + 1), bottom];
  return { ...word, text, box };
}

const DASH = /^[—–-]$/u;
/** In lines: how many must be free above and below it. */
const FREE = 4;
/** In points. Words as wide as this, one after the other, are a line of text and no name of a column. */
const TEXT = 90;
const NEXT = 9;

/**
 * Specks between two columns are read as dashes. Where a figure follows and nothing else stands above or below,
 * not even a name, they are no column. A dash below a name says that there is nothing, and stays.
 */
export function withoutLooseDashes(page: RecognisedPage): RecognisedPage {
  const all = page.lines.flatMap((line) => line.words);
  const others = all.filter(({ text }) => !DASH.test(text));
  if (others.length === all.length) return page;
  const heights = heightsOf(others);
  // Between lines that are drawn it stands in a column of its own.
  const upright = uprightOf(page);
  const isBetween = ({ box }: RecognisedWord) =>
    upright.some(([, top, , bottom]) => top < box[3] && bottom > box[1]);
  const loose = new Set(
    all.filter((word) => DASH.test(word.text) && !isBetween(word) && isLoose(word, heights)),
  );
  if (loose.size === 0) return page;
  const lines = page.lines.flatMap((line): RecognisedLine[] => {
    const own = line.words.filter((word) => !loose.has(word));
    return own.length === 0 ? [] : [{ ...line, words: own }];
  });
  return { ...page, lines };
}

/** The words at each height of the page, from above, and each from the left. */
export function heightsOf(words: readonly RecognisedWord[]): RecognisedWord[][] {
  const out: RecognisedWord[][] = [];
  for (const word of words.toSorted((one, other) => one.box[3] - other.box[3])) {
    const last = out.at(-1);
    if (last !== undefined && word.box[3] - (last[0]?.box[3] ?? 0) < BESIDE) last.push(word);
    else out.push([word]);
  }
  return out.map((own) => own.toSorted((one, other) => one.box[0] - other.box[0]));
}

function isLoose({ box }: RecognisedWord, heights: readonly RecognisedWord[][]): boolean {
  const [x, y] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  const at = heights.findIndex((own) => own.some((one) => one.box[1] <= y && one.box[3] >= y));
  const own = heights[at] ?? [];
  const next = own.find((one) => one.box[0] > x);
  if (next === undefined || !/^\P{L}*\p{Nd}\P{L}*$/u.test(next.text)) return false;
  if (!own.some((one) => one.box[2] < x)) return false;
  let free = 0;
  for (const side of [heights.slice(0, at).toReversed(), heights.slice(at + 1)])
    for (const line of side) {
      const crossing = line.findIndex((one) => one.box[0] < box[2] && one.box[2] > box[0]);
      if (crossing < 0) free++;
      else if (widthAround(line, crossing) >= TEXT) break;
      else return false;
    }
  return free >= FREE;
}

/** How wide the words are that follow each other closely around one of them. */
function widthAround(line: readonly RecognisedWord[], at: number): number {
  let [from, to] = [at, at];
  const left = (nth: number) => line[nth]?.box[0] ?? Infinity;
  const right = (nth: number) => line[nth]?.box[2] ?? -Infinity;
  while (from > 0 && left(from) - right(from - 1) < NEXT) from--;
  while (to < line.length - 1 && left(to + 1) - right(to) < NEXT) to++;
  return right(to) - left(from);
}
