import { expect, test } from 'vitest';
import { characterErrorRate, countErrors } from './cer.ts';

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

test('counts edits between words', () => {
  expect(countErrors('one two  three\n', 'one tow three')).toEqual({
    characters: 13,
    characterErrors: 2,
    words: 3,
    wordErrors: 1,
  });
});

test('line breaks, spacing and the way accents are stored do not count as errors', () => {
  const composed = 'caf\u00E9 \u0622\r\nb';
  const decomposed = 'cafe\u0301  \u0627\u0653 b ';
  expect(countErrors(composed, decomposed)).toMatchObject({ characterErrors: 0, wordErrors: 0 });
});

test('invisible direction marks do not count as errors', () => {
  expect(countErrors('رقم 12', '\u200Fرقم \u206612\u2069')?.characterErrors).toBe(0);
});

test('gives up on texts that would take minutes to compare', () => {
  expect(countErrors('a'.repeat(100_000), 'b'.repeat(100_000))).toBeUndefined();
});
