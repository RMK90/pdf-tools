import { expect, test } from 'vitest';
import { arabicLines, shape, visualGlyphs } from './arabic.ts';

test('shapes letters by their neighbours', () => {
  // Beh in initial, medial and final position, then alone.
  expect(shape('ببب ب')).toEqual(['\uFE91', '\uFE92', '\uFE90', ' ', '\uFE8F']);
});

test('letters that join on one side only break the word', () => {
  // Dal does not join to the letter after it.
  expect(shape('بدب')).toEqual(['\uFE91', '\uFEAA', '\uFE8F']);
});

test('lam and alef become one glyph', () => {
  expect(shape('لا')).toEqual(['\uFEFB']);
  expect(shape('بلا')).toEqual(['\uFE91', '\uFEFC']);
});

test('marks do not break joining', () => {
  expect(shape('بَب')).toEqual(['\uFE91', '\u064E', '\uFE90']);
});

test('right-to-left lines are drawn from the last run to the first', () => {
  const runs = [
    { text: 'بد ', dir: 'rtl' },
    { text: '12', dir: 'ltr' },
  ] as const;
  expect(visualGlyphs({ base: 'rtl', runs }).join('')).toBe('12 \uFEAA\uFE91');
});

test('the lines cover letters, lam-alef, marks, both digit sets and Latin', () => {
  const all = arabicLines.map((line) => line.source).join('\n');
  for (const pattern of [/لا/, /\u064E/, /\d/, /[٠-٩]/, /[A-Za-z]/]) expect(all).toMatch(pattern);
});
