import type { RecognisedPage } from '@pdf-tools/reading';
import { describe, expect, test } from 'vitest';
import { betterLanguage } from './other-language.ts';

/** Pages as they were read: only their words count. */
const pagesOf = (...texts: readonly string[]) =>
  texts.map((text, page) => ({
    page,
    lines: text.split('\n').map((line) => ({
      words: line.split(' ').map((own) => ({ text: own, confidence: 0.9 })),
    })),
  })) as unknown as RecognisedPage[];

const german = 'Monat Umsatz Ergebnis Anteil\nJanuar 1.250,50 310,75\nFebruar 987,10\nMérz 23,1 %';

describe('the language that fits what was read', () => {
  test('is another one where the words of a table are those of that language', () => {
    expect(betterLanguage(pagesOf(german), ['en'])).toBe('de');
    expect(
      betterLanguage(pagesOf('Año Enero 12 Febrero 14 Marzo 9 Total\nPrecio de la vivienda'), [
        'en',
      ]),
    ).toBe('es');
    expect(
      betterLanguage(pagesOf('Les recettes de la commune pour les mois de janvier et de mars'), [
        'en',
      ]),
    ).toBe('fr');
  });

  test('is not named when it was chosen, as the first or the second', () => {
    expect(betterLanguage(pagesOf(german), ['de'])).toBeUndefined();
    expect(betterLanguage(pagesOf(german), ['en', 'de'])).toBeUndefined();
  });

  test('is not named for a few foreign words, a name or a quotation', () => {
    const english =
      'The report of the bank for the year was sent to all of its members, and they were asked for an answer.';
    expect(betterLanguage(pagesOf(english), ['en'])).toBeUndefined();
    expect(
      betterLanguage(pagesOf(`${english} Banque de France, Rue de la Paix, et des autres`), ['en']),
    ).toBeUndefined();
    expect(betterLanguage(pagesOf('Umsatz 12 14 15\nMonat 1 2 3'), ['en'])).toBeUndefined();
    expect(betterLanguage(pagesOf('12 14 15', ''), ['en'])).toBeUndefined();
  });

  test('is not named when two languages fit alike', () => {
    expect(
      betterLanguage(pagesOf('de a que se para como por sobre entre'), ['en']),
    ).toBeUndefined();
  });

  test('is one of other letters where the engine saw them on most pages', () => {
    const other = (page: number) =>
      ({ page, lines: [], nothing: 'other-letters' }) as unknown as RecognisedPage;
    expect(betterLanguage([other(0), other(1)], ['ar'])).toBe('other');
    expect(betterLanguage([other(0), ...pagesOf('كتاب', 'كتاب')], ['ar'])).toBeUndefined();
  });
});

test('a page in Latin letters that was read as Arabic is named, and an Arabic one with some is not', () => {
  const french = 'Les ventes de la société sont en baisse pour les mois de janvier et de février';
  const arabic = 'ارتفعت المبيعات في شهر يناير ثم انخفضت في شهر مارس بعد ذلك';
  expect(betterLanguage(pagesOf(french), ['ar'])).toBe('fr');
  expect(betterLanguage(pagesOf(`${arabic}\n${french}`), ['ar'])).toBeUndefined();
});
