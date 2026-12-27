import { expect, test } from 'vitest';
import { capitalised, languageList } from './languages.ts';

test('names the languages of a site, the own one first', () => {
  expect(languageList('en', ['en', 'ar'])).toBe('English and Arabic');
  expect(languageList('ar', ['en', 'ar'])).toBe('العربية والإنجليزية');
  expect(languageList('en', ['en'])).toBe('English');
});

test('a line starts with a capital where there are any', () => {
  expect(capitalised('en', 'español e inglés')).toBe('Español e inglés');
  expect(capitalised('ar', 'العربية')).toBe('العربية');
});
