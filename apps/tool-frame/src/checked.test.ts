import { EngineError, type Left, type RemoteEngine } from '@pdf-tools/pdf-core';
import { describe, expect, test } from 'vitest';
import type { Operation, Task } from './workspace.ts';
import { operations } from './operations.ts';

/** Does what it is asked, and finds in every result what the test says. */
function engineThatFinds(left: readonly Left[]) {
  const blob = new Blob(['%PDF-']);
  const promised: unknown[] = [];
  const engine = {
    setProperties: () => Promise.resolve(2),
    assemble: () => Promise.resolve(2),
    assembleEach: (_: number, groups: unknown[]) => Promise.resolve(groups.map(() => blob)),
    save: () => Promise.resolve(blob),
    close: () => Promise.resolve(),
    archive: () => Promise.resolve(blob),
    unlock: () => Promise.resolve({ file: blob, had: 'password' }),
    renderPage: () => Promise.resolve(undefined),
    compress: () => Promise.resolve({ file: blob, unchanged: false }),
    compressToSize: () => Promise.resolve({ file: blob, unchanged: false, reached: true }),
    redact: () => Promise.resolve({ outcome: 'done', file: blob, pages: [0] }),
    newDocument: () => Promise.resolve(2),
    lookAgain: (files: readonly { promised: unknown }[]) => {
      promised.push(...files.map((file) => file.promised));
      return Promise.resolve(left);
    },
  } as unknown as RemoteEngine;
  return { engine, promised };
}

const items = [0, 1, 2].map((page) => ({ page, rotation: 0 }));
const pages = { items, selected: new Set([1]), shapes: [], plan: { type: 'every', size: 1 } };
const task = (options: Task['options'] = {}): Task => ({
  ids: [1],
  files: [],
  names: ['a.pdf'],
  sizes: [5],
  options,
  pages: pages as unknown as Task['pages'],
  input: { properties: { title: 'T', author: '', subject: '', keywords: '' } },
});

const cases: readonly (readonly [
  name: keyof typeof operations,
  options: Task['options'],
  promised: unknown,
])[] = [
  ['metadata', { what: 'remove' }, { without: ['properties', 'private-notes', 'versions'] }],
  [
    'metadata',
    { what: 'edit' },
    { without: ['versions'], says: { title: 'T', author: '', subject: '', keywords: '' } },
  ],
  ['delete-pages', {}, { pages: 2 }],
  ['extract-pages', {}, { pages: 1 }],
  ['unlock', {}, { without: ['password'] }],
  ['compress', { stripMetadata: true }, { without: ['properties', 'private-notes'] }],
  [
    'compress-to-size',
    { stripMetadata: true, target: 1, unit: 'mb' },
    { without: ['properties', 'private-notes'] },
  ],
  ['images-to-pdf', {}, { without: ['camera'] }],
  [
    'redact',
    {},
    {
      without: [
        'properties',
        'private-notes',
        'thumbnails',
        'attachments',
        'scripts',
        'launch',
        'submit',
        'versions',
        'labels',
      ],
    },
  ],
];

describe('a tool that promises to take something out', () => {
  for (const [name, options, promised] of cases) {
    const run = (engine: RemoteEngine) =>
      (operations[name] as Operation)(engine, task(options), () => undefined, {
        stop: new AbortController().signal,
        cancelled: new AbortController().signal,
      });

    test(`${name} ${JSON.stringify(options)} looks at its result, and gives it`, async () => {
      const { engine, promised: asked } = engineThatFinds([]);
      expect(await run(engine)).toHaveProperty('blob');
      expect(asked).toEqual([promised]);
    });

    test(`${name} ${JSON.stringify(options)} gives no file when something is left`, async () => {
      await expect(run(engineThatFinds(['properties']).engine)).rejects.toEqual(
        new EngineError('still-there'),
      );
    });
  }
});
