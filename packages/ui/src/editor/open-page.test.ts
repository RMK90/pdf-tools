import { expect, test } from 'vitest';
import { editPages, initialPages, type PageEdit, type PagesState } from '../pages.ts';
import { pageAfter } from './open-page.ts';

const start = initialPages(Array.from({ length: 4 }, () => ({ width: 1, height: 1 })));
const drop = (position: number): PageEdit => ({
  type: 'remove',
  positions: [position],
  leaves: true,
});
/** The page that is open after these edits, and the pages. */
function opened(open: number, ...edits: readonly PageEdit[]) {
  let state: PagesState = start;
  let page = open;
  for (const edit of edits) {
    const after = editPages(state, edit).state;
    page = pageAfter(state.items, after.items, page, edit);
    state = after;
  }
  return page;
}

test('after the open page is deleted, the next one is open, or the last one there is', () => {
  expect(opened(1, drop(1))).toBe(2);
  expect(opened(1, drop(1), drop(1))).toBe(3);
  expect(opened(3, drop(3))).toBe(2);
  // Next as they stand now, not by their numbers.
  expect(opened(0, { type: 'move', from: 0, to: 2 }, drop(2))).toBe(3);
});

test('another page that goes or moves leaves the open one open', () => {
  expect(opened(2, drop(0))).toBe(2);
  expect(opened(2, { type: 'move', from: 2, to: 0 })).toBe(2);
  expect(opened(2, { type: 'rotate', pages: [0], turn: 90 })).toBe(2);
});

test('undo and redo go to the page that comes back, goes, or turns', () => {
  expect(opened(1, drop(1), { type: 'undo' })).toBe(1);
  expect(opened(1, drop(1), { type: 'undo' }, { type: 'redo' })).toBe(2);
  expect(opened(3, { type: 'rotate', pages: [0], turn: 90 }, { type: 'undo' })).toBe(0);
  expect(opened(3, { type: 'move', from: 0, to: 1 }, { type: 'undo' })).toBe(3);
});
