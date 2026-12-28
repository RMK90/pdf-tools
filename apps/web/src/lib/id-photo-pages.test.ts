import { bodyText, idPhotoWords, locales } from '@pdf-tools/i18n';
import { countriesInList, findDocument, idPhotoCountries } from '@pdf-tools/tools';
import { describe, expect, test } from 'vitest';
import { idPhotoFigures, neverOnIdPhotos } from './id-photo-rules.ts';
import { photoLink, photoTables } from './id-photos.ts';
import { matches } from './search.ts';
import {
  contentOf,
  listedTools,
  onwardPages,
  pages,
  relatedPages,
  siteLocales,
  toolPage,
} from './site.ts';
import { writingRules } from './writing-rules.ts';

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
    expect(JSON.stringify(contentOf(sizesPage))).not.toContain(count);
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

  test('the page of sizes answers its search at once, and four or five questions', () => {
    const { title, description, intro, faq } = contentOf(sizesPage);
    const { limits } = writingRules[locale];
    expect(title.length).toBeLessThanOrEqual(limits.title);
    expect(description.length).toBeGreaterThanOrEqual(limits.description[0]);
    expect(description.length).toBeLessThanOrEqual(limits.description[1]);
    // The size of most countries and that of the United States, each with its pixels.
    for (const figure of ['35', '45', '413', '531', '600']) expect(intro).toContain(figure);
    expect(faq.length).toBeGreaterThanOrEqual(4);
    expect(faq.length).toBeLessThanOrEqual(5);
    const long = faq.filter(({ answer }) => answer.split(' ').length > limits.answerWords + 10);
    expect(long).toEqual([]);
    const asked = own.flatMap((page) => contentOf(page).faq.map(({ question }) => question));
    expect(faq.filter(({ question }) => asked.includes(question))).toEqual([]);
  });

  test('every size in a text runs from left to right, as in the tool and the tables', () => {
    const texts = written.map((page) => bodyText(contentOf(page))).join('\n');
    const isMarked = locales[locale].dir === 'rtl';
    expect(/\u206635 [×x] 45\u2069/.test(texts)).toBe(isMarked);
    if (isMarked) expect(texts).not.toMatch(/(?<![\u2066\d.,])\d[\d.,]* ?[×x*] ?\d/);
    // Search engines show these two, and need no marks for the direction.
    for (const page of written) {
      const { title, description } = contentOf(page);
      expect(title + description).not.toMatch(/[\u2066\u2069]/);
    }
  });

  test('a size that an authority stands behind links to its source, with the day', () => {
    const { source } = idPhotoWords[locale].tables;
    expect(source).toContain('{date}');
    const cells = rowsOf(locale).flatMap(({ passport, idCard, visa }) => [
      ...passport,
      ...idCard,
      ...visa,
    ]);
    for (const { mark, source: from, href } of cells) {
      expect(from === undefined, href).toBe(mark === '*');
      if (from === undefined) continue;
      expect(from.url).toMatch(/^https:\/\//);
      expect(from.text).toContain('2026');
    }
    expect(cells.some(({ source: from }) => from !== undefined)).toBe(true);
    expect(photoTables(locale).checked).toContain('2026');
  });

  test('a size in inches says its millimetres too', () => {
    const [cell] = rowsOf(locale).find(({ id }) => id === 'US')?.passport ?? [];
    expect(cell?.also[0]).toMatch(/51.*51.*5[.,]1.*600/);
  });

  test('a country is found by its name, its short name and its documents', () => {
    const { searched, others, other } = photoTables(locale);
    const all = [...searched, ...others];
    const found = (query: string) =>
      all.filter(({ search }) => matches(search, query)).map(({ id }) => id);
    for (const { id, name } of all) expect(found(name)).toContain(id);
    expect(found('usa').length + found('us').length).toBeGreaterThan(0);
    expect(found('zzz')).toEqual([]);
    for (const { country, document, search } of other)
      expect(matches(search, `${country} ${document}`)).toBe(true);
  });

  test('the tools for cropping and resizing lead to the page of sizes', () => {
    for (const id of ['crop-image', 'resize-image'])
      expect(relatedPages(toolPage(id, locale))).toContain(sizesPage);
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
