import { expect, test } from 'vitest';
import { directionOf, wrapText } from './wrap.ts';

const wrap = (text: string, width: number) => wrapText(text, width, (line) => line.length);

test.each([
  ['one two three', 7, ['one two', 'three']],
  ['one two three', 100, ['one two three']],
  ['longword a', 4, ['longword', 'a']],
  ['a\nb\r\nc', 10, ['a', 'b', 'c']],
  ['a\n\nb', 10, ['a', '', 'b']],
  ['', 10, ['']],
])('%j in %d', (text, width, lines) => {
  expect(wrap(text, width)).toEqual(lines);
});

test.each([
  ['مرحبا hello', 'rtl'],
  ['hello مرحبا', 'ltr'],
  ['12 - مرحبا', 'rtl'],
  ['12', 'ltr'],
] as const)('%s begins %s', (text, direction) => {
  expect(directionOf(text)).toBe(direction);
});
