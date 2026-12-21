import { describe, expect, test } from 'vitest';
import { content, tool } from './test-fixtures.ts';
import { findRegistryProblems } from './validate.ts';

const second = tool({ id: 'split', slugs: { en: 'split-pdf', ar: 'تقسيم' } });
const variant = { id: 'v', slugs: { en: 'small', ar: 'صغير' }, options: { level: 1 } };

describe('findRegistryProblems', () => {
  test('accepts a valid registry, in which two tools share a variant slug', () => {
    const tools = [tool({ variants: [variant] }), { ...second, variants: [variant] }];
    expect(findRegistryProblems(tools, { merge: content('v'), split: content('v') })).toEqual([]);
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

  test('reports content that is missing, or belongs to nothing', () => {
    const withVariant = tool({ variants: [variant] });
    expect(findRegistryProblems([tool()], {}).join()).toMatch(/merge: .*content/);
    expect(findRegistryProblems([withVariant], { merge: content() }).join()).toMatch(
      /merge\/v: .*content/,
    );
    expect(findRegistryProblems([], { ghost: content() }).join()).toMatch(/ghost/);
    expect(findRegistryProblems([tool()], { merge: content('ghost') }).join()).toMatch(
      /merge\/ghost/,
    );
  });

  test('reports variant options that the tool does not accept', () => {
    const tools = [tool({ variants: [{ ...variant, options: { level: 'x' } }] })];
    expect(findRegistryProblems(tools, { merge: content('v') }).join()).toMatch(
      /merge\/v: options/,
    );
  });
});
