import { expect, test } from 'vitest';
import { countLine, documentLanguage, longDate } from './drawn.ts';
import { locales, type Locale } from './locales.ts';

const all = Object.keys(locales) as Locale[];

test('every language has its own words for the count of pages', () => {
  expect(countLine('en', 2, 9)).toBe('Page 2 of 9');
  expect(countLine('ar', 2, 9)).toBe('صفحة 2 من 9');
  // Portuguese says it in the words of Spanish.
  const own = all.filter((locale) => locale !== 'pt');
  expect(new Set(own.map((locale) => countLine(locale, 1, 9))).size).toBe(own.length);
  expect(countLine('pt', 2, 9)).toBe('Página 2 de 9');
});

test('dates have Western digits and our calendar in every language', () => {
  const date = new Date(2026, 11, 27);
  expect(longDate('en', date)).toBe('December 27, 2026');
  expect(longDate('ar', date)).toBe('27 ديسمبر 2026');
  for (const locale of all) {
    expect(longDate(locale, date)).toMatch(/27.*2026/);
    expect(longDate(locale, date)).not.toMatch(/[^\P{Nd}0-9]/u);
  }
});

test('a document that runs the other way gets a language that does', () => {
  expect(documentLanguage('ltr', 'en', ['en', 'ar'])).toBe('en');
  expect(documentLanguage('rtl', 'en', ['en', 'ar'])).toBe('ar');
  expect(documentLanguage('ltr', 'ar', ['en', 'ar'])).toBe('en');
  // Where the site has none for that direction, the words stay in its own language.
  expect(documentLanguage('rtl', 'en', ['en'])).toBe('en');
});
