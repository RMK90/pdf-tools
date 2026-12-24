import { expect, test } from 'vitest';
import { checkLegal, splitLegal } from './check.ts';
import { legalContent, legalContentWithAds } from './index.ts';
import type { LegalText } from './types.ts';

const text = (change: Partial<LegalText> = {}): LegalText => ({
  title: 'T',
  description: 'D',
  h1: 'H',
  intro: 'I',
  sections: [{ id: 'one', heading: 'One', body: ['By {operator}.', ['a', 'b']] }],
  ...change,
});
const section = (body: LegalText['sections'][number]['body'], id = 'one') => ({
  sections: [{ id, heading: 'One', body }],
});

test('the legal pages say the same things in every language', () => {
  expect(checkLegal(legalContent, ['en', 'ar'])).toEqual([]);
  expect(checkLegal(legalContentWithAds, ['en', 'ar'])).toEqual([]);
});

test('with ads, only the section on them and the line on cookies are another text', () => {
  expect(legalContentWithAds.terms).toBe(legalContent.terms);
  for (const locale of ['en', 'ar'] as const) {
    const without = legalContent.privacy[locale];
    const withAds = legalContentWithAds.privacy[locale];
    expect({ ...withAds, sections: [] }).toEqual({ ...without, sections: [] });
    const other = withAds.sections.filter(
      (section, at) => JSON.stringify(section) !== JSON.stringify(without.sections[at]),
    );
    expect(other.map(({ id }) => id)).toEqual(['not-collected', 'third-parties']);
    const lines = (text: typeof without) =>
      text.sections.find(({ id }) => id === 'not-collected')?.body.flat() ?? [];
    const changed = lines(withAds).filter((line) => !lines(without).includes(line));
    expect(changed).toEqual([expect.stringContaining('Google')]);
  }
});

test.each([
  ['a blank text', text({ intro: ' ' }), 'p (ar): "intro" is blank'],
  [
    'another section',
    text(section(['By {operator}.', ['a', 'b']], 'two')),
    'p (ar): has the sections two, expected one',
  ],
  [
    'a missing paragraph',
    text(section(['By {operator}.'])),
    'p (ar): section "one" is built in another way',
  ],
  [
    'a shorter list',
    text(section(['By {operator}.', ['a']])),
    'p (ar): section "one" is built in another way',
  ],
  [
    'a missing value',
    text(section(['By us.', ['a', 'b']])),
    'p (ar): section "one" has the values [], expected [operator]',
  ],
  [
    'a blank paragraph',
    text(section(['By {operator}.', ['a', '']])),
    'p (ar): section "one" has a blank text',
  ],
])('finds %s', (_name, ar, problem) => {
  expect(checkLegal({ p: { en: text(), ar } }, ['en', 'ar'])).toEqual([problem]);
});

test('finds a value that no page can fill in', () => {
  const wrong = text(section(['By {owner}.']));
  expect(checkLegal({ p: { en: wrong } }, ['en'])).toEqual([
    'p (en): section "one" has the unknown value {owner}',
  ]);
});

test('splits a text at its values', () => {
  expect(splitLegal('By {operator}, at {email}.')).toEqual([
    'By ',
    { value: 'operator' },
    ', at ',
    { value: 'email' },
    '.',
  ]);
});
