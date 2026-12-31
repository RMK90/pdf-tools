import { expect, it } from 'vitest';
import { shapesInLine } from './arabic.ts';

/** Letters of a line from the right, each ten wide, and a space where there is one in the text. */
const line = (text: string) =>
  Array.from(text, (letter, at) => ({ letter, x: 500 - at * 10, width: 10, size: 12 }));

it('learns the shape of a letter from its neighbours on the page', () => {
  const shapes = shapesInLine(line('عمل دار')).map(({ shape }) => shape);
  expect(shapes).toEqual(['عi', 'مm', 'لf', 'دa', 'اa', 'رa']);
});

it('takes room between letters for the end of a word, in whatever order they are written', () => {
  const [first, second, third] = line('عمل');
  if (!first || !second || !third) throw new Error('A letter is missing');
  const apart = [{ ...third, x: third.x - 6 }, first, second];
  expect(shapesInLine(apart).map(({ shape }) => shape)).toEqual(['عi', 'مf', 'لa']);
});

it('passes over vowel marks', () => {
  const marked = line('عُمل').map((one) => (one.letter === 'ُ' ? { ...one, width: 0, x: 502 } : one));
  const [first, , ...others] = marked;
  if (!first) throw new Error('A letter is missing');
  const closed = [
    first,
    ...marked.slice(1, 2),
    ...others.map((one) => ({ ...one, x: one.x + 10 })),
  ];
  expect(shapesInLine(closed).map(({ shape }) => shape)).toEqual(['عi', 'مm', 'لf']);
});
