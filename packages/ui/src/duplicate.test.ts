import { describe, expect, test } from 'vitest';
import { besideBox } from './placement.ts';
import { emptyText, duplicateText, undoText, type TextBox } from './text-items.ts';
import { duplicateDrawing, emptyDrawn, undoDrawn, type Drawing } from './editor/draw/drawn.ts';

const page = { width: 600, height: 800 };

describe('the place of another one like it', () => {
  const box = { x: 100, y: 100, width: 120, height: 40 };
  test('is a little further right and down, so that both are seen', () => {
    expect(besideBox(box, page)).toEqual({ ...box, x: 112, y: 112 });
  });
  test('goes the other way at the end of the page, and never lies exactly over the first', () => {
    const last = { ...box, x: 480, y: 760 };
    expect(besideBox(last, page)).toEqual({ ...box, x: 468, y: 748 });
  });
  test('stays on the page for something as wide as that', () => {
    const wide = { x: 0, y: 300, width: 600, height: 40 };
    expect(besideBox(wide, page)).toEqual({ ...wide, y: 312 });
  });
});

describe('a text', () => {
  const text: TextBox = {
    ...{ key: 1, page: 0, kind: 'text', at: { x: 50, y: 60 }, text: 'Ann', size: 12 },
    ...{ colour: 'blue', align: 'start', isBold: true, hasPaper: false, wrap: 300 },
  };
  const before = { ...emptyText, items: [text] };
  test('is there twice, and one undo takes the second one back', () => {
    const after = duplicateText(before, 1, 2, [3, 1.6], page);
    expect(after.items).toHaveLength(2);
    expect(after.items[1]).toMatchObject({ ...text, key: 2, at: { x: 62, y: 72 } });
    expect(undoText(after, 'undo').items).toEqual([text]);
  });
  test('that is not there changes nothing', () => {
    expect(duplicateText(before, 9, 2, [3, 1.6], page)).toBe(before);
  });
});

describe('a drawing', () => {
  const oval: Drawing = {
    ...{ key: 1, page: 0, kind: 'oval', colour: 'red', line: 'thin', fill: 'yellow' },
    box: { x: 100, y: 100, width: 60, height: 30 },
  };
  const before = { ...emptyDrawn, items: [oval] };
  test('is there twice, and one undo takes the second one back', () => {
    const after = duplicateDrawing(before, 1, 2, page);
    expect(after.items[1]).toEqual({ ...oval, key: 2, box: { ...oval.box, x: 112, y: 112 } });
    expect(undoDrawn(after, 'undo').items).toEqual([oval]);
  });
});
