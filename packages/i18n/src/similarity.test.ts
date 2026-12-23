import { expect, test } from 'vitest';
import { sharedShare } from './similarity.ts';

test('two texts that differ only in their numbers are the same', () => {
  expect(sharedShare('Make a file of 100 KB for a form.', 'Make a file of 2.5 KB for a form')).toBe(
    1,
  );
});

test('texts without four words in a row in common share nothing', () => {
  expect(sharedShare('one two three four five', 'five four three two one')).toBe(0);
});

test('counts against the shorter text', () => {
  const short = 'a b c d e';
  expect(sharedShare(short, `${short} f g h i j k l`)).toBe(1);
  expect(sharedShare('a b c d x', 'a b c d y z w v')).toBe(0.5);
});
