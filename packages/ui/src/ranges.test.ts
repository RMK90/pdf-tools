import { describe, expect, test } from 'vitest';
import { formatRanges, parseRanges, pagesIn } from './ranges.ts';

const ok = (text: string, count = 10) => {
  const result = parseRanges(text, count);
  if (!result.ok) throw new Error(`"${text}" was refused: ${result.error}`);
  return result.ranges;
};

describe('parseRanges', () => {
  test.each([
    ['5', [[5, 5]]],
    [
      '1-3, 5, 8-',
      [
        [1, 3],
        [5, 5],
        [8, 10],
      ],
    ],
    ['-3', [[1, 3]]],
    ['last', [[10, 10]]],
    ['LAST', [[10, 10]]],
    ['7-last', [[7, 10]]],
    [
      ' 2 - 4 ,6 ',
      [
        [2, 4],
        [6, 6],
      ],
    ],
    ['3-3', [[3, 3]]],
    // The order and repeats are kept: split makes one file per range, in this order.
    [
      '4-5, 1-2, 4',
      [
        [4, 5],
        [1, 2],
        [4, 4],
      ],
    ],
    // A comma at the end is easy to leave.
    [
      '1, 2,',
      [
        [1, 1],
        [2, 2],
      ],
    ],
  ])('"%s"', (text, expected) => {
    expect(ok(text)).toEqual(expected);
  });

  test('takes Arabic-Indic and Persian digits, the Arabic comma and other dashes', () => {
    expect(ok('١-٣، ٥، ٨-')).toEqual([
      [1, 3],
      [5, 5],
      [8, 10],
    ]);
    expect(ok('۱–۳، ۱۰')).toEqual([
      [1, 3],
      [10, 10],
    ]);
    expect(ok('2—4')).toEqual([[2, 4]]);
    expect(ok('\u200F٢\u200F-\u200F٤')).toEqual([[2, 4]]);
    expect(ok('الأخيرة')).toEqual([[10, 10]]);
    expect(ok('٣-الأخيرة')).toEqual([[3, 10]]);
  });

  test.each([
    ['', 'empty'],
    ['  ,  ', 'empty'],
    ['a', 'syntax'],
    ['1-2-3', 'syntax'],
    ['1.5', 'syntax'],
    ['-', 'syntax'],
    ['0', 'out-of-range'],
    ['11', 'out-of-range'],
    ['3-12', 'out-of-range'],
    ['5-2', 'reversed'],
  ])('refuses "%s" with %s', (text, error) => {
    expect(parseRanges(text, 10)).toMatchObject({ ok: false, error });
  });

  test('names the part that is wrong, as it was typed', () => {
    expect(parseRanges('1-3, 9-٢', 10)).toEqual({ ok: false, error: 'reversed', part: '9-٢' });
  });
});

describe('pagesIn and formatRanges', () => {
  test('pages are counted from 0, each once, in order', () => {
    expect(
      pagesIn([
        [4, 5],
        [1, 2],
        [4, 4],
      ]),
    ).toEqual([0, 1, 3, 4]);
  });

  test('writes the shortest list of ranges', () => {
    expect(formatRanges([0, 1, 2, 4, 7, 8, 9])).toBe('1-3, 5, 8-10');
    expect(formatRanges(new Set([9, 3, 2]))).toBe('3-4, 10');
    expect(formatRanges([])).toBe('');
  });

  test('what it writes reads back as the same pages', () => {
    const pages = [0, 2, 3, 4, 6, 9];
    expect(pagesIn(ok(formatRanges(pages)))).toEqual(pages);
  });
});
