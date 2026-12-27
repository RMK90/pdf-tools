import { bodyText, idPhotoWords } from '@pdf-tools/i18n';
import { findDocument, idPhotoCountries } from '@pdf-tools/tools';
import { describe, expect, test } from 'vitest';
import { idPhotoFigures, neverOnIdPhotos } from './id-photo-rules.ts';
import { photoLink, photoTables } from './id-photos.ts';
import { contentOf, listedTools, onwardPages, pages, siteLocales } from './site.ts';

const idPhotoPages = pages.filter(({ variant }) => variant?.idPhoto !== undefined);

test('the seventeen pages, each in the languages that ask for it', () => {
  const languages = (id: string) =>
    idPhotoPages.filter((page) => page.variant?.id === id).map(({ locale }) => locale);
  expect(languages('id-photo').sort()).toEqual([...siteLocales].sort());
  expect(languages('us-visa').sort()).toEqual([...siteLocales].sort());
  expect(languages('dv-lottery').sort()).toEqual(['ar', 'en']);
  expect(languages('photo-signature')).toEqual(['en']);
  for (const page of idPhotoPages)
    expect(Object.keys(page.alternates).sort(), page.path).toEqual(
      languages(page.variant?.id ?? '').sort(),
    );
});

describe.each(siteLocales)('ID photos in %s', (locale) => {
  const own = idPhotoPages.filter((page) => page.locale === locale);

  test('nothing says that an office takes the photo, or that the tool judges it', () => {
    const texts = [
      ...own.map((page) => {
        const { title, description } = contentOf(page);
        return [title, description, bodyText(contentOf(page))].join('\n');
      }),
      JSON.stringify(idPhotoWords[locale]),
    ];
    const found = texts.flatMap((text) => neverOnIdPhotos[locale].exec(text)?.[0] ?? []);
    expect(found).toEqual([]);
  });

  test('every figure is one that an authority stands behind, or a size that people choose', () => {
    const allowed = idPhotoFigures(locale);
    const unknown = own.flatMap((page) => {
      const { title, h1, description } = contentOf(page);
      const text = [title, h1, description, bodyText(contentOf(page))].join('\n');
      return (text.match(/\d+(?:[.,\u202F]\d+)*/g) ?? [])
        .filter((figure) => !allowed.has(figure))
        .map((figure) => `${page.id}: ${figure}`);
    });
    expect(unknown).toEqual([]);
  });

  test('the main page has a card on the home page, and others follow the result', () => {
    const main = own.find(({ variant }) => variant?.id === 'id-photo');
    expect(listedTools(locale).map(({ page }) => page)).toContain(main);
    for (const page of own)
      expect(Object.keys(onwardPages(page))).toEqual(['resize-image', 'convert-image']);
  });

  test('the tables have every country, those that people search first, and open the tool', () => {
    const { byCountry, other } = photoTables(locale);
    expect(byCountry).toHaveLength(idPhotoCountries.length);
    expect(other.length).toBeGreaterThan(2);
    const links = [
      ...byCountry.flatMap(({ passport, idCard, visa }) => [...passport, ...idCard, ...visa]),
      ...other.map(({ size }) => size),
    ];
    for (const { href, text } of links) {
      const [, country = '', document = ''] = photoLink.exec(href) ?? [];
      expect(findDocument(country, document), href).toBeDefined();
      expect(text).toMatch(/\d/);
    }
  });

  test('a size says which document it is for, unless its column does', () => {
    const { byCountry } = photoTables(locale);
    const { documents } = idPhotoWords[locale];
    const visas = byCountry.find(({ id }) => id === 'US')?.visa ?? [];
    expect(visas.map(({ name }) => name)).toEqual([
      undefined,
      documents['visa-online'],
      documents['dv-lottery'],
    ]);
  });

  test('a size that only sellers name is marked in the tables', () => {
    const { byCountry } = photoTables(locale);
    const at = (id: string) => byCountry.find((row) => row.id === id);
    expect(at('GB')?.passport[0]?.isRule).toBe(true);
    expect(at('AF')?.passport[0]?.isRule).toBe(false);
  });
});
