import { expect, test } from 'vitest';
import type { Block } from './blocks.ts';
import { inOrder, rightWords, scoreStructure, wordsIn, type Wanted } from './score.ts';

const says = (text: string, kind: 'paragraph' | 'heading' = 'paragraph'): Block => ({
  kind,
  isRtl: false,
  runs: [{ text }],
});
const wanted = (kind: Wanted['kind'], line: string): Wanted => ({ kind, line, isRtl: false });

test('counts a beginning only where a block begins, whatever the order inside its line', () => {
  const truth = [wanted('heading', 'The title'), wanted('paragraph', 'one two three four')];
  const joined = scoreStructure(truth, [says('The title one two three four five six')]);
  expect(joined).toMatchObject({ wanted: 2, found: 1, extra: 0, headings: 0 });
  const right = scoreStructure(truth, [
    says('The title', 'heading'),
    says('three four one two five six'),
  ]);
  expect(right).toMatchObject({ wanted: 2, found: 2, extra: 0, headings: 1 });
});

test('a paragraph that is cut in two has one beginning too many', () => {
  const truth = [wanted('paragraph', 'one two three four')];
  expect(scoreStructure(truth, [says('one two three four'), says('five six')])).toMatchObject({
    found: 1,
    extra: 1,
  });
});

test('sees that two columns are read across', () => {
  const truth = ['aa bb', 'cc dd', 'ee ff'].map((line) => wanted('paragraph', line));
  const across = ['aa bb', 'ee ff', 'cc dd'].map((text) => says(text));
  expect(scoreStructure(truth, across)).toMatchObject({ pairs: 2, pairsInOrder: 1 });
});

test('words count as right by themselves, and in order only one after the other', () => {
  expect(rightWords(wordsIn('a b c d'), wordsIn('d c b a'))).toBe(4);
  expect(inOrder(wordsIn('a b c d'), wordsIn('d c b a'))).toBe(1);
  expect(inOrder(wordsIn('a b c d'), wordsIn('x a b y c d'))).toBe(4);
});

test('vowel marks, stretching signs and shapes of letters do not count', () => {
  expect(wordsIn('كَتـــب')).toEqual(wordsIn('كتب'));
  expect(wordsIn('\uFEFB')).toEqual(wordsIn('لا'));
});
