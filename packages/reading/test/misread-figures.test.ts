import { describe, expect, test } from 'vitest';
import type { RecognisedLine, RecognisedPage } from '../src/index.ts';
import { hasLostPoint, withFiguresOfColumns } from '../src/layout/misread-figures.ts';

/** Signs that are read wrong in a table, and right by what stands beside them (docs/tools/scan-to-excel.md). */
type Cell = readonly [text: string, left: number];

/** Rows of cells, each a line of its own words. */
function pageOf(rows: readonly (readonly Cell[])[]): RecognisedPage {
  const lines = rows.map((cells, at): RecognisedLine => {
    const baseline = 100 + at * 16;
    const words = cells.flatMap(([text, left]) => {
      let along = left;
      return text.split(' ').map((word) => {
        const from = along;
        along += word.length * 5 + 3;
        return {
          ...{ text: word, direction: 'ltr' as const, confidence: 0.9 },
          box: [from, baseline - 8, from + word.length * 5, baseline] as const,
        };
      });
    });
    return {
      ...{ direction: 'ltr', baseline, words },
      box: [words[0]?.box[0] ?? 0, baseline - 8, words.at(-1)?.box[2] ?? 0, baseline],
    };
  });
  return {
    ...{ page: 0, width: 500, height: 700, slant: 0, direction: 'ltr', unread: 0 },
    lines,
  };
}
const read = (...rows: readonly (readonly Cell[])[]) =>
  withFiguresOfColumns(pageOf(rows)).lines.map(({ words }) =>
    words.map(({ text }) => text).join(' '),
  );

describe('a sign that was misread in a table', () => {
  test('is a figure where the others of its column say so', () => {
    expect(
      read(
        [
          ['Ql', 60],
          ['120.5', 200],
        ],
        [
          ['Q2', 60],
          ['98.1', 205],
        ],
        [
          ['Q3', 60],
          ['145.0', 200],
        ],
        [
          ['Q4', 60],
          ['111.8', 200],
        ],
      ),
    ).toEqual(['Q1 120.5', 'Q2 98.1', 'Q3 145.0', 'Q4 111.8']);
  });

  test('also in a row, as at the head of a table, and beside a year', () => {
    expect(
      read([
        ['Item', 60],
        ['QI', 200],
        ['Q2', 260],
        ['Q3', 320],
        ['Q4', 380],
      ]),
    ).toEqual(['Item Q1 Q2 Q3 Q4']);
    expect(read([['Ql 2025', 60]], [['Q2 2025', 60]], [['Q3 2025', 60]])[0]).toBe('Q1 2025');
  });

  test('is a digit in a column of numbers', () => {
    const column = (text: string) =>
      read(
        [
          ['Tin', 60],
          ['120', 200],
        ],
        [
          ['Zinc', 60],
          ['487', 200],
        ],
        [
          ['Lead', 60],
          [text, 200],
        ],
        [
          ['Iron', 60],
          ['312', 200],
        ],
        [
          ['Gold', 60],
          ['655', 200],
        ],
      )[2];
    expect(column('l04')).toBe('Lead 104');
    expect(column('4O7')).toBe('Lead 407');
    expect(column('S12')).toBe('Lead 512');
    // Not a word, nor a unit, nor a number with a note.
    expect(column('SOS')).toBe('Lead SOS');
    expect(column('nil')).toBe('Lead nil');
    expect(column('12B')).toBe('Lead 12B');
    // Of two that were misread, more can be wrong: this was 55722 on a scan.
    expect(column('ss7')).toBe('Lead ss7');
  });
});

test('a number that lost its point stays a text that anyone can see', () => {
  const rows = ['8.41', '8.42', '8.43', 'B44', '8.45'].map((text) => [[text, 200]] as const);
  expect(read(...rows)[3]).toBe('B44');
  const others = ['8.41', '8.42', '8.43', 'B.44', '8.45'].map((text) => [[text, 200]] as const);
  expect(read(...others)[3]).toBe('8.44');
});

describe('what stays as it was read', () => {
  test('running text, also in columns', () => {
    const text = ['In Ql the shop sold more', 'than in Q2 or Q3 of the', 'year before, and in Q4'];
    expect(read(...text.map((line) => [[line, 60] as const]))).toEqual(text);
  });

  test('a code that stands there already, or whose others are not alike', () => {
    expect(read([['Ql', 60]], [['Q1', 60]], [['Q2', 60]], [['Q3', 60]])[0]).toBe('Ql');
    expect(read([['Ql', 60]], [['A2', 60]], [['B3', 60]], [['Q4', 60]])[0]).toBe('Ql');
    expect(read([['Al', 60]], [['Cu', 60]], [['Fe', 60]], [['Al2', 60]])[0]).toBe('Al');
  });
});

test('a page with a number that seems to have lost its point is known', () => {
  const lost = (...texts: readonly string[]) =>
    hasLostPoint(pageOf(texts.map((text) => [[text, 200]] as const)));
  expect(lost('12.5%', '231%', '30.4%', '34.0%')).toBe(true);
  expect(lost('90,3', '96,2', '1100', '100,7')).toBe(true);
  // Whole numbers can stand among others, and those that are no larger than the rest say nothing.
  expect(lost('12.5%', '100%', '30.4%', '84.0%')).toBe(false);
  expect(lost('12.5', '0', '30.4', '34.0')).toBe(false);
  expect(lost('120', '2310', '304', '340')).toBe(false);
  expect(lost('12.5', '2310', '34')).toBe(false);
});
