import { expect, test } from 'vitest';
import { change, newItem, upsert, type TextState } from '../text-items.ts';
import { changeTexts, emptyEditor, pagesMoved, step, turnOf, type EditorState } from './steps.ts';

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
const add =
  (key: number, page = 0, group?: string) =>
  (texts: TextState) =>
    change(
      texts,
      upsert(texts.items, newItem('tick', key, page, { x: 9, y: 9 }, style, shape)),
      group,
    );
const keys = ({ texts }: EditorState) => texts.items.map(({ key }) => key);
const after = (...changes: ((state: EditorState) => EditorState)[]) =>
  changes.reduce((state, by) => by(state), emptyEditor);
const texts = (by: (texts: TextState) => TextState) => (state: EditorState) =>
  changeTexts(state, by);

test('one undo goes back through texts and pages, the last step first', () => {
  let state = after(texts(add(1)), pagesMoved, texts(add(2)));
  expect(state.past).toEqual(['text', 'pages', 'text']);
  expect(turnOf(state, undo)).toBe('text');
  state = step(state, undo);
  expect(keys(state)).toEqual([1]);
  expect(turnOf(state, undo)).toBe('pages');
  state = step(state, undo);
  // The order of the pages is the business of the pages.
  expect(keys(state)).toEqual([1]);
  state = step(state, undo);
  expect(keys(state)).toEqual([]);
  expect(turnOf(state, undo)).toBeUndefined();
  expect(step(state, undo)).toBe(state);
});

test('redo does the steps again in the order in which they were made', () => {
  let state = after(texts(add(1)), pagesMoved, texts(add(2)));
  for (let count = 0; count < 3; count++) state = step(state, undo);
  const turns = [];
  for (let turn = turnOf(state, redo); turn !== undefined; turn = turnOf(state, redo)) {
    turns.push(turn);
    state = step(state, redo);
  }
  expect(turns).toEqual(['text', 'pages', 'text']);
  expect(keys(state)).toEqual([1, 2]);
  expect(state.future).toEqual([]);
});

test('typing in one box is one step, also with a look at another page', () => {
  const state = after(
    texts(add(1, 0, 'type 1')),
    texts(add(1, 0, 'type 1')),
    texts((before) => ({ ...before, page: 3, group: undefined })),
  );
  expect(state.past).toEqual(['text']);
  expect(state.texts.page).toBe(3);
});

test('typing on after a page was moved is a new step, so that undo takes them back in turn', () => {
  const typed = add(1, 0, 'type 1');
  const state = after(texts(typed), pagesMoved, texts(typed));
  expect(state.past).toEqual(['text', 'pages', 'text']);
  // The same after a page move was taken back.
  const back = changeTexts(step(after(texts(typed), pagesMoved), undo), typed);
  expect(back.past).toEqual(['text', 'text']);
});

test('after something new, nothing can be done again', () => {
  const undone = step(after(texts(add(1)), pagesMoved), undo);
  expect(undone.future).toEqual(['pages']);
  expect(changeTexts(undone, add(2)).future).toEqual([]);
  expect(pagesMoved(step(undone, undo)).future).toEqual([]);
});

test('an old text that was undone does not come back after pages were moved', () => {
  const undone = step(after(texts(add(1))), undo);
  let state = step(pagesMoved(undone), undo);
  state = step(state, redo);
  expect(state.past).toEqual(['pages']);
  expect(keys(state)).toEqual([]);
  expect(turnOf(state, redo)).toBeUndefined();
});

test('every step that is kept can be undone, however many there are', () => {
  let state = emptyEditor;
  for (let key = 1; key <= 250; key++) {
    state = key % 5 === 0 ? pagesMoved(state) : changeTexts(state, add(key));
  }
  expect(state.past).toHaveLength(100);
  const all = keys(state).length;
  const ofTexts = state.past.filter((turn) => turn === 'text').length;
  while (turnOf(state, undo) !== undefined) state = step(state, undo);
  expect(keys(state)).toHaveLength(all - ofTexts);
});

test('a change that changes nothing is no step', () => {
  expect(changeTexts(emptyEditor, (same) => same)).toBe(emptyEditor);
});
