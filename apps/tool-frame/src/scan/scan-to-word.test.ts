import type { RemoteEngine, TextState, WordFile } from '@pdf-tools/pdf-core';
import type { RecognisedPage } from '@pdf-tools/reading';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Recogniser } from '../recognise/index.ts';
import type { Signals, Task } from '../workspace.ts';
import { scanToWord } from './scan-to-word.ts';

const page = (number: number, lines = 1, unread = 0, confidence = 0.9) =>
  ({
    page: number,
    unread,
    lines: Array.from({ length: lines }, () => ({ words: [{ text: 'one', confidence }] })),
  }) as unknown as RecognisedPage;

const file = new Blob(['PK']);
const made = (change: Partial<Extract<WordFile, { outcome: 'done' }>> = {}): WordFile => ({
  outcome: 'done',
  file,
  scans: [],
  forms: [],
  unreadable: [],
  tables: [],
  headers: [],
  margins: [],
  differs: [],
  ...change,
});

let states: TextState[];
let word: WordFile;
const toWord = vi.fn();
const engine = {
  textOnPages: () => Promise.resolve(states),
  toWord: (...args: unknown[]) => {
    toWord(...args);
    return Promise.resolve(word);
  },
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
    return { languages: ['ar'], pages: pages.filter((one) => one !== undefined) };
  };

let stop: AbortController;
let cancel: AbortController;
const work = (read: Recogniser['read'], onProgress = vi.fn()) => {
  const signals: Signals = { stop: stop.signal, cancelled: cancel.signal };
  const task = { ids: [1], names: ['scan.pdf'], sizes: [1] } as unknown as Task;
  const loaded = { languages: ['ar', 'en'], recogniser: { read, end: vi.fn() } } as const;
  return scanToWord(() => loaded)(engine, task, onProgress, signals);
};
beforeEach(() => {
  states = ['none'];
  word = made();
  stop = new AbortController();
  cancel = new AbortController();
  toWord.mockClear();
});

test('reads the pages without text, and says what became of each', async () => {
  states = ['none', 'text', 'few', 'layer', 'none'];
  word = made({ scans: [4], tables: [1], differs: [{ page: 1 } as never] });
  const read = vi.fn(reads(page(2, 3, 0.3), page(0), page(4, 0)));
  const onProgress = vi.fn();
  expect(await work(read, onProgress)).toEqual({
    name: 'scan.docx',
    blob: file,
    report: {
      type: 'word',
      outcome: 'done',
      scans: [4],
      forms: [],
      unreadable: [],
      tables: [1],
      headers: [],
      margins: [],
      differs: [1],
      reading: {
        languages: ['ar', 'en'],
        read: [0, 2],
        unread: [2],
        withoutWords: [4],
        givenUp: [],
        notReached: [],
      },
    },
  });
  expect(read.mock.calls[0]?.[2].pages).toEqual([0, 2, 4]);
  const given = toWord.mock.calls[0]?.[1] as RecognisedPage[];
  expect(given.map((one) => one.page)).toEqual([0, 2, 4]);
  expect(onProgress).toHaveBeenCalledWith(0, { done: 0, total: 3 });
});

test('a page of which the engine doubts every word is named, and is converted', async () => {
  expect(await work(reads(page(0, 1, 0, 0.45)))).toMatchObject({
    report: { reading: { read: [0], unread: [0] } },
  });
});

test('a file with text on every page is converted as always', async () => {
  states = ['text', 'layer'];
  const read = vi.fn(reads());
  const output = await work(read);
  expect(read).not.toHaveBeenCalled();
  expect(output).toMatchObject({ name: 'scan.docx', report: { type: 'word', scans: [] } });
  expect(output).not.toHaveProperty('report.reading');
});

test('whoever stops it gets the pages that were read', async () => {
  states = ['none', 'none', 'none'];
  word = made({ scans: [1, 2] });
  const onProgress = vi.fn((_share: number, pages?: { readonly done: number }) => {
    if (pages?.done === 1)
      setTimeout(() => {
        stop.abort();
      });
  });
  expect(await work(reads(page(0), undefined), onProgress)).toMatchObject({
    report: { reading: { read: [0], notReached: [1, 2] } },
  });
  expect(toWord).toHaveBeenCalledOnce();
});

test('nobody gets anything after it was cancelled', async () => {
  const onProgress = vi.fn(() => {
    setTimeout(() => {
      cancel.abort();
    });
  });
  await expect(work(reads(undefined), onProgress)).rejects.toThrow();
  expect(toWord).not.toHaveBeenCalled();
});

test('a page that was given up is named as that alone', async () => {
  states = ['none', 'none'];
  const given = { ...page(1, 0, 1), nothing: 'given-up' } as const;
  expect(await work(reads(page(0), given))).toMatchObject({
    report: { reading: { read: [0], givenUp: [1], unread: [], withoutWords: [] } },
  });
});

test('without one word there is no file', async () => {
  word = { outcome: 'nothing', why: 'pictures' };
  expect(await work(reads(page(0, 0, 1)))).toEqual({
    report: {
      type: 'word',
      outcome: 'nothing',
      why: 'pictures',
      reading: {
        languages: ['ar', 'en'],
        read: [],
        unread: [0],
        withoutWords: [],
        givenUp: [],
        notReached: [],
      },
    },
  });
});
