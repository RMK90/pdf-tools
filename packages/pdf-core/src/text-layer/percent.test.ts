import { expect, test } from 'vitest';
import { widthOf } from './font.ts';
import { withPercent } from './percent.ts';

const word = { left: 100, end: 124, size: 12, isLeaning: false };
const parts = (text: string, letters: string, before: readonly string[] = ['\u0645\u0627\u0639']) =>
  withPercent({ ...word, text, letters, before: () => before });
const textOf = (part?: { readonly signs: readonly { readonly letter: string }[] }) =>
  part?.signs.map(({ letter }) => letter).join('');

test.each([
  ['12.5%', '%12.5'],
  ['7%', '%7'],
  ['١٢٫٥٪', '٪١٢٫٥'],
  // At the start of a line it is seen on the other side, but readers take it alike.
  ['100%', '100%'],
])('%s: first in the file, begins after its number, and has its middle first', (text, letters) => {
  const [sign, number, ...others] = parts(text, letters) ?? [];
  expect(others).toEqual([]);
  expect([textOf(number), textOf(sign)?.trim()]).toEqual([text.slice(0, -1), text.slice(-1)]);
  if (sign === undefined || number === undefined) throw new Error('Not in two parts');
  // Chrome sorts by where a part begins.
  expect(sign.from).toBeGreaterThan(number.from);
  // "pdf-to-text" sorts by the middle of a sign. The first digit is thin unless it is the last too.
  const [first] = number.signs;
  if (first === undefined) throw new Error('No digit');
  const all = number.signs.reduce((sum, one) => sum + widthOf(one), 0);
  const middle = number.from + ((number.to - number.from) * widthOf(first)) / all / 2;
  expect((sign.from + sign.to) / 2).toBeLessThan(middle);
  // Firefox takes a way back of a fifth of the height for a new piece of text.
  expect(sign.to - number.from).toBeLessThan(0.2 * 12);
  expect([number.from, number.to]).toEqual([100, 124]);
});

test('where Firefox turns nothing round, the sign comes after the number and has no width', () => {
  for (const before of [[], ['Koha']]) {
    const [only, ...others] = parts('12.5%', '%12.5', before) ?? [];
    expect(others).toEqual([]);
    expect(textOf(only)).toBe('12.5% ');
    expect(only?.signs[4]).toEqual({ letter: '%', width: 'none' });
  }
  // ٠ to ٩ are Arabic by themselves.
  expect(parts('٧٪', '٪٧', [])).toHaveLength(2);
});

test('where words lean, each stands in one part', () => {
  const leaning = { ...word, isLeaning: true, before: () => ['\u0645'] };
  expect(withPercent({ ...leaning, text: '12.5%', letters: '%12.5' })?.map(textOf)).toEqual([
    '12.5% ',
  ]);
  expect(withPercent({ ...leaning, text: '٧٪', letters: '٪٧' })).toBeUndefined();
});

test('signs beside it stay where they are seen', () => {
  expect(parts('(12.5%).', '.(%12.5)')?.map(textOf)).toEqual(['.(', '% ', '12.5', ') ']);
});

test.each(['2014', '2014.', '15/06/2026', '5%-7%', '%12.5', '1,234,567.5%', 'A5%'])(
  '%s is written as every other word',
  (text) => {
    expect(parts(text, Array.from(text).reverse().join(''))).toBeUndefined();
  },
);
