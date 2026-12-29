import type { OptionLabels, ToolContent } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { content, tool as toolWithOptions } from './test-fixtures.ts';
import type { ToolDefinition, VariantDefinition } from './types.ts';
import * as validate from './validate.ts';

/** Of the two languages that the registries here have, however many the site has. */
const findRegistryProblems = (
  tools: readonly ToolDefinition[],
  texts: Readonly<Record<string, ToolContent>>,
) => validate.findRegistryProblems(tools, texts, ['en', 'ar']);

/** Without options, so that tests about other things need no texts for them. */
const tool = (overrides: Partial<ToolDefinition> = {}) =>
  toolWithOptions({ options: z.strictObject({}), ...overrides });

const second = tool({ id: 'split', slugs: { en: 'split-pdf', ar: 'تقسيم' } });
const variant = { id: 'v', slugs: { en: 'small', ar: 'صغير' }, options: {} };

describe('findRegistryProblems', () => {
  test('accepts a valid registry, in which two tools share a variant slug', () => {
    const tools = [tool({ variants: [variant] }), { ...second, variants: [variant] }];
    expect(findRegistryProblems(tools, { merge: content('v'), split: content('v') })).toEqual([]);
  });

  test('a tool cannot take the address of a legal page', () => {
    const taken = tool({ slugs: { en: 'privacy', ar: 'دمج' } });
    expect(findRegistryProblems([taken], { merge: content() }).join()).toMatch(
      /slug "privacy" is repeated/,
    );
  });

  test.each([
    ['repeated tool id', [tool(), { ...second, id: 'merge' }], /tool id "merge" is repeated/],
    [
      'slug repeated in one locale',
      [tool(), { ...second, slugs: { en: 'split-pdf', ar: 'دمج-الملفات' } }],
      /\(ar\): slug .* is repeated/,
    ],
    ['malformed id', [tool({ id: 'Merge It' })], /id "Merge It"/],
  ])('reports a %s', (_name, tools, expected) => {
    const all = Object.fromEntries(tools.map(({ id }) => [id, content()]));
    expect(findRegistryProblems(tools, all).join('\n')).toMatch(expected);
  });

  test.each([
    ['a tool that does not exist', ['compress'], /related tool "compress" does not exist/],
    ['itself', ['merge'], /cannot be related to itself/],
    ['one tool twice', ['split', 'split'], /related tool "split" is repeated/],
    ['a tool kept out of search', ['hidden'], /related tool "hidden" is kept out of search/],
  ])('reports a link to %s', (_name, related, expected) => {
    const hidden = tool({ id: 'hidden', slugs: { en: 'h', ar: 'خ' }, noindex: true });
    const all = [tool({ related }), second, hidden];
    const texts = Object.fromEntries(all.map(({ id }) => [id, content()]));
    const problems = findRegistryProblems(all, texts);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(expected);
  });

  test.each([
    ['a tool that does not exist', ['compress'], /next tool "compress" does not exist/],
    ['itself', ['merge'], /cannot be next to itself/],
    ['one tool twice', ['split', 'split'], /next tool "split" is repeated/],
  ])('reports a result that goes on to %s', (_name, next, expected) => {
    const all = [tool({ next }), second];
    const texts = Object.fromEntries(all.map(({ id }) => [id, content()]));
    expect(findRegistryProblems(all, texts).join()).toMatch(expected);
  });

  test('reports a tool to go to first that does not exist', () => {
    const all = [tool({ before: ['compress'] }), second];
    const texts = Object.fromEntries(all.map(({ id }) => [id, content()]));
    expect(findRegistryProblems(all, texts).join()).toMatch(
      /tool before it "compress" does not exist/,
    );
  });

  describe('a tool that is written in some languages alone', () => {
    const texts = { merge: { ...content(), only: ['en'] }, split: content() };

    test('has an address in these and in no other', () => {
      const own = tool({ slugs: { en: 'merge-pdf' } });
      expect(findRegistryProblems([own, second], texts)).toEqual([]);
      expect(findRegistryProblems([tool(), second], texts)).toEqual([
        'merge (ar): has an address, but is not for this language',
      ]);
    });

    test('is not where the result of a tool in every language goes', () => {
      const own = tool({ slugs: { en: 'merge-pdf' }, next: ['split'] });
      const all = [own, { ...second, next: ['merge'] }];
      expect(findRegistryProblems(all, texts)).toEqual([
        'split: next tool "merge" is not there in every language',
      ]);
    });
  });

  test('reports variant ids and slugs repeated within a tool', () => {
    const tools = [tool({ variants: [variant, variant] })];
    const problems = findRegistryProblems(tools, { merge: content('v') }).join('\n');
    expect(problems).toMatch(/variant id "v" is repeated/);
    expect(problems).toMatch(/slug .* is repeated/);
  });

  test.each([
    ['that is empty', ''],
    ['with a space', 'دمج الملفات'],
    ['with a slash', 'a/b'],
    ['with upper case', 'Merge'],
    ['with a percent escape', '%d8'],
    ['with a leading hyphen', '-a'],
    ['with a double hyphen', 'a--b'],
    ['with a hidden direction mark', 'دمج\u200F'],
    ['with tatweel', 'دم\u0640ج'],
    ['that is not NFC', 'أداة'.normalize('NFD')],
  ])('reports a slug %s', (_name, slug) => {
    const tools = [tool({ slugs: { en: 'ok', ar: slug } })];
    const problems = findRegistryProblems(tools, { merge: content() });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/merge \(ar\): slug/);
  });

  test('accepts an NFC slug with a precomposed hamza', () => {
    const tools = [tool({ slugs: { en: 'ok', ar: 'أداة-1' } })];
    expect(findRegistryProblems(tools, { merge: content() })).toEqual([]);
  });

  test('checks the address of a page of tables as that of any other page', () => {
    const slugs = { en: 'sizes', ar: 'مقاسات' };
    const problems = (tables: NonNullable<VariantDefinition['tables']>) =>
      findRegistryProblems([tool({ variants: [{ ...variant, tables }] })], {
        merge: content('v'),
      }).join('\n');
    expect(problems({ id: 'sizes', slugs })).toBe('');
    expect(problems({ id: 'sizes', slugs: { en: 'sizes' } })).toMatch(/\(ar\): address is missing/);
    expect(problems({ id: 'sizes', slugs: variant.slugs })).toMatch(/slug .* is repeated/);
  });

  test('a page for one language alone needs its text and address there, and has none elsewhere', () => {
    const own: VariantDefinition = { ...variant, slugs: { ar: 'خاص' }, only: ['ar'] };
    const page = content('v').variants.v?.ar;
    const inArabic: ToolContent = { ...content(), variants: { v: { ...(page && { ar: page }) } } };
    const problems = (one: VariantDefinition, texts = inArabic) =>
      findRegistryProblems([tool({ variants: [one] })], { merge: texts }).join('\n');
    expect(problems(own)).toBe('');
    expect(problems({ ...variant, only: ['ar'] })).toMatch(/\(en\): has an address/);
    expect(problems({ ...own, slugs: {} })).toMatch(/\(ar\): address is missing/);
    expect(problems(own, content('v'))).toMatch(/\(en\): has content/);
    expect(problems(variant)).toMatch(/\(en\): page content is missing/);
  });

  test('reports content that is missing, or belongs to nothing', () => {
    const withVariant = tool({ variants: [variant] });
    expect(findRegistryProblems([tool()], {}).join()).toMatch(/merge: .*content/);
    expect(findRegistryProblems([withVariant], { merge: content() }).join()).toMatch(
      /merge\/v \(ar\): .*content/,
    );
    expect(findRegistryProblems([], { ghost: content() }).join()).toMatch(/ghost/);
    expect(findRegistryProblems([tool()], { merge: content('ghost') }).join()).toMatch(
      /merge\/ghost/,
    );
  });

  test('reports variants without a word for what they are', () => {
    const { variantsAre, ...unnamed } = tool({ variants: [variant] });
    expect(variantsAre).toBe('sizes');
    expect(findRegistryProblems([unnamed], { merge: content('v') }).join()).toMatch(
      /merge: does not say what its variants are/,
    );
  });

  test('reports variant options that the tool does not accept', () => {
    const tools = [tool({ variants: [{ ...variant, options: { level: 'x' } }] })];
    expect(findRegistryProblems(tools, { merge: content('v') }).join()).toMatch(
      /merge\/v: options/,
    );
  });

  describe('texts of options', () => {
    const options = z.strictObject({ mode: z.enum(['a', 'b']).default('a') });
    const withLabels = (labels: Record<string, OptionLabels>) => {
      const { labels: base, ...rest } = content();
      return {
        ...rest,
        labels: { en: { ...base.en, options: labels }, ar: base.ar },
      } as ToolContent;
    };
    const problemsIn = (labels: Record<string, OptionLabels>) =>
      findRegistryProblems([tool({ options })], { merge: withLabels(labels) })
        .filter((problem) => problem.includes('(en)'))
        .join('\n');

    test('accepts a label for the option and for every choice', () => {
      expect(problemsIn({ mode: { label: 'Mode', choices: { a: 'A', b: 'B' } } })).toBe('');
    });

    test.each([
      ['a missing option', {}, /"mode" has no text/],
      [
        'a missing choice',
        { mode: { label: 'M', choices: { a: 'A' } } },
        /"mode".*"b" has no text/,
      ],
      [
        'a blank label',
        { mode: { label: ' ', choices: { a: 'A', b: 'B' } } },
        /"mode" has no text/,
      ],
      [
        'hints for some choices only',
        { mode: { label: 'M', choices: { a: 'A', b: 'B' }, hints: { a: 'About A' } } },
        /"mode".*"b" has no hint/,
      ],
      [
        'text for nothing',
        { mode: { label: 'M', choices: { a: 'A', b: 'B' } }, old: { label: 'O' } },
        /"old".*no option/,
      ],
    ])('reports %s', (_name, labels, expected) => {
      expect(problemsIn(labels)).toMatch(expected);
    });
  });

  describe('options shown only for a choice', () => {
    const split = (shownWhen: NonNullable<ToolDefinition['shownWhen']>) =>
      tool({
        options: z.strictObject({
          mode: z.enum(['ranges', 'every']).default('ranges'),
          every: z.int().min(1).max(9).default(2),
        }),
        shownWhen,
      });
    const problemsOf = (shownWhen: NonNullable<ToolDefinition['shownWhen']>) =>
      findRegistryProblems([split(shownWhen)], { merge: content() })
        .filter((problem) => problem.includes('shown'))
        .join('\n');

    test('accepts a condition on a choice of another option', () => {
      expect(problemsOf({ every: { option: 'mode', is: 'every' } })).toBe('');
    });

    test.each([
      ['an option that does not exist', { gone: { option: 'mode', is: 'every' } }, /"gone"/],
      ['a condition on an unknown option', { every: { option: 'kind', is: 'a' } }, /"kind"/],
      [
        'a condition on an option that is not a choice',
        { mode: { option: 'every', is: '2' } },
        /"every"/,
      ],
      ['a value that is not a choice', { every: { option: 'mode', is: 'pages' } }, /"pages"/],
    ])('reports %s', (_name, shownWhen, expected) => {
      expect(problemsOf(shownWhen)).toMatch(expected);
    });
  });

  test('reports an option that is folded away but does not exist', () => {
    const problems = (moreOptions: readonly string[]) =>
      findRegistryProblems(
        [
          tool({
            options: z.strictObject({ size: z.int().min(1).max(9).default(2) }),
            moreOptions,
          }),
        ],
        { merge: content() },
      ).filter((problem) => problem.includes('folded'));
    expect(problems(['size'])).toEqual([]);
    expect(problems(['gone'])).toEqual([expect.stringContaining('"gone"')]);
  });

  test('reports an option that the options panel cannot show', () => {
    const odd = tool({ options: z.strictObject({ a: z.array(z.string()).default([]) }) });
    expect(findRegistryProblems([odd], { merge: content() }).join()).toMatch(
      /merge: .*option "a"/i,
    );
  });
});
