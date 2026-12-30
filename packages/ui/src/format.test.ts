import { expect, test } from 'vitest';
import { formatBytes, formatSaving } from './format.ts';

test('a saving is a whole percentage, in the words of the language and with Western digits', () => {
  expect(formatSaving('en', 1000, 250)).toBe('75%');
  // With left-to-right marks, as the engine writes it.
  expect(formatSaving('ar', 1000, 250)).toBe('75\u200e%\u200e');
});

test('a saving rounds down, so that a small change never reads as none or as all', () => {
  expect(formatSaving('en', 1000, 999)).toBe('0.1%');
  expect(formatSaving('en', 1000, 1)).toBe('99%');
});

test('sizes use the unit words of the catalogue, in Arabic «ميجابايت»', () => {
  expect(formatBytes('en', 2_500_000)).toBe('2.5 MB');
  expect(formatBytes('en', 16_000)).toBe('16 KB');
  expect(formatBytes('ar', 2_500_000)).toBe('2.5 ميجابايت');
  expect(formatBytes('ar', 16_000)).toBe('16 كيلوبايت');
});

test('a few bytes are counted, and never read as nothing', () => {
  const shown = (['en', 'ar', 'es', 'pt', 'fr', 'de', 'it'] as const).map((locale) =>
    formatBytes(locale, 21),
  );
  expect(shown).toEqual([
    '21 bytes',
    '21 بايت',
    '21 bytes',
    '21 bytes',
    '21 octets',
    '21 Byte',
    '21 byte',
  ]);
});
