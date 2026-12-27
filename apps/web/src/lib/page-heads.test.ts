import {
  catalogues,
  createTranslator,
  legalContent,
  legalContentWithAds,
  toolContent,
  type Locale,
} from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { contentOf, homeDescription, legalTextOf, pages, siteLocales } from './site.ts';
import { writingRules } from './writing-rules.ts';

/** What search engines show of a page, see docs/KEYWORDS.md. The title comes before " | <name>". */
function headOf(page: (typeof pages)[number]) {
  const t = createTranslator(page.locale);
  if (page.id === 'home') {
    return { title: t('home.pageTitle'), description: homeDescription(page.locale) };
  }
  return page.legal === undefined ? contentOf(page) : legalTextOf(page.legal, page.locale);
}
const lengthOf = (text: string) => Array.from(text).length;
const inLocale = (locale: Locale) => pages.filter((page) => page.locale === locale);

describe.each(siteLocales)('in %s', (locale) => {
  const { limits } = writingRules[locale];
  const [least, most] = limits.description;
  test('every title is short enough to be shown whole', () => {
    const tooLong = inLocale(locale)
      .map((page) => headOf(page).title)
      .filter((title) => lengthOf(title) > limits.title);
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
      .filter(([, length]) => length < least || length > most);
    expect(wrong).toEqual([]);
  });

  test('no two descriptions start with the same three words', () => {
    const openings = inLocale(locale).map((page) => openingOf(headOf(page).description));
    expect(openings.filter((opening, at) => openings.indexOf(opening) !== at)).toEqual([]);
  });
});

/** Without vowel marks and punctuation, which do not make another opening. */
const openingOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');

/** "The merging is done" instead of "merge": bureaucratic, and no answer to who does it. */
test('Arabic text uses direct verbs, on every page and in the tools', () => {
  const texts = [toolContent, legalContent, legalContentWithAds, catalogues].flatMap((all) =>
    textsIn(all, 'ar'),
  );
  expect(texts.length).toBeGreaterThan(1500);
  expect(texts.filter((text) => /(?<!\p{L})[وف]?[يت]تم(?!\p{L})/u.test(text))).toEqual([]);
});

/** Every text of a language, however deep it lies. */
function textsIn(source: unknown, locale: Locale, isInside = false): string[] {
  if (typeof source === 'string') return isInside ? [source] : [];
  if (typeof source !== 'object' || source === null) return [];
  return Object.entries(source).flatMap(([name, value]) => {
    if (!isInside && siteLocales.some((other) => other === name && other !== locale)) return [];
    return textsIn(value, locale, isInside || name === locale);
  });
}

test.each(siteLocales)('in %s, a page for a size does not promise what was measured', (locale) => {
  const { outcomes, typical } = writingRules[locale];
  const sized = inLocale(locale).filter(({ variant }) => /^\d+[km]b$/.test(variant?.id ?? ''));
  expect(sized.length).toBeGreaterThan(10);
  const promises = sized
    .flatMap((page) => contentOf(page).description.split(/(?<=\.)\s+/))
    .filter((sentence) => outcomes.test(sentence) && !typical.test(sentence));
  expect(promises).toEqual([]);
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
  const ids = ['split', 'delete-pages', 'sign', 'add-text', 'fill-form', 'page-numbers'];
  for (const page of pages.filter(({ id, locale }) => locale === 'ar' && ids.includes(id))) {
    expect(contentOf(page).intro.split('بي دي اف'), page.path).toHaveLength(2);
  }
});
