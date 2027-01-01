import type { Cluster } from '../clusters.ts';
import type { Row } from '../lines.ts';
import { isFigure, medianOf, textOf } from './figures.ts';
import { freeTables } from './free-tables.ts';
import type { GridTable } from './grids.ts';
import { isInk, isRtlText } from './lines.ts';
import type { StyledLetter } from './parts.ts';
import { rowsOf } from './spaces.ts';

/**
 * Tables without lines in one column of a page that has two of text. The rules for a whole page take the lines
 * beside such a table for a column of it, or see none (docs/tools/scan-to-excel.md, "Without lines").
 */
export function tablesInColumns(clusters: readonly Cluster[]): GridTable[] {
  const rows = rowsOf(clusters).filter((row) => row.flat().some(isInk));
  const room = roomBetween(rows);
  if (room === undefined) return [];
  const { at, from, to } = room;
  const inside = rows.slice(from, to).flat(2);
  const sides = [inside.filter(({ left }) => left < at), inside.filter(({ left }) => left >= at)];
  if (!sides.every(isText)) return [];
  return sides.flatMap((own) =>
    freeTables(rowsOf(own), isRtlText(own, false))
      .map(({ table }) => table)
      .filter(({ rows: count, widths }) => count >= ROWS && widths.length >= COLUMNS),
  );
}

/** A table of three rows is chance more often than one of four. */
const ROWS = 4;
/** Two are a table of contents too often: names, and the page of each. */
const COLUMNS = 3;
/** Where in the text the room between two columns can stand, and how wide it is for the size of the letters. */
const FIRST = 0.3;
const LAST = 0.7;
const WIDE = 0.8;
/** Lines beside each other. */
const LINES = 10;

interface Room {
  readonly at: number;
  readonly from: number;
  readonly to: number;
}

/** The room that goes down the most lines without a word in it. */
function roomBetween(rows: readonly Row[]): Room | undefined {
  const ink = rows.map((row) => row.flat().filter(isInk));
  const all = ink.flat();
  const [left, right] = [
    all.reduce((least, one) => Math.min(least, one.left), Infinity),
    all.reduce((most, one) => Math.max(most, one.right), -Infinity),
  ];
  const half = ((medianOf(all.map(({ size }) => size)) ?? 0) * WIDE) / 2;
  let best: (Room & { readonly count: number }) | undefined;
  for (let at = left + (right - left) * FIRST; at <= left + (right - left) * LAST; at++) {
    let from = 0;
    for (let to = 0; to <= rows.length; to++) {
      const isCrossed =
        to === rows.length ||
        ink[to]?.some((one) => one.right > at - half && one.left < at + half) === true;
      if (!isCrossed) continue;
      const own = ink.slice(from, to);
      const count = own.filter(
        (row) => row.some((one) => one.left < at) && row.some((one) => one.left > at),
      ).length;
      if (count >= LINES && count > (best?.count ?? 0)) best = { at, from, to, count };
      from = to + 1;
    }
  }
  return best;
}

/** Shares of the width of a column, and of the letters of a line. */
const FULL = 0.8;
const WORDS = 4;
const SENTENCES = 5;

/** Which word of the recogniser a letter is of. */
const wordOf = ({ letter }: Cluster) => (letter as StyledLetter).read?.word;

/** A column of text has lines of words that go from one end of it to the other. */
function isText(clusters: readonly Cluster[]): boolean {
  const lines = rowsOf(clusters).map((row) => {
    const ink = row.flat().filter(isInk);
    return {
      words: new Set(ink.filter(({ text }) => /\p{L}/u.test(text)).map(wordOf)).size,
      isFigures: row.every((part) => isFigure(textOf(part))),
      left: Math.min(...ink.map(({ left }) => left)),
      right: Math.max(...ink.map(({ right }) => right)),
    };
  });
  const width =
    Math.max(...lines.map(({ right }) => right)) - Math.min(...lines.map(({ left }) => left));
  const full = lines.filter(
    ({ words, isFigures, left, right }) =>
      !isFigures && words >= WORDS && right - left >= width * FULL,
  );
  return full.length >= SENTENCES;
}
