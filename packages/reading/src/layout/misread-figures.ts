import type { RecognisedLine, RecognisedPage, RecognisedWord } from '../recognised.ts';

/**
 * Text recognition takes 1 for l, and 0 for O, where no word around them tells it better. In a table the cells
 * beside such a one tell: "Ql" above Q2 and Q3 is Q1. Only what stands in a cell by itself is changed, never
 * running text, and only where the others leave no doubt (docs/tools/scan-to-excel.md, "Misread signs").
 */
export function withFiguresOfColumns(page: RecognisedPage): RecognisedPage {
  const cells = page.lines.flatMap(cellsOf);
  const changed = new Map<RecognisedWord, string>();
  for (const cell of cells)
    for (const [nth, word] of cell.words.entries()) {
      const text = asFigures(word.text);
      if (text === undefined) continue;
      const others = (some: readonly Cell[]) =>
        some
          .flatMap((one) => (one.words.length === cell.words.length ? [one.words[nth]] : []))
          .flatMap((one) => (one === undefined ? [] : [one.text]));
      const below = nearest(cell, cells);
      const beside = cells.filter((one) => one !== cell && isInRow(one, cell));
      if (
        isCodeAmong(text, word.text, others(below)) ||
        isCodeAmong(text, word.text, others(beside))
      )
        changed.set(word, text);
      else if (cell.words.length === 1 && isNumberAmong(text, word.text, others(below)))
        changed.set(word, text);
    }
  for (const [word, text] of firstOfSeries(page)) changed.set(word, text);
  if (changed.size === 0) return page;
  const lines = page.lines.map((line) => ({
    ...line,
    words: line.words.map((word) => ({ ...word, text: changed.get(word) ?? word.text })),
  }));
  return { ...page, lines };
}

/**
 * What 1 and 0 are taken for. An S is no 5 here: on scans it was an 8 three times of four, and a number that was
 * made of it looks right.
 */
const DIGITS: Readonly<Record<string, string>> = { l: '1', I: '1', i: '1', O: '0', o: '0' };
const LIKE = '[lIiOo]';
/** Letters of a code, and then digits or what is like them. */
const CODE = new RegExp(`^(\\p{L}{0,3}?)((?:\\d|${LIKE})+)$`, 'u');
const NUMBER = /^[-+−–(]?\d+(?:[.,]\d+)*\)?%?$/u;

/** The word with digits for every sign that is like one, but for the letters of a code. Undefined if none is. */
function asFigures(text: string): string | undefined {
  const signs = (own: string) => Array.from(own, (sign) => DIGITS[sign] ?? sign).join('');
  const number = signs(text);
  if (NUMBER.test(number) && number !== text) return number;
  const [, letters = '', rest = ''] = CODE.exec(text) ?? [];
  const code = `${letters}${signs(rest)}`;
  return letters !== '' && code !== text ? code : undefined;
}

/** Cells of a row can be lines of their own, as the recogniser gives them. */
const ROW = 0.5;
const isInRow = (one: Level, other: Level) =>
  Math.abs(one.baseline - other.baseline) < Math.min(one.height, other.height) * ROW;

interface Level {
  readonly height: number;
  readonly baseline: number;
}

/**
 * "Qf Q2 Q3" begins with Q1, whatever the 1 was taken for, and also where the cells stand so close that
 * they look like one: nothing else goes on with 2 and 3.
 */
function firstOfSeries({ lines }: RecognisedPage): [RecognisedWord, string][] {
  const words = lines.flatMap((line) =>
    line.words.map((word) => ({
      word,
      baseline: line.baseline,
      height: word.box[3] - word.box[1],
    })),
  );
  return words
    .filter(({ word }) => /^\p{L}2$/u.test(word.text))
    .flatMap((second): [RecognisedWord, string][] => {
      const row = words
        .filter((one) => isInRow(one, second))
        .toSorted((one, other) => one.word.box[0] - other.word.box[0])
        .map(({ word }) => word);
      const at = row.indexOf(second.word);
      const letter = second.word.text.slice(0, -1);
      if (row.some(({ text }) => text === `${letter}1`)) return [];
      // From the right to the left on an Arabic page.
      for (const step of [1, -1]) {
        const first = row[at - step];
        if (first === undefined || row[at + step]?.text !== `${letter}3`) continue;
        const signs = Array.from(first.text);
        if (signs.length === 2 && signs[0] === letter && !/\d/.test(signs[1] ?? ''))
          return [[first, `${letter}1`]];
      }
      return [];
    });
}

interface Cell {
  readonly words: readonly RecognisedWord[];
  readonly left: number;
  readonly right: number;
  readonly height: number;
  readonly baseline: number;
}
/** Words with less room between them than this share of their height are one cell. */
const APART = 1.1;
/** Of more words a cell is a text. */
const FEW = 3;

function cellsOf(line: RecognisedLine): Cell[] {
  const words = line.words.toSorted((one, other) => one.box[0] - other.box[0]);
  const height = Math.max(...words.map(({ box }) => box[3] - box[1]));
  const parts: RecognisedWord[][] = [];
  for (const word of words) {
    const last = parts.at(-1)?.at(-1);
    if (last !== undefined && word.box[0] - last.box[2] < height * APART) parts.at(-1)?.push(word);
    else parts.push([word]);
  }
  return parts
    .filter(({ length }) => length <= FEW)
    .map((own) => ({
      ...{ words: own, height, baseline: line.baseline },
      left: own[0]?.box[0] ?? 0,
      right: own.at(-1)?.box[2] ?? 0,
    }));
}

/** So many of a column are asked, and so many rows apart they stand at most. */
const ASKED = 8;
const ROWS = 12;
const ALIGNED = 0.7;

/** The cells above and below, the nearest first. */
function nearest(cell: Cell, all: readonly Cell[]): Cell[] {
  const isBelow = (one: Cell) =>
    [
      one.left - cell.left,
      one.right - cell.right,
      (one.left + one.right - cell.left - cell.right) / 2,
    ].some((off) => Math.abs(off) < cell.height * ALIGNED);
  const away = (one: Cell) => Math.abs(one.baseline - cell.baseline);
  return all
    .filter((one) => !isInRow(one, cell) && away(one) < cell.height * ROWS * 2 && isBelow(one))
    .toSorted((one, other) => away(one) - away(other))
    .slice(0, ASKED);
}

/** Two others with the same letters and as many digits, and none of them is this one already. */
function isCodeAmong(text: string, was: string, others: readonly string[]): boolean {
  const [, letters = '', digits = ''] = /^(\p{L}+)(\d+)$/u.exec(text) ?? [];
  if (letters === '' || others.includes(text)) return false;
  const alike = others.filter((one) => {
    const [, own, count = ''] = /^(\p{L}+)(\d+)$/u.exec(one) ?? [];
    return own === letters && count.length === digits.length;
  });
  return alike.length > 1 && alike.length * 2 > others.length && !others.includes(was);
}

/** How many figures stand behind the last sign of a number. */
const endOf = (text: string) => /[.,](\d+)\D*$/u.exec(text)?.[1]?.length ?? 0;
const MOST = 0.75;
const LEAST = 3;
/** Nearly all others are numbers, and it has a digit itself: "SO" can be a word everywhere. */
function isNumberAmong(text: string, was: string, others: readonly string[]): boolean {
  if (!NUMBER.test(text) || !/\d/.test(was)) return false;
  // No number begins with 0 and another digit: this was 15.81 on a scan, and more than its "o" was wrong.
  if (/^\D*0\d/.test(text)) return false;
  // One letter behind a number is that of a note, or a unit.
  if (/\d\p{L}$/u.test(was)) return false;
  const numbers = others.filter((one) => NUMBER.test(one));
  // Where two signs were misread, more is wrong.
  const changed = Array.from(text).filter((sign, at) => sign !== was[at]);
  if (changed.length > 1) return false;
  // Of a number that lost its point nobody would see that it is wrong.
  const alike = numbers.filter((one) => endOf(one) === endOf(text));
  return numbers.length >= LEAST && alike.length >= others.length * MOST;
}

/** A whole number so many times as large as the largest of its column. */
const LARGER = 2;
const valueOf = (text: string) => Number(text.replace(',', '.').replace(/[^\d.]/gu, ''));

/**
 * Whether a number seems to have lost its point: "231%" among 12.5%, 30.4% and 34.0%. It is larger than all of
 * them, and with a point where theirs is it is not. Nothing is changed, but somebody should look at the page.
 */
export function hasLostPoint(page: RecognisedPage): boolean {
  const cells = page.lines.flatMap(cellsOf).filter(({ words }) => words.length === 1);
  const textIn = ({ words }: Cell) => words[0]?.text ?? '';
  return cells.some((cell) => {
    const text = textIn(cell);
    if (!/^\D*\d{3,6}\D*$/u.test(text) || !NUMBER.test(text)) return false;
    const others = nearest(cell, cells)
      .map(textIn)
      .filter((one) => NUMBER.test(one));
    const withPoint = others.filter((one) => /^\D*\d+[.,]\d{1,2}\D*$/u.test(one));
    const places = endOf(withPoint[0] ?? '');
    if (withPoint.length < LEAST || withPoint.length < others.length * MOST) return false;
    if (withPoint.some((one) => endOf(one) !== places)) return false;
    const largest = Math.max(...withPoint.map(valueOf));
    const own = valueOf(text);
    return own > largest * LARGER && own / 10 ** places <= largest * LARGER;
  });
}
