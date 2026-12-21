import { expect, test } from 'vitest';
import { characterErrorRate } from './cer.ts';

test.each([
  ['كتاب', 'كتاب', 0],
  ['كتاب', 'كتب', 0.25],
  ['ab', 'ba', 1],
  ['abcd', '', 1],
  ['ab', 'abab', 1],
  ['', '', 0],
])('%j read as %j has an error rate of %d', (expected, actual, rate) => {
  expect(characterErrorRate(expected, actual)).toBe(rate);
});

test('counts edits against the length of the expected text', () => {
  expect(characterErrorRate('kitten', 'sitting')).toBe(3 / 6);
});
