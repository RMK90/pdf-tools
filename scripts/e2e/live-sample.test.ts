import { locales, isLocale } from '@pdf-tools/i18n';
import { buildPages, tools } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { outsideSample, samplePaths } from '../../live/sample.ts';

const languages = Object.keys(locales).filter(isLocale);
const pages = buildPages(tools, languages);
const inSample = samplePaths(pages);
const sample = pages.filter(({ path }) => inSample.has(path));

test('the sample has every tool once and every language', () => {
  const own = sample.filter(({ tool }) => tool !== undefined).map(({ tool }) => tool?.id);
  expect([...own].sort()).toEqual(tools.map(({ id }) => id).sort());
  expect(new Set(sample.map(({ locale }) => locale))).toEqual(new Set(languages));
});

test('it leaves out the tests of other pages, and no others', () => {
  const left = outsideSample(pages);
  for (const { path } of pages) {
    expect(left.test(`webkit pages.spec.ts ${path} has the right language`), path).toBe(
      !inSample.has(path),
    );
  }
  expect(left.test('webkit isolation.spec.ts the shell cannot read the document')).toBe(false);
});
