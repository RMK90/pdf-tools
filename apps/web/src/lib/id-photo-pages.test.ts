import { bodyText, idPhotoWords } from '@pdf-tools/i18n';
import { countriesInList, findDocument, idPhotoCountries } from '@pdf-tools/tools';
import { describe, expect, test } from 'vitest';
import { idPhotoFigures, neverOnIdPhotos } from './id-photo-rules.ts';
import { photoLink, photoTables } from './id-photos.ts';
import { contentOf, listedTools, onwardPages, pages, siteLocales, toolPage } from './site.ts';

const idPhotoPages = pages.filter(({ variant }) => variant?.idPhoto !== undefined);
const sizesPages = pages.filter(({ tablesOf }) => tablesOf !== undefined);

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

test('every language has the page of sizes, and it knows the others', () => {
  expect(sizesPages.map(({ locale }) => locale).sort()).toEqual([...siteLocales].sort());
  for (const { path, alternates, indexable } of sizesPages) {
    expect(Object.keys(alternates).sort(), path).toEqual([...siteLocales].sort());
    expect(indexable).toBe(true);
  }
});

describe.each(siteLocales)('ID photos in %s', (locale) => {
  const own = idPhotoPages.filter((page) => page.locale === locale);
  const sizesPage = toolPage('crop-image/photo-sizes', locale);
  const written = [...own, sizesPage];

  test('the number of countries comes from the data', () => {
    const count = String(countriesInList);
    expect(contentOf(sizesPage).description).toContain(count);
    const texts = written.flatMap((page) => [
      contentOf(page).description,
      bodyText(contentOf(page)),
    ]);
    expect(texts.filter((text) => text.includes('{countries}'))).toEqual([]);
  });

  test('every other page for a photo leads to the page of sizes in its text', () => {
    const missing = own
      .filter(({ variant }) => variant?.id !== 'id-photo')
      .filter((page) => {
        const { details, faq } = contentOf(page);
        return (
          details?.next.variant !== 'photo-sizes' &&
          !faq.some(({ next }) => next?.tool === sizesPage.id)
        );
      });
    expect(missing.map(({ id }) => id)).toEqual([]);
  });

  test('nothing says that an office takes the photo, or that the tool judges it', () => {
    const texts = [
      ...written.map((page) => {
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
    const unknown = written.flatMap((page) => {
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
    const { searched, others, other } = photoTables(locale);
    const byCountry = [...searched, ...others];
    expect(searched.length).toBeGreaterThan(3);
    expect(byCountry).toHaveLength(idPhotoCountries.length);
    expect(other.length).toBeGreaterThan(2);
    const links = [
      ...byCountry.flatMap(({ passport, idCard, visa }) => [...passport, ...idCard, ...visa]),
      ...other.map(({ size }) => size),
    ];
    for (const { href, text } of links) {
      const [path, fragment = ''] = href.split('#');
      expect(path).toBe(encodeURI(toolPage('crop-image/id-photo', locale).path));
      const [, country = '', document = ''] = photoLink.exec(`#${fragment}`) ?? [];
      expect(findDocument(country, document), href).toBeDefined();
      expect(text).toMatch(/\d/);
    }
  });

  test('a size says which document it is for, unless its column does', () => {
    const byCountry = rowsOf(locale);
    const { documents } = idPhotoWords[locale];
    const visas = byCountry.find(({ id }) => id === 'US')?.visa ?? [];
    expect(visas.map(({ name }) => name)).toEqual([
      undefined,
      documents['visa-online'],
      documents['dv-lottery'],
    ]);
  });

  test('each grade has its mark, and what it means says it', () => {
    const at = (id: string) => rowsOf(locale).find((row) => row.id === id);
    expect(at('GB')?.passport[0]?.mark).toBe('');
    expect(at('AU')?.passport[0]?.mark).toBe('†');
    expect(at('AF')?.passport[0]?.mark).toBe('*');
    const { grades } = idPhotoWords[locale].tables;
    expect(grades.B.startsWith('† ')).toBe(true);
    expect(grades.C.startsWith('* ')).toBe(true);
  });

  test('several sizes of a document stand in one cell, joined by "or"', () => {
    const [cell, ...rest] = rowsOf(locale).find(({ id }) => id === 'LT')?.passport ?? [];
    expect(rest).toEqual([]);
    const or = new Intl.ListFormat(locale, { type: 'disjunction' }).format(['A', 'B']);
    expect(cell?.text).toContain(or.replace(/^.*A|B.*$/g, ''));
    expect(cell?.text.match(/×/g)).toHaveLength(2);
    expect(cell?.also).toHaveLength(2);
  });
});

function rowsOf(locale: (typeof siteLocales)[number]) {
  const { searched, others } = photoTables(locale);
  return [...searched, ...others];
}
