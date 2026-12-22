import { expect, test } from 'vitest';
import { formatSaving } from './format.ts';

test('a saving is a whole percentage, in the words of the language and with Western digits', () => {
  expect(formatSaving('en', 1000, 250)).toBe('75%');
  // With left-to-right marks, as the engine writes it.
  expect(formatSaving('ar', 1000, 250)).toBe('75\u200e%\u200e');
});

test('a saving rounds down, so that a small change never reads as none or as all', () => {
  expect(formatSaving('en', 1000, 999)).toBe('0.1%');
  expect(formatSaving('en', 1000, 1)).toBe('99%');
});
