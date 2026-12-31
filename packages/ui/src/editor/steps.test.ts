import { expect, test } from 'vitest';
import { change, newItem, upsert, type TextState } from '../text-items.ts';
import { editorParts } from './parts.ts';
import {
  beginWith,
  changePart,
  openPage,
  pagesChanged,
  step,
  turnOf,
  type EditorState,
} from './steps.ts';

const undo = { type: 'undo' } as const;
const redo = { type: 'redo' } as const;
const style = {
  size: 12,
  colour: 'black',
  align: 'start',
  isBold: false,
  hasPaper: false,
} as const;
const shape = { width: 595, height: 842 };
const empty = beginWith(editorParts);
const add =
  (key: number, page = 0, group?: string) =>
  (texts: TextState) =>
    change(
      texts,
      upsert(texts.items, newItem('tick', key, page, { x: 9, y: 9 }, style, shape)),
      group,
    );
const keys = ({ parts }: EditorState) => parts.text.items.map(({ key }) => key);
const after = (...changes: ((state: EditorState) => EditorState)[]) =>
  changes.reduce((state, by) => by(state), empty);
const texts = (by: (texts: TextState) => TextState) => (state: EditorState) =>
  changePart(state, 'text', by);
const travel = (state: EditorState, edit: typeof undo | typeof redo) =>
  step(state, editorParts, edit);

test('one undo goes back through texts and pages, the last step first', () => {
  let state = after(texts(add(1)), pagesChanged, texts(add(2)));
  expect(state.past).toEqual(['text', 'pages', 'text']);
  expect(turnOf(state, undo)).toBe('text');
  state = travel(state, undo);
  expect(keys(state)).toEqual([1]);
  expect(turnOf(state, undo)).toBe('pages');
  state = travel(state, undo);
  // The order of the pages is the business of the pages.
  expect(keys(state)).toEqual([1]);
  state = travel(state, undo);
  expect(keys(state)).toEqual([]);
  expect(turnOf(state, undo)).toBeUndefined();
  expect(travel(state, undo)).toBe(state);
});

test('redo does the steps again in the order in which they were made', () => {
  let state = after(texts(add(1)), pagesChanged, texts(add(2)));
  for (let count = 0; count < 3; count++) state = travel(state, undo);
  const turns = [];
  for (let turn = turnOf(state, redo); turn !== undefined; turn = turnOf(state, redo)) {
    turns.push(turn);
    state = travel(state, redo);
  }
  expect(turns).toEqual(['text', 'pages', 'text']);
  expect(keys(state)).toEqual([1, 2]);
  expect(state.future).toEqual([]);
});

test('typing in one box is one step, also with a look at another page', () => {
  const state = after(texts(add(1, 0, 'type 1')), texts(add(1, 0, 'type 1')), (before) =>
    openPage(before, 3),
  );
  expect(state.past).toEqual(['text']);
  expect(state.page).toBe(3);
});

test('typing on after a page was moved is a new step, so that undo takes them back in turn', () => {
  const typed = add(1, 0, 'type 1');
  const state = after(texts(typed), pagesChanged, texts(typed));
  expect(state.past).toEqual(['text', 'pages', 'text']);
  // The same after a page move was taken back.
  const back = changePart(travel(after(texts(typed), pagesChanged), undo), 'text', typed);
  expect(back.past).toEqual(['text', 'text']);
});

test('after something new, nothing can be done again', () => {
  const undone = travel(after(texts(add(1)), pagesChanged), undo);
  expect(undone.future).toEqual(['pages']);
  expect(changePart(undone, 'text', add(2)).future).toEqual([]);
  expect(pagesChanged(travel(undone, undo)).future).toEqual([]);
});

test('an old text that was undone does not come back after pages were moved', () => {
  const undone = travel(after(texts(add(1))), undo);
  let state = travel(pagesChanged(undone), undo);
  state = travel(state, redo);
  expect(state.past).toEqual(['pages']);
  expect(keys(state)).toEqual([]);
  expect(turnOf(state, redo)).toBeUndefined();
});

test('every step that is kept can be undone, however many there are', () => {
  let state = empty;
  for (let key = 1; key <= 250; key++) {
    state = key % 5 === 0 ? pagesChanged(state) : changePart(state, 'text', add(key));
  }
  expect(state.past).toHaveLength(100);
  const all = keys(state).length;
  const ofTexts = state.past.filter((turn) => turn === 'text').length;
  while (turnOf(state, undo) !== undefined) state = travel(state, undo);
  expect(keys(state)).toHaveLength(all - ofTexts);
});

test('a change that changes nothing is no step', () => {
  expect(changePart(empty, 'text', (same) => same)).toBe(empty);
});

test('undo opens the page where something changes', () => {
  const state = after(texts(add(1, 2)), (before) => openPage(before, 5));
  expect(travel(state, undo).page).toBe(2);
  // A part always knows which page is open, also after another part has changed it.
  let seen: number | undefined;
  changePart(state, 'text', (texts) => {
    seen = texts.page;
    return texts;
  });
  expect(seen).toBe(5);
});
