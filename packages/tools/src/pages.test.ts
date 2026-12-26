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

  test('builds only the requested locales', () => {
    const [home, ...rest] = buildPages([tool()], ['ar']);
    expect(home?.alternates).toEqual({ ar: '/ar/' });
    expect(rest).toHaveLength(4);
  });
});
