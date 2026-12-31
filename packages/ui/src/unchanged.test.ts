import type { ToolRunner } from '@pdf-tools/tools';
import { describe, expect, test } from 'vitest';
import type { FileEntry, OptionValues, PictureFormat, PixelSize, ToolState } from './model.ts';
import { editPages, initialPages, type PageEdit } from './pages.ts';
import { isRearranged, suggestedFormat, unchangedProblem } from './unchanged.ts';

const shapes = Array.from({ length: 4 }, () => ({ width: 1, height: 1 }));
const picture = (format?: PictureFormat, pixels: PixelSize = { width: 200, height: 100 }) =>
  ({
    key: String(Math.random()),
    file: new File([], 'a'),
    state: {
      type: 'ready',
      pages: 1,
      thumbnail: undefined,
      pixels,
      ...(format === undefined ? {} : { format }),
    },
  }) as FileEntry;
const stateOf = (files: readonly FileEntry[], ...edits: readonly PageEdit[]): ToolState => ({
  files,
  job: { type: 'idle' },
  pages: edits.reduce((pages, edit) => editPages(pages, edit).state, initialPages(shapes)),
  form: undefined,
  properties: undefined,
  notice: undefined,
});
const run = (operation: ToolRunner['operation']): ToolRunner => ({
  kind: 'browser',
  operation,
  minFiles: 1,
});
const problem = (
  operation: ToolRunner['operation'],
  state: ToolState,
  options: OptionValues = {},
  box?: { x: number; y: number; width: number; height: number },
) => unchangedProblem(run(operation), state, options, box);

const rotate = (turn: -90 | 90): PageEdit => ({ type: 'rotate', pages: [0], turn });
const move = (from: number, to: number): PageEdit => ({ type: 'move', from, to });

describe('nothing is made from nothing', () => {
  test('rotate waits for a turn, also when it was taken back', () => {
    expect(problem('rotate', stateOf([picture()]))).toBe('rotate.needsOne');
    expect(problem('rotate', stateOf([picture()], rotate(90)))).toBeUndefined();
    expect(problem('rotate', stateOf([picture()], rotate(90), rotate(-90)))).toBe(
      'rotate.needsOne',
    );
  });

  test('reorder waits for a move, a turn or a deletion', () => {
    expect(problem('reorder', stateOf([picture()]))).toBe('reorder.needsOne');
    expect(problem('reorder', stateOf([picture()], move(0, 2)))).toBeUndefined();
    expect(problem('reorder', stateOf([picture()], move(0, 2), move(2, 0)))).toBe(
      'reorder.needsOne',
    );
    expect(problem('reorder', stateOf([picture()], rotate(90)))).toBeUndefined();
    const removal: PageEdit = { type: 'remove', positions: [1] };
    expect(problem('reorder', stateOf([picture()], removal))).toBeUndefined();
  });

  test.each([
    ['the whole picture', { shape: 'free', format: 'same' }, 100, 'picture.needsBox'],
    ['a part', { shape: 'free', format: 'same' }, 90, undefined],
    ['its own format', { shape: 'free', format: 'jpg' }, 100, 'picture.needsBox'],
    ['another format', { shape: 'free', format: 'png' }, 100, undefined],
    ['a circle', { shape: 'round', format: 'same' }, 100, undefined],
    ['pixels', { shape: 'pixels', width: 20, height: 10, format: 'same' }, 100, undefined],
  ])('crop-image with %s', (_, options, height, expected) => {
    const box = { x: 0, y: 0, width: 200, height };
    expect(problem('crop-image', stateOf([picture('jpg')]), options, box)).toBe(expected);
  });

  test.each([
    [{ width: 0, height: 0, kilobytes: 0 }, 'picture.needsSize'],
    [{ width: 200, height: 0, kilobytes: 0 }, 'picture.needsSize'],
    [{ width: 100, height: 0, kilobytes: 0 }, undefined],
    [{ width: 0, height: 0, kilobytes: 50 }, undefined],
  ])('resize-image with %j', (options, expected) => {
    expect(problem('resize-image', stateOf([picture('jpg')]), options)).toBe(expected);
  });

  test('convert-image waits while every file has the format', () => {
    const jpgs = [picture('jpg'), picture('jpg')];
    expect(problem('convert-image', stateOf(jpgs), { format: 'jpg' })).toBe('picture.needsFormat');
    expect(problem('convert-image', stateOf(jpgs), { format: 'png' })).toBeUndefined();
    const mixed = [picture('jpg'), picture('png')];
    expect(problem('convert-image', stateOf(mixed), { format: 'jpg' })).toBeUndefined();
    // Such as HEIC, or a JPG by the name of ".jfif".
    expect(problem('convert-image', stateOf([picture()]), { format: 'jpg' })).toBeUndefined();
  });

  test('other tools do not wait', () => {
    expect(problem('compress-image', stateOf([picture('jpg')]))).toBeUndefined();
  });
});

test.each<[readonly (PictureFormat | undefined)[], PictureFormat]>([
  [['jpg'], 'png'],
  [['png'], 'jpg'],
  [['webp'], 'jpg'],
  [['jpg', 'jpg'], 'png'],
  [['jpg', 'png'], 'jpg'],
  [[undefined], 'jpg'],
  [['jpg', 'png', 'webp'], 'jpg'],
])('for %j the choice begins with %s', (formats, expected) => {
  expect(suggestedFormat(formats.map((format) => picture(format)))).toBe(expected);
});

test('a file is rearranged with pages from elsewhere, and no longer once they are taken back', () => {
  const insert: PageEdit = { type: 'insert', at: 4, shapes: [{ width: 1, height: 1 }] };
  const isChanged = (...edits: readonly PageEdit[]) =>
    isRearranged(edits.reduce((pages, edit) => editPages(pages, edit).state, initialPages(shapes)));
  expect(isChanged(insert)).toBe(true);
  expect(isChanged(insert, { type: 'undo' })).toBe(false);
  expect(isChanged(insert, { type: 'remove', positions: [4], leaves: true })).toBe(false);
  // As many pages as before, and one of them from elsewhere.
  expect(isChanged(insert, { type: 'remove', positions: [3], leaves: true })).toBe(true);
});
