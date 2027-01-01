import type { Box } from '../letter.ts';
import type { RecognisedLine, RecognisedPage, RecognisedWord } from '../recognised.ts';
import { isFigure } from './figures.ts';
import { heightsOf, uprightOf } from './words-by-lines.ts';

/**
 * Dots that lead from the name of a row to its figures fill the room between two columns, and are read as part
 * of the name, or as letters. They go where two figures or more follow, or a line that is drawn: a table of
 * contents, whose names have the number of a page alone, stays what it is (docs/tools/scan-to-excel.md,
 * "Without lines").
 */
export function withoutLeaders(page: RecognisedPage): RecognisedPage {
  const upright = uprightOf(page);
  /** What is left of a word: undefined if nothing is. */
  const changed = new Map<RecognisedWord, RecognisedWord | undefined>();
  for (const row of heightsOf(page.lines.flatMap(({ words }) => words))) {
    const rtl = row.filter(({ direction }) => direction === 'rtl').length;
    const words = rtl * 2 > row.length ? row.toReversed() : row;
    const at = words.findIndex((word) => nameBefore(word) !== undefined);
    const first = words[at];
    if (first === undefined) continue;
    const others = words.slice(at + 1).findIndex((word) => !isNoise(word));
    const after = others < 0 ? [] : words.slice(at + 1 + others);
    if (!leadsTo(first, after, upright)) continue;
    const name = nameBefore(first) ?? '';
    changed.set(first, name === '' ? undefined : { ...first, text: name, box: boxOf(first, name) });
    for (const word of words.slice(at + 1, at + 1 + others)) changed.set(word, undefined);
  }
  if (changed.size === 0) return page;
  const lines = page.lines.flatMap((line): RecognisedLine[] => {
    const own = line.words.flatMap((word) => {
      const now = changed.has(word) ? changed.get(word) : word;
      return now === undefined ? [] : [now];
    });
    return own.length === 0 ? [] : [{ ...line, words: own }];
  });
  return { ...page, lines };
}

/** Five signs at least, dots first, and then dots or what they are misread as. */
const LEADER = /[.·…]{3,}[.·…,:;ocieumatlLnr0]{2,}$/u;
const DOTS = 0.3;
/** Of 0 to 1. The recogniser does not believe in what it made of the dots. */
const NOISE = 0.15;
/** What it makes of them, and how wide that is for its height. */
const MISREAD = /^[.·…,:;0oOeEiIrRkKcCuUsSnmaL4]{2,}$/u;
const WIDE = 4;

const isNoise = (word: RecognisedWord) => word.confidence < NOISE || LEADER.test(word.text);

/** What stands before the dots, "" if there is nothing else, and undefined without any dots. */
function nameBefore({ text, confidence, box }: RecognisedWord): string | undefined {
  const leader = LEADER.exec(text)?.[0];
  if (leader !== undefined && leader.replace(/[^.·…]/gu, '').length >= leader.length * DOTS)
    return text.slice(0, text.length - leader.length);
  const isWide = box[2] - box[0] >= (box[3] - box[1]) * WIDE;
  return confidence < NOISE && isWide && MISREAD.test(text) ? '' : undefined;
}

/** The letters of a word share its box. Dots are narrower, so the name reaches a little further. */
const WIDER = 1.3;
function boxOf({ text, box, direction }: RecognisedWord, name: string): Box {
  const [left, top, right, bottom] = box;
  const width = Math.min(right - left, ((right - left) * name.length * WIDER) / text.length);
  return direction === 'rtl'
    ? [right - width, top, right, bottom]
    : [left, top, left + width, bottom];
}

const FIGURES = 2;
function leadsTo(
  { box }: RecognisedWord,
  after: readonly RecognisedWord[],
  upright: readonly Box[],
): boolean {
  if (after.filter(({ text }) => isFigure(text)).length >= FIGURES) return true;
  const [next] = after;
  if (next === undefined) return false;
  const y = (box[1] + box[3]) / 2;
  const [from, to] = [Math.min(box[2], next.box[2]) - 2, Math.max(box[0], next.box[0]) + 2];
  return upright.some((line) => line[0] >= from && line[2] <= to && line[1] <= y && line[3] >= y);
}
