import { expect, test } from 'vitest';
import { regionsOf } from './columns.ts';
import type { StyledLetter } from './page.ts';

const letters = (text: string, left: number, top: number): StyledLetter[] =>
  Array.from(text).map((letter, at) => ({
    text: letter,
    left: left + at * 10,
    right: left + at * 10 + 10,
    top,
    bottom: top + 10,
    baseline: top + 8,
    size: 10,
    turn: 0,
    isFirst: at === 0,
    isBold: false,
    isItalic: false,
    colour: undefined,
  }));
const textsOf = (all: readonly StyledLetter[], isRtl = false) =>
  regionsOf(all, [], isRtl).map(({ columns }) =>
    columns.map((column) => column.map(({ text }) => text).join('')),
  );

const rows = [0, 14, 28, 42];
const left = rows.flatMap((top, at) => letters('abcd'[at]?.repeat(20) ?? '', 0, top));
const right = rows.flatMap((top, at) => letters('efgh'[at]?.repeat(20) ?? '', 260, top));
const [one, two] = [left, right].map((side) => side.map(({ text }) => text).join(''));

test('finds two columns, and reads them from the right in Arabic', () => {
  expect(textsOf([...left, ...right])).toEqual([[one, two]]);
  expect(textsOf([...left, ...right], true)).toEqual([[two, one]]);
});

test('finds them when one begins with a short heading, and a line stands across above', () => {
  const across = letters('z'.repeat(46), 0, -40);
  const heading = letters('xy', 440, -14);
  expect(textsOf([...across, ...heading, ...left, ...right])).toEqual([
    ['z'.repeat(46)],
    [one, `xy${two ?? ''}`],
  ]);
});

test('takes the short cells of a table for no columns', () => {
  const cells = rows.flatMap((top) => [...letters('ab', 0, top), ...letters('cd', 200, top)]);
  expect(textsOf(cells)).toHaveLength(1);
  expect(textsOf(cells)[0]).toHaveLength(1);
});

test('finds columns whose lines do not stand at one height', () => {
  const column = (from: number, shift: number, sign: string) =>
    [0, 14, 28, 42, 56, 70].flatMap((top) => letters(sign.repeat(20), from, top + shift));
  const all = [...column(0, 0, 'a'), ...column(230, 5, 'b'), ...column(460, 9, 'c')];
  expect(textsOf(all)).toEqual([['a', 'b', 'c'].map((sign) => sign.repeat(120))]);
});
