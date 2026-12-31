import { describe, expect, test } from 'vitest';
import { checkCatalogues, checkContent } from './check.ts';
import type { Details, PageContent } from './content/types.ts';

const arabicForms = {
  zero: 'أ',
  one: 'ب',
  two: 'ت',
  few: '{count} ث',
  many: '{count} ج',
  other: '{count} ح',
};
const pages = { one: '{count} page', other: '{count} pages' };

describe('checkCatalogues', () => {
  test('accepts matching catalogues', () => {
    const en = { hi: 'Hi {name}', n: pages };
    const ar = { hi: 'مرحبا {name}', n: arabicForms };
    expect(checkCatalogues({ en, ar }, 'en')).toEqual([]);
  });

  test.each([
    ['missing key', { a: 'A', b: 'B' }, { a: 'أ' }, /ar: missing key "b"/],
    ['extra key', { a: 'A' }, { a: 'أ', b: 'ب' }, /ar: extra key "b"/],
    ['placeholder missing', { a: '{x}' }, { a: 'أ' }, /ar: "a".*placeholder/],
    ['placeholder renamed', { a: '{x}' }, { a: '{y}' }, /ar: "a".*placeholder/],
    ['blank text', { a: 'A' }, { a: ' ' }, /ar: "a" is blank/],
    [
      'plural category missing',
      { n: pages },
      { n: { ...arabicForms, few: undefined } },
      /ar: "n".*few/,
    ],
    [
      'plural category not used by the locale',
      { n: { ...pages, few: '{count}' } },
      { n: arabicForms },
      /en: "n".*few/,
    ],
    ['plural against plain text', { n: pages }, { n: '{count}' }, /ar: "n".*plural/],
    [
      'placeholder missing from one plural form',
      { n: { one: '{count} {x}', other: '{count} {x}' } },
      { n: { zero: '{x}', one: '{x}', two: '{x}', few: '{x}', many: 'ج', other: '{count} {x}' } },
      /ar: "n".*many.*x/,
    ],
  ])('reports: %s', (_name, en, ar, expected) => {
    const problems = checkCatalogues({ en, ar } as never, 'en');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(expected);
  });
});

describe('checkContent', () => {
  const page = {
    title: 'T',
    description: 'D',
    h1: 'H',
    intro: 'I',
    howTo: ['One'],
    faq: [{ question: 'Q', answer: 'A' }],
    goodToKnow: ['F'],
  };
  const both = { en: page, ar: page };
  const label = { start: 'S', working: 'W', done: 'D', options: {} };
  const labels = { en: label, ar: label };
  const name = { en: 'N', ar: 'N' };
  const summary = { en: 'S', ar: 'S' };
  const keywords = { en: ['K'], ar: ['K', 'L'] };
  const locales = ['en', 'ar'];

  test('accepts complete content, with steps and questions empty on variants', () => {
    const short = { ...page, howTo: [], faq: [], goodToKnow: [] };
    const content = {
      t: { page: both, labels, name, summary, keywords, variants: { v: { en: short, ar: short } } },
    };
    expect(checkContent(content, locales)).toEqual([]);
  });

  test('a tool that is written in one language alone needs no text in the others', () => {
    const own = {
      page: { en: page },
      labels: { en: label },
      name: { en: 'N' },
      summary: { en: 'S' },
      keywords: { en: ['K'] },
      variants: {},
    };
    expect(checkContent({ t: own }, locales)).not.toEqual([]);
    expect(checkContent({ t: { ...own, only: ['en'] } }, locales)).toEqual([]);
    // Its own language is checked all the same.
    const blank = { ...own, summary: { en: ' ' }, only: ['en'] };
    expect(checkContent({ t: blank }, locales)).toEqual(['t (en): "summary" is missing or blank']);
  });

  test('reports a sentence of a tool that a language lacks', () => {
    const says = (ar: object) => ({ en: { ...label, says: { a: 'A {x}', b: 'B' } }, ar });
    const problems = (ar: object) =>
      checkContent(
        { t: { page: both, name, summary, keywords, variants: {}, labels: says(ar) as never } },
        locales,
      );
    expect(problems({ ...label, says: { a: 'أ {x}', b: 'ب' } })).toEqual([]);
    expect(problems({ ...label, says: { a: 'أ' } })).toHaveLength(2);
    expect(problems(label)).toHaveLength(2);
  });

  test('reports a sentence about scans that a language lacks', () => {
    const scans = (ar: object) => ({ en: { ...label, scans: { a: 'A' } }, ar }) as never;
    const problems = (ar: object) =>
      checkContent(
        { t: { page: both, name, summary, keywords, variants: {}, labels: scans(ar) } },
        locales,
      );
    expect(problems({ ...label, scans: { a: 'أ' } })).toEqual([]);
    expect(problems(label)).toHaveLength(1);
  });

  test('reports a summary that is missing or blank in a locale', () => {
    const content = {
      t: { page: both, labels, name, keywords, variants: {}, summary: { en: 'S', ar: ' ' } },
    };
    expect(checkContent(content, locales)).toEqual(['t (ar): "summary" is missing or blank']);
  });

  test('reports a name that is missing or blank in a locale', () => {
    const content = {
      t: { page: both, labels, summary, keywords, variants: {}, name: { en: ' ', ar: 'N' } },
    };
    expect(checkContent(content, locales)).toEqual(['t (en): "name" is missing or blank']);
  });

  test.each([[undefined], [[]], [['K', ' ']]])('reports keywords that are %j', (ar) => {
    const wrong = { en: ['K'], ar } as never;
    const content = { t: { page: both, labels, name, summary, keywords: wrong, variants: {} } };
    expect(checkContent(content, locales)).toEqual(['t (ar): "keywords" are missing or blank']);
  });

  test('reports a missing locale', () => {
    expect(
      checkContent(
        { t: { page: { en: page }, labels, name, summary, keywords, variants: {} } },
        locales,
      ),
    ).toEqual(['t (ar): content is missing']);
  });

  test.each(['title', 'description', 'h1', 'intro', 'howTo', 'faq', 'goodToKnow'])(
    'reports a missing %s on a tool page',
    (field) => {
      const ar = { ...page, [field]: undefined } as never;
      const problems = checkContent(
        { t: { page: { en: page, ar }, labels, name, summary, keywords, variants: {} } },
        locales,
      );
      expect(problems.join()).toContain(`t (ar): "${field}"`);
    },
  );

  test('reports blank steps and answers', () => {
    const ar = { ...page, howTo: [' '], faq: [{ question: 'Q', answer: '' }] };
    expect(
      checkContent(
        { t: { page: { en: page, ar }, labels, name, summary, keywords, variants: {} } },
        locales,
      ),
    ).toHaveLength(2);
  });

  test('reports facts that are blank, missing or fewer in a locale', () => {
    const details = {
      heading: 'H',
      note: 'N',
      items: [{ name: 'A', text: 'B' }],
      next: { text: 'More: {page}', variant: 'x' },
    };
    const problemsOf = (ar: PageContent, english: Details = details) =>
      checkContent(
        {
          t: {
            page: both,
            labels,
            name,
            summary,
            keywords,
            variants: { v: { en: { ...page, details: english }, ar } },
          },
        },
        locales,
      );
    expect(problemsOf({ ...page, details })).toEqual([]);
    for (const wrong of [
      undefined,
      { ...details, note: ' ' },
      { ...details, items: [] },
      { ...details, items: [{ name: 'A', text: '' }] },
      { ...details, next: { text: 'More: {page}' } },
      { ...details, next: { text: 'More', variant: 'x' } },
    ]) {
      const ar = wrong === undefined ? page : { ...page, details: wrong };
      expect(problemsOf(ar).join()).toMatch(/t\/v \(ar\): "details"/);
    }
    // Facts of its own countries can be more or fewer, but never none.
    const local = { ...details, isLocal: true } as const;
    const two = { ...details, items: [...details.items, { name: 'C', text: 'D' }] };
    expect(problemsOf({ ...page, details: two }).join()).toContain('"details"');
    expect(problemsOf({ ...page, details: two }, local)).toEqual([]);
    expect(problemsOf({ ...page, details: { ...details, items: [] } }, local)).not.toEqual([]);
  });

  test('reports a different number of steps between locales, also on variants', () => {
    const ar = { ...page, howTo: [] };
    const content = {
      t: { page: both, labels, name, summary, keywords, variants: { v: { en: page, ar } } },
    };
    expect(checkContent(content, locales).join()).toMatch(/t\/v \(ar\): "howTo"/);
  });

  test('a link of the questions is missed, unless its page is in some languages alone', () => {
    const faq = [{ question: 'Q', answer: 'A', next: { text: 'See {page}.', tool: 't/v' } }];
    const problemsOf = (variant: Readonly<Record<string, PageContent>>) =>
      checkContent(
        {
          t: {
            page: { en: { ...page, faq }, ar: page },
            labels,
            name,
            summary,
            keywords,
            variants: { v: variant },
          },
        },
        locales,
      );
    expect(problemsOf(both)).toEqual(['t (ar): "faq" leads to other tools than in the reference']);
    expect(problemsOf({ en: page })).toEqual([]);
  });

  test.each(['start', 'working', 'done'])('reports a blank "%s" label', (field) => {
    const ar = { ...label, [field]: ' ' };
    const content = {
      t: { page: both, labels: { en: label, ar }, name, summary, keywords, variants: {} },
    };
    expect(checkContent(content, locales)).toEqual([
      `t (ar): label "${field}" is missing or blank`,
    ]);
  });
});
