import { expect, test } from 'vitest';
import { partOf } from './part.ts';
import { toolCases } from './tool-cases.ts';

const ids = Object.keys(toolCases);

test('the parts hold every case once, and are as long as each other', () => {
  const parts = ['1/2', '2/2'].map((part) => partOf(ids, part));
  expect(parts.flat().sort()).toEqual([...ids].sort());
  const [first = 0, second = 0] = parts.map((part) => part.length);
  expect(Math.abs(first - second)).toBeLessThanOrEqual(1);
  // The cases of the editor take the longest, and stand side by side in the list.
  const ofEditor = parts.map((part) => part.filter((id) => id.startsWith('edit-pdf')).length);
  expect(Math.abs((ofEditor[0] ?? 0) - (ofEditor[1] ?? 0))).toBeLessThanOrEqual(1);
});

test.each(['0/2', '3/2', '1', 'x/2', '1/0', ''])(
  '"%s" is no part, and nothing is left out in silence',
  (part) => {
    expect(() => partOf(ids, part)).toThrow();
  },
);
