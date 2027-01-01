import { MAX_LINE, NOTE_SIZE } from '@pdf-tools/pdf-core';
import { describe, expect, test } from 'vitest';
import type { TurnedPage } from '../../turned.ts';
import {
  addDrawing,
  addStroke,
  boxAround,
  change,
  drawnInput,
  emptyDrawn,
  isSaved,
  leastWidth,
  MAX_DRAWN,
  placedAt,
  shapeBetween,
  undoDrawn,
  type Drawing,
  type DrawState,
  type Made,
} from './drawn.ts';

const page: TurnedPage = { by: 0, width: 400, height: 600 };
const style = { colour: 'red', line: 'medium' } as const;
const stroke = (x: number, y: number) =>
  [
    [x, y],
    [x + 10, y + 5],
    [x + 20, y],
  ] as const;
const drawn = (state: DrawState, at: readonly [number, number], look: typeof style | object = {}) =>
  addStroke(state, 0, page, stroke(...at), { ...style, ...look });

describe('strokes of a pen', () => {
  test('one that begins beside the last goes on with it, and each is a step of its own', () => {
    const one = drawn(emptyDrawn, [50, 50]);
    const two = drawn(one, [75, 52]);
    expect(two.items).toHaveLength(1);
    expect(two.items[0]).toMatchObject({ kind: 'pen' });
    expect(two.items[0]?.kind === 'pen' && two.items[0].strokes).toHaveLength(2);
    expect(two.past).toHaveLength(2);
    const back = undoDrawn(two, 'undo');
    expect(back.items).toEqual(one.items);
    expect(undoDrawn(undoDrawn(back, 'undo'), 'undo').items).toEqual([]);
    expect(undoDrawn(back, 'redo').items).toEqual(two.items);
  });

  test('one that is far away, looks different or lies on another page is a drawing of its own', () => {
    const one = drawn(emptyDrawn, [50, 50]);
    expect(drawn(one, [200, 300]).items).toHaveLength(2);
    expect(drawn(one, [55, 55], { colour: 'blue' }).items).toHaveLength(2);
    expect(drawn(one, [55, 55], { line: 'thick' }).items).toHaveLength(2);
    expect(addStroke(one, 1, page, stroke(55, 55), style).items).toHaveLength(2);
    const turned: TurnedPage = { by: 90, width: 600, height: 400 };
    expect(addStroke(one, 0, turned, stroke(55, 55), style).items).toHaveLength(2);
  });

  test('on a small page, near is what looks near', () => {
    const one = drawn(emptyDrawn, [50, 50]);
    // 40 points apart: 20 pixels on a phone, where a pixel is two points wide.
    const next = stroke(110, 50);
    expect(addStroke(one, 0, page, next, style).items).toHaveLength(2);
    expect(addStroke(one, 0, page, next, style, 2).items).toHaveLength(1);
    // A page that is shown larger does not part what was one word.
    expect(addStroke(one, 0, page, stroke(75, 52), style, 0.25).items).toHaveLength(1);
  });

  test('the first stroke stays where it was when another makes the drawing larger', () => {
    const before = drawnInput(drawn(emptyDrawn, [50, 50])).annotations[0];
    const after = drawnInput(drawn(drawn(emptyDrawn, [50, 50]), [70, 30])).annotations[0];
    if (before?.kind !== 'ink' || after?.kind !== 'ink') throw new Error('Not drawn');
    expect(after.strokes).toHaveLength(2);
    const [was, is] = [before.strokes[0]?.start ?? [], after.strokes[0]?.start ?? []];
    for (const side of [0, 1]) expect(is[side]).toBeCloseTo(was[side] ?? NaN);
  });

  test('a dot is drawn too', () => {
    const [annotation] = drawnInput(addStroke(emptyDrawn, 0, page, [[30, 40]], style)).annotations;
    expect(annotation).toMatchObject({ kind: 'ink', line: 2 });
  });
});

describe('what a drag makes', () => {
  test('a line goes from where it began to where it ended, in every direction', () => {
    for (const [from, to] of [
      [
        [100, 100],
        [150, 180],
      ],
      [
        [150, 180],
        [100, 100],
      ],
      [
        [150, 100],
        [100, 180],
      ],
      [
        [100, 100],
        [200, 100],
      ],
    ] as const) {
      const shape = shapeBetween('arrow', from, to, page, style);
      if (shape === undefined) throw new Error('Nothing drawn');
      const { annotations } = drawnInput(addDrawing(emptyDrawn, 0, page, shape));
      expect(annotations).toEqual([
        { page: 0, kind: 'arrow', color: [0.7, 0.05, 0.05], line: 2, from, to },
      ]);
    }
  });

  test('a box is the same whichever corner came first, and stays on the page', () => {
    const areaOf = (from: readonly [number, number], to: readonly [number, number]) =>
      shapeBetween('box', from, to, page, { ...style, fill: 'yellow' })?.box;
    expect(areaOf([10, 20], [60, 90])).toEqual({ x: 10, y: 20, width: 50, height: 70 });
    expect(areaOf([60, 90], [10, 20])).toEqual({ x: 10, y: 20, width: 50, height: 70 });
    expect(areaOf([300, 500], [900, 900])).toEqual({ x: 300, y: 500, width: 100, height: 100 });
  });

  test('a press that hardly moves draws nothing', () => {
    expect(shapeBetween('box', [10, 10], [12, 12], page, style)).toBeUndefined();
    expect(shapeBetween('line', [10, 10], [11, 12], page, style)).toBeUndefined();
  });
});

const only = ({ items: [item] }: DrawState): Drawing => {
  if (item === undefined) throw new Error('Nothing there');
  return item;
};
const made: Made = {
  ...{ id: 7, name: 'Code', says: 'https://example.com/', size: [120, 134] },
  content: { type: 'code', rows: [[true]], text: 'https://example.com/' },
  picture: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
};

describe('moved and made larger', () => {
  test('a drawing goes where its box goes, and keeps its line', () => {
    const state = drawn(emptyDrawn, [50, 50]);
    const box = boxAround(only(state));
    // Never so thin that it cannot be taken hold of.
    expect(box.height).toBeGreaterThanOrEqual(10);
    const moved = placedAt(only(state), { ...box, x: box.x + 30, y: box.y - 10 });
    const twice = placedAt(only(state), { ...box, width: box.width * 2, height: box.height * 2 });
    const points = (item: Drawing) => {
      const [one] = drawnInput({ ...state, items: [item] }).annotations;
      if (one?.kind !== 'ink') throw new Error('Not drawn');
      expect(one.line).toBe(2);
      return one.strokes[0]?.start ?? [];
    };
    const [x = 0, y = 0] = points(only(state));
    expect(points(moved)[0]).toBeCloseTo(x + 30);
    expect(points(moved)[1]).toBeCloseTo(y - 10);
    expect(boxAround(twice).width).toBeCloseTo(box.width * 2);
  });

  test('a flat line stays flat', () => {
    const shape = shapeBetween('line', [100, 100], [200, 100], page, style);
    if (shape === undefined) throw new Error('Nothing drawn');
    const state = addDrawing(emptyDrawn, 0, page, shape);
    const box = boxAround(only(state));
    const larger = placedAt(only(state), { ...box, width: box.width * 2, height: box.height * 2 });
    const [line] = drawnInput({ ...state, items: [larger] }).annotations;
    if (line?.kind !== 'line') throw new Error('Not a line');
    expect(line.from[1]).toBe(line.to[1]);
    expect(line.to[0] - line.from[0]).toBeGreaterThan(200);
  });

  test('a note has one size', () => {
    const state = addDrawing(emptyDrawn, 0, page, {
      ...{ kind: 'note', colour: 'red', text: 'Hello' },
      box: { x: 10, y: 10, width: NOTE_SIZE, height: NOTE_SIZE },
    });
    const larger = placedAt(only(state), { x: 30, y: 40, width: 90, height: 90 });
    expect(larger.box).toEqual({ x: 30, y: 40, width: NOTE_SIZE, height: NOTE_SIZE });
  });

  test('a code never gets so small that phones no longer read it', () => {
    const rows = Array.from({ length: 57 }, () => [true]);
    expect(leastWidth({ type: 'code', rows, text: '' })).toBeCloseTo(65 * 1.1);
    expect(leastWidth({ type: 'code', rows: rows.slice(0, 21), text: '' })).toBeCloseTo(29 * 1.1);
    expect(leastWidth({ type: 'strokes', size: [1, 1], color: [0, 0, 0], strokes: [] })).toBe(0);
  });
});

describe('what is saved', () => {
  const box = { x: 100, y: 100, width: 60, height: 67 };
  test('every stamp once, however often it is on a page', () => {
    let state: DrawState = { ...emptyDrawn, made: [{ ...made, id: 3 }, made] };
    for (const page_ of [0, 2])
      state = addDrawing(state, page_, page, { kind: 'stamp', made: 7, box });
    const { contents, annotations } = drawnInput(state);
    expect(contents).toEqual([made.content]);
    expect(annotations).toEqual(
      [0, 2].map((at) => ({
        ...{ page: at, kind: 'stamp', content: 0, at: [100, 100], size: [60, 67] },
        name: 'Code',
      })),
    );
  });

  test('a note without words is not', () => {
    const note = { kind: 'note', colour: 'red', text: '  ', box } as const;
    const state = addDrawing(emptyDrawn, 0, page, note);
    expect(isSaved(only(state))).toBe(false);
    expect(drawnInput(state).annotations).toEqual([]);
  });

  test('what was put on a turned page goes back to where that is in the file', () => {
    // Turned by a quarter, the page is as wide as it was high.
    const turned: TurnedPage = { by: 90, width: 600, height: 400 };
    const shape = shapeBetween('box', [10, 20], [60, 90], turned, style);
    if (shape === undefined) throw new Error('Nothing drawn');
    let state = addDrawing(emptyDrawn, 0, turned, shape);
    state = addDrawing(state, 0, turned, { kind: 'note', colour: 'red', text: 'a', box });
    const [first_, note] = drawnInput(state).annotations;
    // What is 10 from the left and 20 from the top now was 20 from the left and 10 from the bottom.
    expect(first_).toMatchObject({ area: { x: 20, y: 540, width: 70, height: 50 } });
    expect(note).toMatchObject({ at: [100, 500], rotation: 270 });
  });

  test('no line is thicker than the engine writes', () => {
    for (const line of ['thin', 'medium', 'thick'] as const) {
      const [one] = drawnInput(drawn(emptyDrawn, [9, 9], { line })).annotations;
      expect(one && 'line' in one ? one.line : NaN).toBeLessThanOrEqual(MAX_LINE);
    }
  });
});

test('changes of one group are one step, and undo goes to the page of the change', () => {
  let state = drawn(emptyDrawn, [50, 50]);
  const item = only(state);
  for (const x of [1, 2, 3])
    state = change(state, [{ ...item, box: { ...item.box, x } }], 'place 1');
  expect(state.past).toHaveLength(2);
  expect(undoDrawn({ ...state, page: 5 }, 'undo')).toMatchObject({ page: 0, items: [item] });
});

test('there is an end to it', () => {
  let state = emptyDrawn;
  for (let at = 0; at < MAX_DRAWN + 5; at++)
    state = addDrawing(state, 0, page, {
      ...{ kind: 'note', colour: 'red', text: 'a' },
      box: { x: 0, y: 0, width: NOTE_SIZE, height: NOTE_SIZE },
    });
  expect(state.items).toHaveLength(MAX_DRAWN);
  expect(state.past.length).toBeLessThanOrEqual(100);
});
