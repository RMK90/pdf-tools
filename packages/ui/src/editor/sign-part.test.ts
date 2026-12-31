import { expect, test } from 'vitest';
import type { Box } from '../placement.ts';
import { changePlaced, emptySigning, undoSigning, type SignState } from '../sign-tool.tsx';
import { editorParts, hasWork, inputOf } from './parts.ts';
import { beginWith, changePart, pagesChanged, step, type EditorState } from './steps.ts';

const box: Box = { x: 10, y: 20, width: 80, height: 40 };
const made: SignState['made'][number] = {
  ...{ id: 1, kind: 'signature', size: [80, 40] },
  content: { type: 'strokes', size: [80, 40], color: [0, 0, 0], strokes: [] },
  picture: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
};
const withOne: SignState = { ...emptySigning, made: [made] };
const put = (state: SignState, key: number, page = 0) =>
  changePlaced(state, [...state.placed, { key, made: 1, page, box }]);
const drag = (state: SignState, x: number) =>
  changePlaced(
    state,
    state.placed.map((one) => ({ ...one, box: { ...one.box, x } })),
    'place 1',
  );
const at = ({ placed }: SignState) => placed.map(({ key, box: { x } }) => [key, x]);

test('undo and redo go through what was put on the page, and keep the signature at hand', () => {
  const two = put(put(withOne, 1), 2);
  const one = undoSigning(two, 'undo');
  expect(at(one)).toEqual([[1, 10]]);
  const none = undoSigning(one, 'undo');
  expect(at(none)).toEqual([]);
  expect(none.made).toEqual([made]);
  expect(undoSigning(none, 'undo')).toBe(none);
  expect(at(undoSigning(undoSigning(none, 'redo'), 'redo'))).toEqual(at(two));
});

test('a drag is one step, and the next drag another', () => {
  const dragged = [20, 30, 40].reduce(drag, put(withOne, 1));
  expect(at(undoSigning(dragged, 'undo'))).toEqual([[1, 10]]);
  const again = drag({ ...dragged, group: undefined }, 90);
  expect(at(undoSigning(again, 'undo'))).toEqual([[1, 40]]);
});

test('a hundred steps can be undone, on the page where each was made', () => {
  let state = withOne;
  for (let key = 1; key <= 100; key++) state = put(state, key, key % 3);
  for (let key = 100; key >= 1; key--) {
    state = undoSigning({ ...state, page: 9 }, 'undo');
    expect(state.page).toBe(key % 3);
  }
  expect(state.placed).toEqual([]);
});

test('in the editor a signature is saved over the texts, and undone in its turn', () => {
  let state: EditorState = beginWith(editorParts);
  expect(hasWork(state.parts)).toBe(false);
  // To make one is no step. To put it on a page is.
  state = changePart(state, 'sign', () => withOne);
  expect(state.past).toEqual([]);
  expect(hasWork(state.parts)).toBe(false);
  state = changePart(state, 'sign', (before) => put(before, 1));
  state = pagesChanged(state);
  expect(state.past).toEqual(['sign', 'pages']);
  expect(hasWork(state.parts)).toBe(true);
  expect(inputOf(state.parts).stamps).toEqual({
    contents: [made.content],
    places: [{ content: 0, page: 0, at: [10, 20], size: [80, 40] }],
  });
  state = step(step(state, editorParts, { type: 'undo' }), editorParts, { type: 'undo' });
  expect(state.parts.sign.placed).toEqual([]);
});

test('to begin anew keeps nothing of a signature', () => {
  expect(beginWith(editorParts).parts.sign).toEqual(emptySigning);
  expect(emptySigning.made).toEqual([]);
});
