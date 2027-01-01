import { expect, test } from 'vitest';
import type { TurnedPage } from '../turned.ts';
import { addDrawing, addStroke, type NewDrawing } from './draw/drawn.ts';
import { editorParts, hasWork, inputOf } from './parts.ts';
import { beginWith, changePart, openPage, pagesChanged, step } from './steps.ts';

/** Drawings as a part of the editor, with one undo for all. */
const page: TurnedPage = { by: 0, width: 400, height: 600 };
const undo = { type: 'undo' } as const;
const empty = beginWith(editorParts);
const style = { colour: 'red', line: 'medium' } as const;
const stroke = (state: typeof empty, x: number) =>
  changePart(state, 'draw', (draw) =>
    addStroke(
      draw,
      state.page,
      page,
      [
        [x, 50],
        [x + 9, 60],
      ],
      style,
    ),
  );
const put = (state: typeof empty, shape: NewDrawing) =>
  changePart(state, 'draw', (draw) => addDrawing(draw, state.page, page, shape));

test('one undo goes back through strokes and pages in turn, to the page of the stroke', () => {
  const state = pagesChanged(stroke(stroke(openPage(empty, 2), 50), 65));
  const pages = step(state, editorParts, undo);
  expect(pages.parts.draw.items).toHaveLength(1);
  const one = step(openPage(pages, 0), editorParts, undo);
  expect(one.page).toBe(2);
  const [drawing] = one.parts.draw.items;
  expect(drawing?.kind === 'pen' && drawing.strokes).toHaveLength(1);
  const none = step(one, editorParts, undo);
  expect(none.parts.draw.items).toEqual([]);
  expect(hasWork(none.parts)).toBe(false);
});

test('only what is saved counts as work', () => {
  const box = { x: 0, y: 0, width: 20, height: 20 };
  const note = put(empty, { kind: 'note', colour: 'red', text: '', box });
  expect(hasWork(note.parts)).toBe(false);
  expect(inputOf(note.parts)).not.toHaveProperty('drawn');
  const drawn = stroke(note, 50);
  expect(hasWork(drawn.parts)).toBe(true);
  expect(inputOf(drawn.parts).drawn?.annotations).toHaveLength(1);
});
