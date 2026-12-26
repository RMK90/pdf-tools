import { expect, test } from 'vitest';
import { nextTools } from './next.ts';

const next = ['one', 'many', 'image'];
const takes = (id: string, accepts: 'application/pdf' | 'image/*', multiFile = false) => ({
  id,
  accepts: [accepts],
  multiFile,
});
const all = [
  takes('one', 'application/pdf'),
  takes('many', 'application/pdf', true),
  takes('image', 'image/*'),
  takes('other', 'application/pdf'),
];
const ids = (types: string[], tool = { next }) => nextTools(tool, all, types).map(({ id }) => id);

test('offers the tools that take what was made, in the order of the registry entry', () => {
  expect(ids(['application/pdf'])).toEqual(['one', 'many']);
  expect(ids(['image/png'])).toEqual(['image']);
});

test('several files go only to a tool that takes several', () => {
  expect(ids(['application/pdf', 'application/pdf'])).toEqual(['many']);
});

test('nothing goes on from text, from nothing, or from a tool without a next one', () => {
  expect(ids(['text/plain'])).toEqual([]);
  expect(ids([])).toEqual([]);
  expect(ids(['application/pdf'], { next: [] })).toEqual([]);
});
