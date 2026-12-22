import type { FileState, ToolState } from '@pdf-tools/ui';
import { expect, test } from 'vitest';
import { Measurements } from './measure.ts';

const idle: ToolState = {
  files: [],
  job: { type: 'idle' },
  pages: undefined,
  form: undefined,
  properties: undefined,
  notice: undefined,
};
const entry = (key: string, state: FileState) => ({ key, file: new File([], 'a.pdf'), state });
const drawn = { width: 1, height: 1, pixels: new Uint8ClampedArray(4) };

function setup() {
  let now = 0;
  const measured = new Measurements(() => now);
  return {
    measured,
    at: (time: number, state: Partial<ToolState>) => {
      now = time;
      measured.follow({ ...idle, ...state });
    },
    pictureAt: (time: number) => {
      now = time;
      measured.pictureArrived();
    },
  };
}

test('times opening from choosing a file until every file is open', () => {
  const { measured, at } = setup();
  at(100, { files: [entry('1', { type: 'opening' }), entry('2', { type: 'opening' })] });
  at(150, {
    files: [
      entry('1', { type: 'ready', pages: 1, thumbnail: undefined }),
      entry('2', { type: 'opening' }),
    ],
  });
  expect(measured.open).toBeUndefined();
  const ready = { type: 'ready', pages: 1, thumbnail: undefined } as const;
  at(400, { files: [entry('1', ready), entry('2', ready)] });
  expect(measured.open).toBe(300);
});

test('times the first picture of a page, from the grid or in the list of files', () => {
  const grid = setup();
  grid.at(100, { files: [entry('1', { type: 'opening' })] });
  grid.pictureAt(350);
  grid.pictureAt(500);
  expect(grid.measured.firstThumbnail).toBe(250);

  const list = setup();
  list.at(10, { files: [entry('1', { type: 'opening' })] });
  list.at(30, { files: [entry('1', { type: 'ready', pages: 1, thumbnail: drawn })] });
  expect(list.measured.firstThumbnail).toBe(20);
});

test('starts again with another file', () => {
  const { measured, at, pictureAt } = setup();
  at(100, { files: [entry('1', { type: 'opening' })] });
  pictureAt(200);
  at(1000, { files: [entry('2', { type: 'opening' })] });
  expect(measured.firstThumbnail).toBeUndefined();
  pictureAt(1040);
  expect(measured.firstThumbnail).toBe(40);
});

test('times the last piece of work, and only when it ends with a result', () => {
  const { measured, at } = setup();
  at(100, { job: { type: 'working', share: 0 } });
  at(300, { job: { type: 'working', share: 0.5 } });
  at(700, { job: { type: 'done', url: '', name: '', bytes: 1 } });
  expect(measured.work).toBe(600);
  at(800, { job: { type: 'working', share: 0 } });
  at(900, { job: { type: 'idle' } });
  expect(measured.work).toBe(600);
});
