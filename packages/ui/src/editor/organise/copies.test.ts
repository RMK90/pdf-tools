import { expect, test } from 'vitest';
import { keyOnCopy } from '../../form-state.ts';
import { change, newItem, upsert } from '../../text-items.ts';
import { cropTo } from '../crop-state.ts';
import { addOnWords, fileKey, removeMark } from '../marks/marked.ts';
import { editorParts } from '../parts.ts';
import { beginWith, changePart, pagesChanged, step, type EditorState } from '../steps.ts';
import { copyOnto } from './copies.ts';

const shape = { width: 595, height: 842 };
const style = {
  size: 12,
  colour: 'black',
  align: 'start',
  isBold: false,
  hasPaper: false,
} as const;
const tick = (page: number) => (state: EditorState) =>
  changePart(state, 'text', (texts) =>
    change(
      texts,
      upsert(texts.items, newItem('tick', 900 + page, page, { x: 9, y: 9 }, style, shape)),
    ),
  );
const empty = beginWith(editorParts);

test('what lies on a page lies on its copy as well, and is something of its own there', () => {
  let state = tick(1)(tick(0)(empty));
  state = pagesChanged(copyOnto(state, new Map([[0, 5]])));
  const { items } = state.parts.text;
  expect(items.map(({ page }) => page)).toEqual([0, 1, 5]);
  expect(new Set(items.map(({ key }) => key)).size).toBe(3);
  expect(items[2]).toMatchObject({ kind: 'tick', at: items[0]?.kind === 'tick' && items[0].at });
});

test('it is one step, and going back further and forth again loses nothing', () => {
  let state = pagesChanged(copyOnto(tick(0)(empty), new Map([[0, 5]])));
  expect(state.past).toEqual(['text', 'pages']);
  const undo = { type: 'undo' } as const;
  const redo = { type: 'redo' } as const;
  const pagesOf = () => state.parts.text.items.map(({ page }) => page);
  state = step(step(state, editorParts, undo), editorParts, undo);
  expect(pagesOf()).toEqual([]);
  state = step(step(state, editorParts, redo), editorParts, redo);
  expect(pagesOf()).toEqual([0, 5]);
});

test('marks, changed marks of the file, cropping and answers go with it', () => {
  const box = { x: 0, y: 0, width: 0.5, height: 1 };
  const mark = { id: 3, text: 'Old' } as Parameters<typeof removeMark>[2] extends
    | { mark: infer Mark }
    | undefined
    ? Mark
    : never;
  let state = changePart(empty, 'mark', (marks) =>
    addOnWords(marks, { kind: 'highlight', colour: 'yellow' }, [
      { page: 0, areas: [], words: 'some words' },
      { page: 1, areas: [], words: 'more words' },
    ]),
  );
  state = changePart(state, 'mark', (marks) =>
    removeMark(marks, fileKey(0, 3), { page: 0, mark }),
  );
  state = changePart(state, 'crop', (crop) => cropTo(crop, [{ page: 0, rotation: 0 }], box));
  state = changePart(state, 'form', (form) => ({
    ...form,
    ...{ values: { '7': 'Mine', '8': 'Elsewhere' }, past: [{ page: 0, values: {} }] },
  }));
  const fields = [
    { key: '7', page: 0 },
    { key: '8', page: 1 },
  ];
  const { parts } = copyOnto(state, new Map([[0, 5]]), fields);
  expect(parts.mark.added.map(({ page, words }) => [page, words])).toEqual([
    [0, 'some words'],
    [1, 'more words'],
    [5, 'some words'],
  ]);
  // To remove the one does not remove the other.
  expect(new Set(parts.mark.added.map(({ together }) => together)).size).toBe(2);
  expect(parts.mark.changed.map(({ key, page }) => [key, page])).toEqual([
    [fileKey(0, 3), 0],
    [fileKey(5, 3), 5],
  ]);
  expect(parts.crop.crops.get(5)).toEqual(box);
  expect(parts.form.values).toEqual({ '7': 'Mine', '8': 'Elsewhere', [keyOnCopy(5, '7')]: 'Mine' });
});

test('changed lines go with it, also the one that is still open', () => {
  const line = { page: 0, line: 2, before: 'Old words', text: 'New words' };
  const state: EditorState = {
    ...empty,
    parts: {
      ...empty.parts,
      line: {
        ...empty.parts.line,
        open: { ...line, isLeft: false, answer: { outcome: 'fits' } },
      },
    },
  };
  const after = copyOnto(state, new Map([[0, 5]]));
  expect(after.parts.line.changes).toEqual([line, { ...line, page: 5 }]);
  expect(after.parts.line.open).toBeUndefined();
  // What was typed is a step of its own, before that of the pages.
  expect(after.past).toEqual(['line']);
});
