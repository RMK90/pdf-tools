import { describe, expect, test } from 'vitest';
import { isOneColumn, type FoundLine } from './layout.ts';

const TEXT = 1;
/** Rows of a page of 1000 dots, each with its parts from the left, as "0-100" of its width. */
const page = (rows: readonly string[], kind = TEXT): FoundLine[] =>
  rows.flatMap((row, at) =>
    row.split('+').map((part) => {
      const [from = 0, to = 0] = part.split('-').map((share) => 10 * Number(share));
      return { box: [from, 60 * at, to, 60 * at + 40] as const, kind };
    }),
  );
const times = (count: number, row: string) => Array.from({ length: count }, () => row);

describe('isOneColumn', () => {
  test.each([
    ['whole lines, a heading and the ends of paragraphs', ['30-70', '0-100', '0-100', '60-100']],
    ['a speck beside a line', ['0-100', '0-2+7-100', '0-100']],
    ['the numbers of lines', times(6, '0-5+11-100')],
    [
      'verses between lines of prose',
      ['0-100', ...times(5, '0-47+53-100'), '0-100', '0-100', ...times(8, '0-48+53-97'), '0-100'],
    ],
  ])('%s: yes', (_name, rows) => {
    expect(isOneColumn(page(rows))).toBe(true);
  });

  test.each([
    ['two columns', times(20, '0-47+53-100')],
    ['two short columns', ['20-80', '0-100', ...times(6, '0-47+53-100')]],
    [
      'two columns with a wide heading in the middle',
      [...times(14, '0-47+53-100'), '0-100', ...times(14, '0-47+53-100')],
    ],
    ['the lines of a table', ['0-100', '0-20+40-60+80-100', '0-100', '0-20+40-60+80-100']],
    [
      'a list, where every other line is a few words',
      times(8, '0-70|80-95').flatMap((row) => row.split('|')),
    ],
    ['no text', []],
  ])('%s: no', (_name, rows) => {
    expect(isOneColumn(page(rows))).toBe(false);
  });

  test.each([
    ['text that runs up the margin', 7],
    ['an upright rule', 13],
  ])('%s: no', (_name, kind) => {
    const beside: FoundLine = { box: [0, 0, 5, 900], kind };
    expect(isOneColumn([...page(times(10, '10-100')), beside])).toBe(false);
  });
});
