import { describe, expect, test } from 'vitest';
import { buildPages } from './pages.ts';
import { tool } from './test-fixtures.ts';

const variants = [{ id: 'v', slugs: { en: 'small', ar: 'صغير' }, options: {} }];
const hidden = tool({ id: 'hidden', slugs: { en: 'hidden', ar: 'مخفي' }, noindex: true, variants });
const pages = buildPages([tool({ variants }), hidden], ['en', 'ar']);

describe('buildPages', () => {
  test('creates home, tool, variant and legal pages in every locale', () => {
    expect(pages.map((page) => page.path)).toEqual([
      '/en/',
      '/ar/',
      '/en/merge-pdf/',
      '/ar/دمج-الملفات/',
      '/en/merge-pdf/small/',
      '/ar/دمج-الملفات/صغير/',
      '/en/hidden/',
      '/ar/مخفي/',
      '/en/hidden/small/',
      '/ar/مخفي/صغير/',
      '/en/privacy/',
      '/ar/سياسة-الخصوصية/',
      '/en/terms/',
      '/ar/شروط-الاستخدام/',
      '/en/about/',
      '/ar/عن-الموقع/',
    ]);
  });

  test('a page of tables stands beside the page it belongs to, and is no page of a tool', () => {
    const [variant] = variants;
    if (variant === undefined) throw new Error('No variant');
    const tables = { id: 'sizes', slugs: { en: 'sizes', ar: 'مقاسات' } };
    const all = buildPages([tool({ variants: [{ ...variant, tables }] })], ['en', 'ar']);
    const found = all.filter(({ id }) => id === 'merge/sizes');
    expect(found.map(({ path }) => path)).toEqual([
      '/en/merge-pdf/sizes/',
      '/ar/دمج-الملفات/مقاسات/',
    ]);
    expect(found[0]).toMatchObject({ indexable: true, tablesOf: { id: 'v' } });
    expect(found[0]).not.toHaveProperty('tool');
  });

  test('links each page to the same page in every locale, itself included', () => {
    for (const path of ['/en/merge-pdf/small/', '/ar/دمج-الملفات/صغير/']) {
      expect(pages.find((page) => page.path === path)?.alternates).toEqual({
        en: '/en/merge-pdf/small/',
        ar: '/ar/دمج-الملفات/صغير/',
      });
    }
  });

  test('marks pages of a noindex tool, variants included, as not indexable', () => {
    const ids = pages.filter((page) => !page.indexable).map((page) => page.id);
    expect(ids).toEqual(['hidden', 'hidden', 'hidden/v', 'hidden/v']);
  });

  test('legal pages can be found by search engines, and belong to no tool', () => {
    const legal = pages.filter((page) => page.legal !== undefined);
    expect(legal.map(({ id, legal: which }) => [id, which])).toEqual([
      ['privacy', 'privacy'],
      ['privacy', 'privacy'],
      ['terms', 'terms'],
      ['terms', 'terms'],
      ['about', 'about'],
      ['about', 'about'],
    ]);
    expect(legal.every(({ indexable, tool: owner }) => indexable && owner === undefined)).toBe(
      true,
    );
  });

  test('a tool in some languages alone has no page in the others, and no link there', () => {
    const own = tool({ id: 'own', slugs: { en: 'own' } });
    const other = tool({ related: ['own'], variants });
    const all = buildPages([other, own], ['en', 'ar']);
    expect(all.filter(({ id }) => id === 'own').map(({ path }) => path)).toEqual(['/en/own/']);
    const related = (locale: string) =>
      all
        .filter((page) => page.locale === locale && page.tool?.id === 'merge')
        .map((page) => page.tool);
    expect(related('en').map((one) => one?.related)).toEqual([['own'], ['own']]);
    expect(related('ar').map((one) => one?.related)).toEqual([[], []]);
    // The same object on the page of the tool and on those for an exact need.
    expect(new Set(related('ar')).size).toBe(1);
  });

  test('builds only the requested locales', () => {
    const [home, ...rest] = buildPages([tool()], ['ar']);
    expect(home?.alternates).toEqual({ ar: '/ar/' });
    expect(rest).toHaveLength(4);
  });
});
