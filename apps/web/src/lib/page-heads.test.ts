import { createTranslator, legalContent, type Locale } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { contentOf, pages, siteLocales } from './site.ts';

/** What search engines show of a page, see docs/KEYWORDS.md. The title comes before " | <name>". */
function headOf(page: (typeof pages)[number]) {
  const t = createTranslator(page.locale);
  if (page.id === 'home') return { title: t('home.pageTitle'), description: t('home.description') };
  return page.legal === undefined ? contentOf(page) : legalContent[page.legal][page.locale];
}
const lengthOf = (text: string) => Array.from(text).length;
const inLocale = (locale: Locale) => pages.filter((page) => page.locale === locale);

describe.each(siteLocales)('in %s', (locale) => {
  test('every title is short enough to be shown whole', () => {
    const tooLong = inLocale(locale)
      .map((page) => headOf(page).title)
      .filter((title) => lengthOf(title) > 60);
    expect(tooLong).toEqual([]);
  });

  test.each(['title', 'description'] as const)('no two pages share a %s', (field) => {
    const texts = inLocale(locale).map((page) => headOf(page)[field]);
    expect(texts.filter((text, at) => texts.indexOf(text) !== at)).toEqual([]);
  });

  test('every description fills its place in the results and is not cut off', () => {
    const wrong = inLocale(locale)
      .filter((page) => page.legal === undefined)
      .map((page) => [page.id, lengthOf(headOf(page).description)] as const)
      .filter(([, length]) => length < 120 || length > 155);
    expect(wrong).toEqual([]);
  });
});

/** Owner decision D-076: the interface has one form, and people type others. */
test('Arabic pages for a size use both forms of its unit', () => {
  const sized = pages.filter(
    ({ locale, variant }) => locale === 'ar' && /^\d+[km]b$/.test(variant?.id ?? ''),
  );
  expect(sized.length).toBeGreaterThan(10);
  for (const page of sized) {
    const { title, h1, intro, howTo } = contentOf(page);
    const isKilo = page.variant?.id.endsWith('kb') === true;
    const [typed, full] = isKilo ? ['كيلو بايت', 'كيلوبايت'] : ['ميجا ', 'ميجابايت'];
    expect(title, page.path).toContain(typed);
    expect(intro, page.path).toContain(typed.trim());
    expect([h1, ...howTo].join(' '), page.path).toContain(full);
  }
});

test('Arabic pages say the name of the format once as people pronounce it', () => {
  const ids = ['merge', 'split', 'delete-pages', 'sign', 'fill-form', 'page-numbers'];
  for (const page of pages.filter(({ id, locale }) => locale === 'ar' && ids.includes(id))) {
    expect(contentOf(page).intro.split('بي دي اف'), page.path).toHaveLength(2);
  }
});
