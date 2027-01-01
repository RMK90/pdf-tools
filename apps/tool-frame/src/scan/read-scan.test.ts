import type { RemoteEngine, TextLayer, TextState } from '@pdf-tools/pdf-core';
import type { RecognisedPage } from '@pdf-tools/reading';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Recogniser } from '../recognise/index.ts';
import type { Signals, Task } from '../workspace.ts';
import { readScan } from './read-scan.ts';

const page = (number: number, text = 'one two\nthree', unread = 0, confidence = 0.9) =>
  ({
    page: number,
    unread,
    lines: text
      .split('\n')
      .filter((line) => line !== '')
      .map((line) => ({ words: line.split(' ').map((word) => ({ text: word, confidence })) })),
  }) as unknown as RecognisedPage;

const file = new Blob(['%PDF-']);
const done = (change: Partial<Extract<TextLayer, { outcome: 'done' }>> = {}): TextLayer => ({
  outcome: 'done',
  file,
  pages: [0],
  hadText: [],
  hadLayer: [],
  withoutWords: [],
  wasSigned: false,
  ...change,
});

let states: TextState[];
let layer: TextLayer;
const addTextLayer = vi.fn();
const engine = {
  textOnPages: () => Promise.resolve(states),
  addTextLayer: (...args: unknown[]) => {
    addTextLayer(...args);
    return Promise.resolve(layer);
  },
  readText: () =>
    Promise.resolve({ pages: states.map((_, at) => `own ${String(at)}`), unreadable: 0 }),
} as unknown as RemoteEngine;

/** Reads these pages one after another, and then waits for whoever stops it if there is a hole. */
const reads =
  (...pages: (RecognisedPage | undefined)[]): Recogniser['read'] =>
  async (_engine, _document, { pages: wanted, signal, onPage }) => {
    const { promise, reject } = Promise.withResolvers<never>();
    signal?.addEventListener('abort', () => {
      reject(signal.reason as Error);
    });
    for (const [at, one] of pages.entries()) {
      if (one === undefined) return promise;
      onPage?.(at + 1, wanted.length, one);
      await Promise.resolve();
    }
    return { languages: ['en'], pages: pages.filter((one) => one !== undefined) };
  };

let stop: AbortController;
let cancel: AbortController;
const work = (read: Recogniser['read'], onProgress = vi.fn()) => {
  const signals: Signals = { stop: stop.signal, cancelled: cancel.signal };
  const task = { ids: [1], names: ['scan.pdf'], sizes: [1] } as unknown as Task;
  const languages = { languages: ['en'], recogniser: { read, end: vi.fn() } } as const;
  return readScan(() => languages)(engine, task, onProgress, signals);
};
beforeEach(() => {
  states = ['none'];
  layer = done();
  stop = new AbortController();
  cancel = new AbortController();
  addTextLayer.mockClear();
});

test('gives the PDF and its text, and says what became of each page', async () => {
  states = ['none', 'text', 'few', 'layer', 'none'];
  layer = done({ pages: [0, 2], hadText: [1], hadLayer: [3], withoutWords: [4], wasSigned: true });
  const onProgress = vi.fn();
  const read = vi.fn(reads(page(2, 'late', 0.3), page(0), page(4, '', 0)));
  expect(await work(read, onProgress)).toEqual({
    name: 'scan-searchable.pdf',
    blob: file,
    report: {
      type: 'scan',
      outcome: 'done',
      added: [0, 2],
      unread: [2],
      hadText: [1, 3],
      withoutWords: [4],
      givenUp: [],
      notReached: [],
      wasSigned: true,
      text: 'one two\nthree\n\nown 1\n\nlate\n\nown 3',
      textName: 'scan.txt',
    },
  });
  expect(read.mock.calls[0]?.[2].pages).toEqual([0, 2, 4]);
  expect(addTextLayer.mock.calls[0]?.[1]).toMatchObject({
    languages: ['en'],
    pages: [{ page: 0 }, { page: 2 }, { page: 4 }],
  });
  expect(onProgress.mock.calls.map(([, pages]: unknown[]) => pages)).toEqual([
    { done: 0, total: 3 },
    { done: 1, total: 3 },
    { done: 2, total: 3 },
    { done: 3, total: 3 },
    undefined,
  ]);
});

test('a page of which the engine doubts every word is named, and keeps its text', async () => {
  states = ['none', 'none'];
  expect(await work(reads(page(0, 'one', 0, 0.45), page(1)))).toMatchObject({
    report: { outcome: 'done', unread: [0], text: 'one\n\none two\nthree' },
  });
});

test('reads nothing when every page has text', async () => {
  states = ['text', 'layer'];
  const read = vi.fn(reads());
  expect(await work(read)).toEqual({ report: { type: 'scan', outcome: 'has-text' } });
  expect(read).not.toHaveBeenCalled();
});

test('stopping keeps what was read, and names the rest', async () => {
  states = ['none', 'none', 'none'];
  const working = work(reads(page(1), undefined));
  setTimeout(() => {
    stop.abort();
  });
  const output = await working;
  expect(output).toMatchObject({
    blob: file,
    report: { notReached: [0, 2], text: 'one two\nthree' },
  });
  expect(addTextLayer.mock.calls[0]?.[1]).toMatchObject({ pages: [{ page: 1 }] });
});

test('cancelling keeps nothing', async () => {
  const working = work(reads(undefined));
  setTimeout(() => {
    cancel.abort();
  });
  await expect(working).rejects.toThrow();
  expect(addTextLayer).not.toHaveBeenCalled();
});

test('a page that lies on its side was read badly, and is not called empty', async () => {
  layer = { outcome: 'nothing', hadText: [], hadLayer: [], withoutWords: [0] };
  expect(await work(reads(page(0, '', 1)))).toEqual({
    report: {
      type: 'scan',
      outcome: 'no-words',
      unread: [0],
      hadText: [],
      withoutWords: [],
      givenUp: [],
      notReached: [],
    },
  });
});

test('a page that was given up is named as that alone, and the others are read', async () => {
  states = ['none', 'none', 'none'];
  layer = done({ pages: [0, 2], withoutWords: [1] });
  const given = { ...page(1, '', 1), nothing: 'given-up' } as const;
  expect(await work(reads(page(0), given, page(2)))).toMatchObject({
    blob: file,
    report: {
      outcome: 'done',
      added: [0, 2],
      givenUp: [1],
      ...{ unread: [], withoutWords: [], notReached: [] },
      text: 'one two\nthree\n\none two\nthree',
    },
  });
});

test('the words over the page have no vowel marks, so that a search finds them, and the text keeps them', async () => {
  const output = await work(reads(page(0, 'فَتَحَتِ المكــتبة\nبَابًا ٍ')));
  const [, written] = addTextLayer.mock.calls[0] as [number, { pages: RecognisedPage[] }];
  const words = written.pages.flatMap(({ lines }) => lines.map((line) => line.words));
  expect(words.map((line) => line.map(({ text }) => text))).toEqual([
    ['فتحت', 'المكتبة'],
    ['بابا'],
  ]);
  expect(output).toMatchObject({ report: { text: 'فَتَحَتِ المكــتبة\nبَابًا ٍ' } });
});

test('why nothing was found is said only where a page gave a reason', async () => {
  layer = { outcome: 'nothing', hadText: [], hadLayer: [], withoutWords: [0, 1] };
  states = ['none', 'none'];
  const empty = page(0, '', 0);
  expect(await work(reads(empty, page(1, '', 0)))).not.toHaveProperty('report.reason');
  const turned: RecognisedPage = { ...page(1, '', 1), nothing: 'turned' };
  expect(await work(reads(empty, turned))).toMatchObject({ report: { reason: 'turned' } });
  const others: RecognisedPage = { ...page(0, '', 1), nothing: 'other-letters' };
  expect(await work(reads(others, turned))).toMatchObject({ report: { reason: 'other-letters' } });
});

test('a copy that does not pass its check is kept back, and its text is not', async () => {
  layer = { outcome: 'refused', reason: 'look', page: 0 };
  expect(await work(reads(page(0)))).toEqual({
    report: {
      type: 'scan',
      outcome: 'refused',
      page: 0,
      unread: [],
      hadText: [],
      withoutWords: [],
      givenUp: [],
      notReached: [],
      text: 'one two\nthree',
      textName: 'scan.txt',
    },
  });
});
