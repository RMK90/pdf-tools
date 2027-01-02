import type { FileMark } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { addDrawing, emptyDrawn } from '../draw/drawn.ts';
import { commentsOf } from './all-marks.ts';
import { addOnWords, emptyMarks, fileKey, removeMark, sayOnMark } from './marked.ts';

const mark = (id: number, y: number, more: Partial<FileMark> = {}): FileMark => ({
  ...{ id, kind: 'note', text: `note ${String(id)}`, isHidden: false, replies: [] },
  box: { x: 10, y, width: 20, height: 20 },
  ...more,
});
const page = { by: 0, width: 200, height: 400 } as const;
const change = { isHollow: false, isInk: false, can: { move: true, recolour: true, note: true } };

test('marks of every kind stand by page in the order of the pages, and down each page', () => {
  const inFile = new Map([
    [0, [mark(0, 300), mark(1, 20)]],
    [2, [mark(0, 50)]],
  ]);
  const marks = addOnWords(
    emptyMarks,
    { kind: 'strike', colour: 'red' },
    [{ page: 0, areas: [{ x: 0, y: 100, width: 50, height: 10 }], words: 'these words' }],
    1,
  );
  const drawn = addDrawing(
    emptyDrawn,
    ...([2, page, { kind: 'note', colour: 'red', text: 'Mine', box: mark(0, 10).box }] as const),
  );
  const all = commentsOf(inFile, marks, drawn, [2, 1, 0], () => page);
  expect(all.map(({ page, text }) => [page, text])).toEqual([
    [2, 'Mine'],
    [2, 'note 0'],
    [0, 'note 1'],
    [0, 'these words'],
    [0, 'note 0'],
  ]);
});

test('a page without marks costs nothing, in a file of 2,000 pages too', () => {
  const asked: number[] = [];
  const order = Array.from({ length: 2000 }, (_, at) => at);
  const all = commentsOf(new Map([[7, [mark(0, 300)]]]), emptyMarks, emptyDrawn, order, (at) => {
    asked.push(at);
    return page;
  });
  expect(all).toHaveLength(1);
  expect(asked).toEqual([7]);
});

test('what is removed is not in the list, and changed words have no author', () => {
  const first = {
    page: 0,
    mark: { ...mark(0, 20, { author: 'A', date: '2024-01-01' }), ...change },
  };
  const second = { page: 0, mark: { ...mark(1, 50), ...change } };
  const state = removeMark(
    sayOnMark(emptyMarks, fileKey(0, 0), 'Other words', first),
    ...([fileKey(0, 1), second] as const),
  );
  const all = commentsOf(
    new Map([[0, [first.mark, second.mark]]]),
    state,
    emptyDrawn,
    [0],
    () => page,
  );
  expect(all).toHaveLength(1);
  expect(all[0]).toMatchObject({ text: 'Other words' });
  expect(all[0]).not.toHaveProperty('author');
});

test('a copy of a page has its marks as well, and one is removed alone', () => {
  const own = { ...mark(0, 20), ...change };
  const state = removeMark(emptyMarks, fileKey(0, 0), { page: 0, mark: own });
  const inFile = new Map([[0, [own]]]);
  const all = commentsOf(
    ...([inFile, state, emptyDrawn, [0, 5], () => page, (at: number) => at % 5] as const),
  );
  expect(all.map(({ key, page }) => [key, page])).toEqual([[fileKey(5, 0), 5]]);
});
