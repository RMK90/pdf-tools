import type { ToolRunner } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import type { FileEntry, ToolState } from './model.ts';
import { editPages, initialPages, type PageEdit } from './pages.ts';
import { willDo } from './will.ts';

const file = (pages: number, type: 'ready' | 'opening' = 'ready') =>
  ({
    key: String(Math.random()),
    file: new File([], 'a.pdf'),
    state: type === 'ready' ? { type, pages, thumbnail: undefined } : { type },
  }) as FileEntry;
const shapes = Array.from({ length: 8 }, () => ({ width: 1, height: 1 }));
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
const toggle = (position: number): PageEdit => ({ type: 'toggle', position });

test.each([
  ['merge', stateOf([file(3), file(4)]), {}, { key: 'will.pages', count: 7 }],
  ['extract-pages', stateOf([file(8)], toggle(1), toggle(2)), {}, { key: 'will.pages', count: 2 }],
  [
    'extract-pages',
    stateOf([file(8)], toggle(1), toggle(2)),
    { separate: true },
    { key: 'will.files', count: 2 },
  ],
  ['delete-pages', stateOf([file(8)], toggle(0)), {}, { key: 'will.pages', count: 7 }],
  [
    'rotate',
    stateOf([file(8)], { type: 'rotate', pages: [0, 3], turn: 90 }),
    {},
    { key: 'will.turned', count: 2 },
  ],
  ['pdf-to-images', stateOf([file(8)]), {}, { key: 'will.pictures', count: 8 }],
  ['pdf-to-images', stateOf([file(8)], toggle(4)), {}, { key: 'will.picture' }],
  ['compress', stateOf([file(8)]), {}, { key: 'will.pdf' }],
  [
    'split',
    stateOf([file(8)], {
      type: 'parts',
      edit: { type: 'preset', preset: 'every', every: 3 },
    }),
    {},
    { key: 'will.files', count: 3 },
  ],
] as const)('%s says what it will make', (operation, state, options, expected) => {
  expect(willDo(run(operation), state, options)).toEqual(expected);
});

test('says nothing before every file is open', () => {
  expect(willDo(run('merge'), stateOf([file(3), file(1, 'opening')]), {})).toBeUndefined();
});
