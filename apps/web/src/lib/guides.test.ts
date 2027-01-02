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

const study = (name: string) =>
  readFileSync(new URL(`../../../../docs/${name}`, import.meta.url), 'utf8');

describe.each(rows)('$id in $locale', ({ id, locale, text }) => {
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
    expect(shown.join(' ')).not.toMatch(/\b(FAO|IRS|USCIS|UNICEF|WHO|WIPO)\b|\.gov/);
    expect(shown.join(' ')).not.toMatch(/الفاو|اليونيسف|منظمة الصحة|الويبو/);
  });

  test('speaks of viruses under one heading, if at all', () => {
    const about = text.sections.filter(({ heading, body }) =>
      /virus|فيروس/i.test([heading, ...body.flat(2)].join(' ')),
    );
    expect(about).toHaveLength(id === 'pdf-metadata' ? 1 : 0);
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
  const doc = study('tools/inspect.md');
  const counted = [...doc.matchAll(/^\| (?:[^|]+) \| (\d+) \|$/gm)].map(([, count]) => count);
  const shown = guideContent['pdf-metadata']?.en.table.rows.map(([, count]) => count);
  expect(counted.length).toBeGreaterThan(10);
  expect(shown).toEqual(counted);
});

describe('every figure of the guide on Arabic text', () => {
  const doc = study('studies/arabic-text.md');
  /** The numbers that stand in the first row with these words, without its name. */
  const rowOf = (text: string, start: RegExp) => {
    const row = text.split('\n').find((line) => start.test(line)) ?? '';
    return row.split('|').slice(2).join('|').match(/\d+/g) ?? [];
  };
  const tools = doc.slice(doc.indexOf('## The tool in three readers'));
  const words = tools.slice(tools.indexOf('**The public files**'));
  const numbers = words.slice(words.indexOf('**Numbers and signs**'));
  const printed = study('studies/arabic-printed.md');

  test('the table has the files with each kind of fault', () => {
    const kinds = [
      /Pairs swapped/,
      /Wrong or missing entries/,
      /\*\*Order/,
      /No table/,
      /Letters apart/,
    ];
    const counted = kinds.map((kind) => rowOf(doc, new RegExp(`^\\| .*${kind.source}`)).at(-1));
    for (const locale of ['en', 'ar'] as const)
      expect(guideContent['arabic-text']?.[locale].table.rows.map(([, count]) => count)).toEqual(
        counted,
      );
  });

  test('no figure in its text is from anywhere else', () => {
    const [wordsLeast, wordsMost] = /paragraph of (\d+) to (\d+) words/.exec(doc)?.slice(1) ?? [];
    const [stretched] = /(\d+) times on the page/.exec(doc)?.slice(1) ?? [];
    const [rightBefore, rightAfter] =
      /from (\d+) to all (\d+) words in Chrome/.exec(printed)?.slice(1) ?? [];
    const [unread] = /none, (\d+) unreadable/.exec(words)?.slice(1) ?? [];
    const apart = rowOf(words, /^\| WIPO 909 \|/).slice(0, 2);
    const counted = [
      ...rowOf(words, /^\| \*\*Mean\*\*/),
      ...rowOf(numbers, /^\| \*\*All\*\*/),
      ...apart,
      ...[wordsLeast, wordsMost, stretched, rightBefore, rightAfter, unread],
    ];
    expect(counted).toHaveLength(6 + 7 + 2 + 6);
    expect(counted.filter((figure) => figure === undefined)).toEqual([]);
    const kinds = ['7', '4', '9'];
    for (const locale of ['en', 'ar'] as const) {
      const { intro, table, sections } = guideContent['arabic-text']?.[locale] as GuideText;
      const said = [intro, table.caption, ...sections.flatMap(({ body }) => body.flat(2))]
        .join(' ')
        .match(/\d+/g);
      expect([...new Set(said)].sort()).toEqual([...new Set([...counted, ...kinds])].sort());
    }
  });
});

/** Every number in a guide, as the two languages write it. */
const figuresOf = ({ title, description, intro, table, sections }: GuideText) => {
  const body = sections.flatMap((section) => section.body.flat(2));
  const all = [
    title,
    description,
    intro,
    table.caption,
    ...table.head,
    ...table.rows.flat(),
    ...body,
  ];
  return new Set(all.join(' ').match(/\d+(?:[.,]\d+)*/g));
};

test('every figure of "How we test" is in the document it is from', () => {
  const found = (name: string, pattern: RegExp) => {
    const figures = pattern.exec(study(name))?.slice(1);
    if (figures === undefined) throw new Error(`${name} no longer says ${pattern.source}`);
    return figures;
  };
  const [files = '', pages] = found('tools/inspect.md', /^(\d+) public PDFs, ([\d,]+) pages/m);
  const mean = found(
    'studies/arabic-text.md',
    /\*\*Mean\*\* \| \*\*(\d+) to (\d+)\*\* \| \*\*(\d+) to (\d+)\*\* \| \*\*(\d+) to (\d+)\*\*/,
  );
  const inspected = [
    ...found('tools/inspect.md', /^\| Hidden text \| (\d+) \|$/m),
    ...found('tools/inspect.md', /^\| Text under a box or image \| (\d+) \|$/m),
    ...found('tools/inspect.md', /(\d+) files get a copy with the defaults/),
  ];
  const word = [
    ...found('tools/pdf-to-word.md', /None of (\d+) public files gets more pages than it had/),
    ...found('tools/pdf-to-word.md', /: (\d+) of (\d+) words and 23 of 27 numbers/),
  ];
  const read = found(
    'tools/recognition.md',
    /On our own made pages it is ([\d.]+), ([\d.]+) and ([\d.]+)%/,
  );
  // "0" for the files with more pages in Word, which is "None" there.
  const counted = new Set([files, pages, ...mean, ...inspected, ...word, ...read, '0']);
  for (const locale of ['en', 'ar'] as const)
    expect([...figuresOf(guideContent['how-we-test']?.[locale] as GuideText)].sort()).toEqual(
      [...counted].sort(),
    );
});

test('the list of guides and each guide have pages in the languages that have the text', () => {
  const found = pages.filter(({ guide, isGuideList }) => guide ?? isGuideList);
  expect(found.map(({ locale }) => locale)).toEqual([
    'en',
    'ar',
    'en',
    'ar',
    'en',
    'ar',
    'en',
    'ar',
  ]);
  expect(Object.keys(guideWords)).toEqual(['en', 'ar']);
});
