import { guideContent, guideWords, type GuideText } from '@pdf-tools/i18n';
import { guides } from '@pdf-tools/tools';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { pages } from './site.ts';
import { writingRules } from './writing-rules.ts';

const rows = guides.flatMap(({ id }) =>
  (['en', 'ar'] as const).map((locale) => ({ id, locale, text: guideContent[id]?.[locale] })),
);
const linesOf = ({ intro, table, sections }: GuideText) => [
  intro,
  table.caption,
  ...table.head,
  ...table.rows.flat(),
  ...sections.flatMap(({ heading, body }) => [heading, ...body.flat(2)]),
];
const wordsIn = (lines: readonly string[]) =>
  lines.join(' ').match(/[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

describe.each(rows)('$id in $locale', ({ locale, text }) => {
  if (text === undefined) throw new Error('No text');
  const lines = linesOf(text);
  const { banned, verdicts, ads, limits } = writingRules[locale];

  test('is as long as a guide is', () => {
    expect(wordsIn(lines)).toBeGreaterThanOrEqual(600);
    expect(wordsIn(lines)).toBeLessThanOrEqual(900);
  });

  test('gives no verdict on a file, praises nothing and names no body', () => {
    const shown = [...lines, text.title, text.h1, text.description];
    expect(
      shown.filter((line) => verdicts.test(line) || banned.test(line) || ads.test(line)),
    ).toEqual([]);
    expect(shown.join(' ')).not.toMatch(/FAO|IRS|USCIS|UNICEF|الفاو|\.gov/i);
  });

  test('speaks of viruses under one heading alone', () => {
    const about = text.sections.filter(({ heading, body }) =>
      /virus|فيروس/i.test([heading, ...body.flat(2)].join(' ')),
    );
    expect(about).toHaveLength(1);
    expect(/virus|فيروس/i.test([text.title, text.h1, text.intro].join(' '))).toBe(false);
  });

  test('has a head of the right length', () => {
    expect(Array.from(text.title).length).toBeLessThanOrEqual(limits.title);
    expect(Array.from(text.description).length).toBeLessThanOrEqual(limits.description[1]);
    expect(Array.from(text.description).length).toBeGreaterThanOrEqual(limits.description[0]);
  });
});

test('a guide says the same in both languages: the same parts, tools and figures', () => {
  const shapeOf = ({ table, sections }: GuideText) => ({
    counts: table.rows.map(([, count]) => count),
    sections: sections.map(({ body, next }) => [next?.tool, body.map((part) => typeof part)]),
  });
  for (const { id } of guides)
    expect(shapeOf(guideContent[id]?.ar as GuideText)).toEqual(
      shapeOf(guideContent[id]?.en as GuideText),
    );
});

/** The figures are those of the count that we made ourselves, and of nothing else. */
test('the table of the first guide is that of docs/tools/inspect.md', () => {
  const doc = readFileSync(new URL('../../../../docs/tools/inspect.md', import.meta.url), 'utf8');
  const counted = [...doc.matchAll(/^\| (?:[^|]+) \| (\d+) \|$/gm)].map(([, count]) => count);
  const shown = guideContent['pdf-metadata']?.en.table.rows.map(([, count]) => count);
  expect(counted.length).toBeGreaterThan(10);
  expect(shown).toEqual(counted);
});

test('the list of guides and each guide have pages in the languages that have the text', () => {
  const found = pages.filter(({ guide, isGuideList }) => guide ?? isGuideList);
  expect(found.map(({ locale }) => locale)).toEqual(['en', 'ar', 'en', 'ar']);
  expect(Object.keys(guideWords)).toEqual(['en', 'ar']);
});
