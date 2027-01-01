import { HIGHLIGHTS, type FileMarkOnPage } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { TEXT_COLOURS } from '../../text-items.ts';
import {
  addOnWords,
  changeOf,
  emptyMarks,
  fileKey,
  hasMarks,
  isFullOfMarks,
  marksInput,
  MAX_MARKS,
  moveMark,
  recolourMark,
  removeMark,
  sayOnMark,
  settleMarks,
  undoMarks,
  type MarkState,
} from './marked.ts';

const area = { x: 10, y: 20, width: 50, height: 12 };
const one = { page: 0, areas: [area], words: 'Some words' };
const other = { page: 1, areas: [area], words: 'and more' };
const yellow = { kind: 'highlight', colour: 'yellow' } as const;
const mark: FileMarkOnPage = {
  ...{ id: 3, kind: 'ink', box: area, text: 'Old', author: 'Anna', isHidden: false, replies: [] },
  ...{ isInk: false, isHollow: false, can: { move: true, recolour: true, note: true } },
};
const key = fileKey(2, 3);
const inFile = { page: 2, mark };

test('words of several pages are one step, and one mark on each page', () => {
  const state = addOnWords(emptyMarks, yellow, [one, other]);
  expect(marksInput(state).drawn?.annotations).toEqual([
    { page: 0, kind: 'highlight', fill: 'yellow', areas: [area] },
    { page: 1, kind: 'highlight', fill: 'yellow', areas: [area] },
  ]);
  expect(undoMarks(state, 'undo').added).toEqual([]);
  expect(undoMarks(undoMarks(state, 'undo'), 'redo').added).toEqual(state.added);
});

test('what belongs to one selection is recoloured and removed together, and has its note once', () => {
  const first = addOnWords(emptyMarks, { kind: 'underline', colour: 'red' }, [one, other]);
  const key = first.added[1]?.key ?? 0;
  const blue = recolourMark(first, key, 'blue');
  expect(blue.added.map(({ colour }) => colour)).toEqual(['blue', 'blue']);
  const noted = sayOnMark(blue, key, 'Why?');
  expect(marksInput(noted).drawn?.annotations).toEqual([
    { page: 0, kind: 'underline', color: TEXT_COLOURS.blue, areas: [area] },
    { page: 1, kind: 'underline', color: TEXT_COLOURS.blue, areas: [area], text: 'Why?' },
  ]);
  expect(removeMark(noted, key).added).toEqual([]);
});

test('typing is one step until something else is done', () => {
  const state = addOnWords(emptyMarks, yellow, [one]);
  const key = state.added[0]?.key ?? 0;
  const typed = ['H', 'Hi'].reduce((now, text) => sayOnMark(now, key, text), state);
  expect(typed.past).toHaveLength(2);
  expect(sayOnMark(settleMarks(typed), key, 'Hi!').past).toHaveLength(3);
});

test('a mark of the file is moved, recoloured, written in and removed, each a step', () => {
  const moved = moveMark(moveMark(emptyMarks, inFile, { x: 5, y: 0 }), inFile, { x: 9, y: 2 });
  expect(moved.past).toHaveLength(1);
  const coloured = recolourMark(moved, key, 'green', inFile);
  const written = sayOnMark(coloured, key, 'New', inFile);
  expect(marksInput(written)).toEqual({
    fileMarks: [{ page: 2, id: 3, by: [9, 2], color: TEXT_COLOURS.green, text: 'New' }],
  });
  const removed = removeMark(written, key, inFile);
  expect(marksInput(removed)).toEqual({ fileMarks: [{ page: 2, id: 3, isRemoved: true }] });
  const back = undoMarks({ ...removed, page: 0 }, 'undo');
  expect(back.page).toBe(2);
  expect(changeOf(back, key)?.text).toBe('New');
  const none = [1, 2, 3].reduce<MarkState>((now) => undoMarks(now, 'undo'), back);
  expect(hasMarks(none)).toBe(false);
});

test('a highlight of the file takes the colours of a highlighter', () => {
  const light = { page: 2, mark: { ...mark, kind: 'highlight' as const } };
  const state = recolourMark(emptyMarks, key, 'pink', light);
  expect(marksInput(state).fileMarks?.[0]?.color).toEqual(HIGHLIGHTS.pink);
});

test('what is as it was in the file is no change', () => {
  const moved = moveMark(emptyMarks, inFile, { x: 5, y: 0 });
  expect(hasMarks(moveMark(moved, inFile, { x: 0, y: 0 }))).toBe(false);
  const typed = sayOnMark(emptyMarks, key, 'Olds', inFile);
  const again = sayOnMark(typed, key, 'Old', inFile);
  expect(hasMarks(again)).toBe(false);
  expect(marksInput(again)).toEqual({});
});

test('a file has a limit of new marks, and the whole selection has to fit', () => {
  const many = Array.from({ length: MAX_MARKS - 1 }, () => one);
  const nearly = addOnWords(emptyMarks, yellow, many);
  expect(isFullOfMarks(nearly, 1)).toBe(false);
  expect(isFullOfMarks(nearly, 2)).toBe(true);
  expect(addOnWords(nearly, yellow, [one, other])).toBe(nearly);
});
