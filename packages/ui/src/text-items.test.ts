import { describe, expect, test } from 'vitest';
import {
  amend,
  boxOf,
  change,
  contentOf,
  emptyText,
  fitted,
  MAX_ITEMS,
  newItem,
  pictureOf,
  realigned,
  resized,
  textInput,
  undoText,
  upsert,
  type TextBox,
  type TextState,
} from './text-items.ts';

const page = { width: 600, height: 800 };
const style = {
  size: 10,
  colour: 'black',
  align: 'start',
  isBold: false,
  hasPaper: false,
} as const;
const box = (key: number, text: string, more: Partial<TextBox> = {}): TextBox => ({
  ...(newItem('text', key, 0, { x: 100, y: 100 }, style, page) as TextBox),
  text,
  ...more,
});
const texts = (state: TextState) =>
  state.items.map((item) => (item.kind === 'text' ? item.text : item.kind));

describe('where text goes', () => {
  test('Latin grows to the right of the place that was clicked, Arabic to the left', () => {
    // Twice as wide as its letters are high, and 1.6 times as high.
    expect(boxOf(box(1, 'Name'), [2, 1.6])).toMatchObject({ x: 100, width: 20, height: 16 });
    expect(boxOf(box(1, 'اسم'), [2, 1.6])).toMatchObject({ x: 80, width: 20 });
    expect(boxOf(box(1, 'Name', { align: 'center' }), [2, 1.6])).toMatchObject({ x: 90 });
    expect(boxOf(box(1, 'اسم', { align: 'end' }), [2, 1.6])).toMatchObject({ x: 100 });
  });

  test('lines break at the edge of the page', () => {
    expect(fitted(box(1, 'Name'), page).wrap).toBe(500);
    expect(fitted(box(1, 'اسم'), page).wrap).toBe(100);
    expect(fitted(box(1, 'Name', { align: 'center' }), page).wrap).toBe(200);
  });

  test('there is always room for a few letters', () => {
    const last = fitted(box(1, 'Name', { at: { x: 598, y: 5 } }), page);
    expect(last.wrap).toBeGreaterThanOrEqual(60);
    expect(last.at.x + last.wrap).toBeLessThanOrEqual(600);
    const first = fitted(box(1, 'اسم', { at: { x: 3, y: 5 } }), page);
    expect(first.at.x).toBeGreaterThanOrEqual(60);
  });

  test('another alignment leaves the box where it is', () => {
    const before = box(1, 'Name');
    const after = realigned(before, 'end', [2, 1.6]);
    expect(boxOf(after, [2, 1.6])).toEqual(boxOf(before, [2, 1.6]));
  });

  test('a larger box has larger letters, and breaks its lines at the same places', () => {
    const before = box(1, 'اسم', { wrap: 80 });
    const larger = resized(before, { x: 80, y: 100, width: 40, height: 32 }, [2, 1.6]);
    expect(larger).toMatchObject({ size: 20, wrap: 160 });
    expect(boxOf(larger, [2, 1.6])).toMatchObject({ x: 80, y: 100, width: 40, height: 32 });
  });

  test('a mark is placed by its middle', () => {
    const tick = newItem('tick', 1, 0, { x: 100, y: 100 }, style, page);
    const { x, y, width, height } = boxOf(tick, undefined);
    expect([x + width / 2, y + height / 2]).toEqual([100, 100]);
    // Also at the corner of the page.
    expect(boxOf(newItem('dot', 1, 0, { x: 0, y: 0 }, style, page), undefined)).toMatchObject({
      x: 0,
      y: 0,
    });
  });
});

describe('bold', () => {
  test('goes into the work, and is drawn apart from the same text in regular', () => {
    const [regular, bold] = [box(1, 'Name'), box(2, 'Name', { isBold: true })];
    expect(contentOf(bold)).toMatchObject({ type: 'text', text: 'Name', bold: true });
    expect(contentOf(regular)).not.toHaveProperty('bold');
    expect(pictureOf(bold).name).not.toBe(pictureOf(regular).name);
    const { contents } = textInput({ ...emptyText, items: [regular, bold] });
    expect(contents).toHaveLength(2);
  });

  test('is taken by a new box, and never by a mark', () => {
    const wanted = { ...style, isBold: true };
    expect(newItem('text', 1, 0, { x: 0, y: 0 }, wanted, page)).toMatchObject({ isBold: true });
    expect(newItem('tick', 1, 0, { x: 0, y: 0 }, wanted, page)).not.toHaveProperty('isBold');
  });
});

describe('undo and redo', () => {
  const add = (state: TextState, item: TextBox, group?: string) =>
    change(state, upsert(state.items, item), group);

  test('go back and forth one action at a time', () => {
    let state = add(emptyText, box(1, 'one'));
    state = add(state, box(2, 'two'));
    state = undoText(state, 'undo');
    expect(texts(state)).toEqual(['one']);
    state = undoText(state, 'redo');
    expect(texts(state)).toEqual(['one', 'two']);
    expect(undoText(state, 'redo')).toBe(state);
  });

  test('one gesture, or typing in one box, is one action', () => {
    let state = add(emptyText, box(1, 'o'), 'typing');
    state = add(state, box(1, 'on'), 'typing');
    state = add(state, box(1, 'one'), 'typing');
    expect(texts(state)).toEqual(['one']);
    expect(texts(undoText(state, 'undo'))).toEqual([]);
  });

  test('a new action forgets what was undone', () => {
    let state = undoText(add(emptyText, box(1, 'one')), 'undo');
    state = add(state, box(2, 'two'));
    expect(state.future).toEqual([]);
  });

  test('shows the page where something changed', () => {
    let state = add(emptyText, box(1, 'one', { page: 3 }));
    state = { ...state, page: 0 };
    expect(undoText(state, 'undo').page).toBe(3);
  });

  test('a correction by the tool is not an action', () => {
    const state = add(emptyText, box(1, 'one'));
    const moved = amend(state, 1, (item) => ({ ...item, at: { x: 1, y: 1 } }));
    expect(moved.past).toBe(state.past);
    expect(moved.items[0]?.at).toEqual({ x: 1, y: 1 });
  });

  test('keeps the last actions only', () => {
    let state = emptyText;
    for (let at = 0; at < 300; at++) state = add(state, box(1, String(at)));
    expect(state.past).toHaveLength(100);
  });
});

test('the work gets text as text, each mark once, and all places', () => {
  const tick = (key: number) => newItem('tick', key, 2, { x: 50, y: 50 }, style, page);
  const items = [box(1, 'اسم', { hasPaper: true, wrap: 90 }), tick(2), tick(3)];
  const { contents, places } = textInput({ ...emptyText, items });
  expect(contents).toHaveLength(2);
  expect(contents[0]).toMatchObject({
    type: 'text',
    text: 'اسم',
    size: 10,
    direction: 'auto',
    maxWidth: 90,
    background: [1, 1, 1],
  });
  expect(places).toHaveLength(3);
  // By the corner that stays while the text grows.
  expect(places[0]).toMatchObject({ at: [100, 92], anchor: [1, 0], isContent: true });
  expect(places.map(({ content }) => content)).toEqual([0, 1, 1]);
  expect(MAX_ITEMS).toBe(500);
});
