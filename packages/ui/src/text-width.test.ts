import { describe, expect, test } from 'vitest';
import {
  boxOf,
  contentOf,
  fitted,
  realigned,
  resized,
  retyped,
  textInput,
  emptyText,
  widened,
  wordsOf,
  type TextBox,
} from './text-items.ts';

/** A box of text whose width somebody chose, by pulling at its side. */
const page = { width: 600, height: 800 };
const text = (words: string, more: Partial<TextBox> = {}): TextBox => ({
  ...{ key: 1, page: 0, kind: 'text', at: { x: 100, y: 100 }, text: words, size: 10 },
  ...{ colour: 'black', align: 'start', isBold: false, hasPaper: false, wrap: 500 },
  ...more,
});
/** As the engine measures it: two lines, the longer one 9 times as wide as the letters are large. */
const extent = [9, 3.2] as const;
const pulled = { x: 100, y: 100, width: 160, height: 32 };

describe('a width of its own', () => {
  test('keeps the size of the letters, and breaks the lines there', () => {
    const after = widened(text('Some words'), pulled);
    expect(after).toMatchObject({ size: 10, wrap: 160, width: 160, at: { x: 100, y: 100 } });
    expect(contentOf(after)).toMatchObject({ size: 10, maxWidth: 160 });
    // The box is as wide as it was pulled, and not as the longest line.
    expect(boxOf(after, extent)).toEqual({ x: 100, y: 100, width: 160, height: 32 });
  });
  test.each([
    ['start', 100],
    ['center', 135],
    ['end', 170],
  ] as const)('the words stand at the side of %s in it', (align, x) => {
    const after = widened(text('Some words', { align }), pulled);
    expect(wordsOf(after, extent)).toEqual({ x, y: 100, width: 90, height: 32 });
  });
  test('Arabic begins at its right side', () => {
    const after = widened(text('بعض الكلمات'), pulled);
    expect(after.at.x).toBe(260);
    expect(wordsOf(after, extent)).toMatchObject({ x: 170, width: 90 });
    expect(boxOf(after, extent)).toMatchObject({ x: 100, width: 160 });
  });
  test('stays while somebody types, and on the page', () => {
    const after = widened(text('Some words'), pulled);
    expect(fitted({ ...after, text: 'Some more words' }, page)).toMatchObject({
      ...{ width: 160, wrap: 160, at: { x: 100 } },
    });
    const last = fitted({ ...after, at: { x: 520, y: 100 } }, page);
    expect(boxOf(last, extent)).toMatchObject({ x: 440, width: 160 });
  });
  test('stays in its place when the words begin in another script', () => {
    const after = retyped(widened(text('Name'), pulled), 'الاسم');
    expect(boxOf(after, extent)).toMatchObject({ x: 100, width: 160 });
  });
  test('grows with the letters at a corner, and another alignment leaves the box', () => {
    const after = widened(text('Some words'), pulled);
    const larger = resized(after, { x: 100, y: 100, width: 320, height: 64 }, extent);
    expect(larger).toMatchObject({ size: 20, width: 320, wrap: 320 });
    const end = realigned(after, 'end', extent);
    expect(boxOf(end, extent)).toMatchObject({ x: 100, width: 160 });
    expect(wordsOf(end, extent)).toMatchObject({ x: 170 });
  });
  test('is the same in the file', () => {
    const after = widened(text('Some words', { align: 'end' }), pulled);
    const { contents, places } = textInput({ ...emptyText, items: [after] });
    expect(contents).toMatchObject([{ maxWidth: 160, align: 'end' }]);
    expect(places).toMatchObject([{ at: [260, 100], anchor: [1, 0] }]);
  });
});

test('without one, the words fill their box as before', () => {
  expect(wordsOf(text('Some words'), extent)).toEqual(boxOf(text('Some words'), extent));
  const after = retyped(text('Name'), 'الاسم');
  expect(after.at.x).toBe(100);
});
