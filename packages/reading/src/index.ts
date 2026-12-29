import { clustersOf, type Cluster } from './clusters.ts';
import type { Box, Letter } from './letter.ts';
import { columnsFrom, isMostlyRtl, isRtlLine, rowsOf, type Row } from './lines.ts';
import { inReadingOrder } from './order.ts';
import { asArabic, evidenceIn, isArabic } from './script.ts';

export type { Box, Letter } from './letter.ts';
export * from './blocks.ts';
export type { Direction } from './direction.ts';
export * from './recognised.ts';

/**
 * Text in the order in which it is read, from where the letters stand (SPECS.md 6.4). It knows nothing
 * of PDF files. What it can and cannot do is in docs/tools/pdf-to-text.md.
 */
export interface Word {
  readonly text: string;
  /** Around its letters, on the page as it shows. */
  readonly box: Box;
}

export interface TextLine {
  readonly isRtl: boolean;
  /** More than one if there is much room between them, as in a row of a table. In reading order. */
  readonly cells: readonly (readonly Word[])[];
}

export interface PageText {
  readonly lines: readonly TextLine[];
}

export const readPage = (letters: readonly Letter[]): PageText =>
  readPages([letters])[0] ?? { lines: [] };

/** The pages of one file. Its language decides about letters that a single line leaves open. */
export function readPages(pages: Iterable<readonly Letter[]>): PageText[] {
  const read = Array.from(pages, (letters) => ({ lines: linesOf(letters) }));
  return withLettersOfLanguage(read);
}

/** Lines end with a line break, and the cells of a row have a tab between them. */
export const textOf = ({ lines }: PageText): string => lines.map(lineText).join('\n');

const lineText = ({ cells }: TextLine): string =>
  cells.map((words) => words.map(({ text }) => text).join(' ')).join('\t');

function linesOf(letters: readonly Letter[]): TextLine[] {
  // Upright text first, then every other direction by itself.
  const turns = new Map<number, Letter[]>([[0, []]]);
  for (const letter of letters) {
    const same = turns.get(letter.turn);
    if (same === undefined) turns.set(letter.turn, [letter]);
    else same.push(letter);
  }
  return [...turns].flatMap(([turn, own]) => {
    const rows = rowsOf(clustersOf(own));
    return linesOfBlock(rows, isMostlyRtl(rows), turn);
  });
}

function linesOfBlock(rows: readonly Row[], isRtl: boolean, turn: number): TextLine[] {
  const lines: TextLine[] = [];
  for (let at = 0; at < rows.length;) {
    const columns = columnsFrom(rows.slice(at));
    if (columns === undefined) {
      const cells = (rows[at] ?? []).map((part) =>
        wordsOf(inReadingOrder(part, isRtlLine(part, isRtl)), turn),
      );
      lines.push({ isRtl, cells: isRtl ? cells.reverse() : cells });
      at++;
      continue;
    }
    const { left, right, count } = columns;
    for (const side of isRtl ? [right, left] : [left, right])
      lines.push(...linesOfBlock(side, isRtl, turn));
    at += count;
  }
  return lines;
}

function wordsOf(line: readonly Cluster[], turn: number): Word[] {
  const words: Word[] = [];
  let letters: Cluster[] = [];
  const end = () => {
    if (letters.length === 0) return;
    const text = letters.map((letter) => letter.text).join('');
    words.push({ text, box: boxAround(letters, turn) });
    letters = [];
  };
  for (const cluster of line) {
    if (cluster.text === ' ') end();
    else letters.push(cluster);
  }
  end();
  return words;
}

function boxAround(letters: readonly Cluster[], turn: number): Box {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const own of letters) {
    [left, top] = [Math.min(left, own.left), Math.min(top, own.top)];
    [right, bottom] = [Math.max(right, own.right), Math.max(bottom, own.bottom)];
  }
  if (turn === 0) return [left, top, right, bottom];
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const corners = [left, right].flatMap((x) =>
    [top, bottom].map((y) => [x * cos - y * sin, x * sin + y * cos] as const),
  );
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Each line is judged by itself first, since a file can hold text in Arabic and in Urdu. */
function withLettersOfLanguage(pages: readonly PageText[]): PageText[] {
  const counted = pages.map(({ lines }) => lines.map((line) => evidenceIn(lineText(line))));
  const all = { arabic: 0, other: 0 };
  for (const { arabic, other } of counted.flat()) {
    all.arabic += arabic;
    all.other += other;
  }
  const isArabicFile = isArabic(all, 1) ?? false;
  return pages.map(({ lines }, page) => ({
    lines: lines.map((line, at) => {
      const evidence = counted[page]?.[at] ?? { arabic: 0, other: 0 };
      if (!(isArabic(evidence, 3) ?? isArabicFile)) return line;
      const cells = line.cells.map((words) =>
        words.map((word) => ({ ...word, text: asArabic(word.text) })),
      );
      return { ...line, cells };
    }),
  }));
}
