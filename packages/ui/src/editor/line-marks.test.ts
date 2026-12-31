import { expect, test } from 'vitest';
import { markedParts } from './line-marks.ts';

const marked = (...from: Parameters<typeof markedParts>) =>
  markedParts(...from)
    .map(({ text, isMarked }) => (isMarked ? `[${text}]` : text))
    .join('');

test('marks every letter that the font lacks', () => {
  expect(marked('quiz at ż', { outcome: 'missing', letters: ['z', 'ż'] })).toBe('qui[z] at [ż]');
});

test('marks what has no room, and counts the spaces as the engine does', () => {
  expect(marked('  ab  cde', { outcome: 'too-long', fitting: 4 })).toBe('  ab  c[de]');
  expect(marked('ab cde', { outcome: 'too-long', fitting: 0 })).toBe('[ab] [cde]');
});

test('marks nothing while the engine has not answered, or if all is well', () => {
  expect(marked('ab', undefined)).toBe('ab');
  expect(marked('ab', { outcome: 'fits' })).toBe('ab');
  expect(markedParts('', undefined)).toEqual([]);
});
