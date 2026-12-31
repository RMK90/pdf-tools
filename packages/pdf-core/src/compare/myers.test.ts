import { expect, test } from 'vitest';
import { Steps } from '../../../../fixtures/steps.ts';
import { matches } from './myers.ts';

const common = (before: string, after: string) =>
  matches(Array.from(before), Array.from(after))
    .map(([at]) => before[at])
    .join('');

test('finds the longest run of what two lists share, in order', () => {
  expect(common('abcabba', 'cbabac')).toHaveLength(4);
  expect(common('kitten', 'sitting')).toBe('ittn');
  expect(common('same', 'same')).toBe('same');
  expect(common('abc', 'xyz')).toBe('');
  expect(common('', 'xyz')).toBe('');
});

test('each pair is the same thing, and pairs never cross', () => {
  const [before, after] = ['the quick brown fox jumps', 'a quick red fox who jumps'].map((line) =>
    line.split(' '),
  );
  const found = matches(before ?? [], after ?? []);
  expect(found.map(([a, b]) => [before?.[a], after?.[b]])).toEqual([
    ['quick', 'quick'],
    ['fox', 'fox'],
    ['jumps', 'jumps'],
  ]);
});

test('gives up on the middle of long lists that share nothing, before the work grows without end', () => {
  const list = (from: number) => Array.from({ length: 20_000 }, (_, at) => String(from + at));
  // Two looks at each of two million places. Without an end it would be a hundred times that.
  const steps = new Steps(5_000_000);
  const found = matches(
    steps.of(['first', ...list(0), 'last']),
    steps.of(['first', ...list(50_000), 'last']),
  );
  expect(found).toEqual([
    [0, 0],
    [20_001, 20_001],
  ]);
  expect(steps.taken).toBeGreaterThan(20_000);
});
