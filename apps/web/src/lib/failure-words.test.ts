import { expect, test } from 'vitest';
import { failureStyles, failureWords } from './failure-words.ts';

test('the words of a failure, in the languages of the build alone', () => {
  const words = failureWords(['en', 'ar']);
  expect(Object.keys(words)).toEqual(['en', 'ar']);
  expect(words.en).toEqual({
    notStarted: "The tool didn't load. Check your connection.",
    retry: 'Try again',
    tryRepair: 'This file is damaged. You may be able to fix it here: {page}',
  });
});

test('styles that say them where no script did', () => {
  const words = { notStarted: 'A "quoted" \\ word', retry: 'Again', tryRepair: '' };
  expect(failureStyles({ en: words }).split('\n')).toEqual([
    ':lang(en) [data-recovery] > p:empty::before { content: "A \\"quoted\\" \\\\ word" }',
    ':lang(en) [data-recovery] > button:empty::before { content: "Again" }',
  ]);
});
