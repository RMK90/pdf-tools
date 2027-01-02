import { expect, test } from 'vitest';
import { guides, publishedGuides } from './guides.ts';
import { buildPages } from './pages.ts';
import { tools } from './registry.ts';
import type { GuideDefinition } from './types.ts';

const all = ['en', 'ar', 'de'] as const;
const pathsOf = (list: readonly GuideDefinition[]) =>
  buildPages(tools, all, list)
    .filter(({ guide, isGuideList }) => guide !== undefined || isGuideList === true)
    .map(({ path }) => path);

test('a guide has a page under the list of guides, in the languages that have it', () => {
  expect(pathsOf(guides)).toEqual([
    '/en/guides/',
    '/ar/أدلة/',
    '/en/guides/what-metadata-does-a-pdf-have/',
    '/ar/أدلة/ما-هي-البيانات-الوصفية-لملف-pdf/',
    '/en/guides/why-arabic-copied-from-pdf-is-wrong/',
    '/ar/أدلة/لماذا-تظهر-الحروف-العربية-مقلوبة-عند-النسخ-من-pdf/',
    '/en/guides/how-we-test/',
    '/ar/أدلة/كيف-نختبر/',
  ]);
});

test('without a guide there is no list of them', () => {
  expect(pathsOf([])).toEqual([]);
  expect(buildPages(tools, all).some(({ isGuideList }) => isGuideList)).toBe(false);
});

test('a guide for staging only is not on the public site', () => {
  const [guide] = guides;
  if (guide === undefined) throw new Error('No guide');
  const waiting = [{ ...guide, stagingOnly: true as const }];
  expect(publishedGuides(waiting, 'production')).toEqual([]);
  expect(publishedGuides(waiting, 'staging')).toEqual(waiting);
});

test('the first guide is on the public site, and the others wait', () => {
  expect(publishedGuides(guides, 'production').map(({ id }) => id)).toEqual(['pdf-metadata']);
});

test('each guide belongs to tools that there are, and says when it was checked', () => {
  const known = tools.map(({ id }) => id);
  for (const { tools: own, checked } of guides) {
    expect(own.length).toBeGreaterThan(0);
    expect(own.filter((id) => !known.includes(id))).toEqual([]);
    expect(checked).toMatch(/^\d{4}-\d\d-\d\d$/);
  }
});
