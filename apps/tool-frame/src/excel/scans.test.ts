import type { ExcelFile, RemoteEngine, TextState } from '@pdf-tools/pdf-core';
import { toolContent } from '@pdf-tools/i18n';
import type { RecognisedPage } from '@pdf-tools/reading';
import type { WordScanMode } from '@pdf-tools/ui';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Recogniser } from '../recognise/index.ts';
import type { Operation, Task } from '../workspace.ts';
import { startExcel } from './index.ts';
import { doubtfulNumbers } from './scans.ts';

const page = (number: number, text = '1,204', confidence = 0.9) =>
  ({
    ...{ page: number, unread: 0 },
    lines: [{ words: [{ text, confidence, box: [0, 0, 20, 8] }] }],
  }) as unknown as RecognisedPage;

const made = {
  ...{ outcome: 'done', file: new Blob(['PK']), sheets: 1, byFile: 0, unsure: [] },
  ...{ tables: [0], scans: [], forms: [], unreadable: [], differs: [] },
} as unknown as ExcelFile;

const labels = toolContent['pdf-to-excel']?.labels.en;
if (labels === undefined) throw new Error('The tool has no texts');
let states: TextState[];
const toExcel = vi.fn();
const engine = {
  textOnPages: () => Promise.resolve(states),
  toExcel: (...args: unknown[]) => {
    toExcel(...args);
    return Promise.resolve(made);
  },
} as unknown as RemoteEngine;
const read = vi.fn<Recogniser['read']>((_engine, _document, { pages, onPage }) => {
  const all = pages.map((number) => page(number));
  for (const [at, one] of all.entries()) onPage?.(at + 1, all.length, one);
  return Promise.resolve({ languages: ['en'], pages: all });
});
const loaded = () => ({ languages: ['en'], recogniser: { read, end: vi.fn() } });
const scan = { mode: {} as WordScanMode, loaded };

const task = (options: Record<string, string> = {}, id = 1) =>
  ({ ids: [id], names: ['scan.pdf'], sizes: [1], options }) as unknown as Task;
const signals = () => ({
  stop: new AbortController().signal,
  cancelled: new AbortController().signal,
});
const started = (...scans: [] | [typeof scan]) => {
  const operate = startExcel('en', labels, ...scans).setup.operate as Operation;
  return (one: Task) => operate(engine, one, vi.fn(), signals());
};
const givenAt = (call: number) =>
  (toExcel.mock.calls[call]?.[2] as RecognisedPage[]).map((one) => one.page);

beforeEach(() => {
  // As in a build with the page for scans.
  vi.stubGlobal('__SCAN_TABLES__', true);
  states = ['none', 'text', 'none'];
  toExcel.mockClear();
  read.mockClear();
});

test('without the page for scans, nothing is read', async () => {
  const work = started();
  const output = await work(task());
  expect(read).not.toHaveBeenCalled();
  expect(givenAt(0)).toEqual([]);
  expect(output).not.toHaveProperty('report.reading');
});

test('scans are read first, and once for the tables and the whole pages', async () => {
  const work = started(scan);
  const output = await work(task());
  expect(output).toMatchObject({
    name: 'scan.xlsx',
    report: { type: 'excel', reading: { read: [0, 2], givenUp: [], notReached: [], doubtful: [] } },
  });
  expect(givenAt(0)).toEqual([0, 2]);
  await work(task({ what: 'rows' }));
  expect(read).toHaveBeenCalledOnce();
  expect(givenAt(1)).toEqual([0, 2]);
  // Another file is another matter.
  await work(task({}, 2));
  expect(read).toHaveBeenCalledTimes(2);
});

test('pages with a number that was read with doubt are named, and those with such a word are not', () => {
  const pages = [page(0), page(1, '8', 0.2), page(2, 'Tin', 0.1), page(3, '٤٥', 0.1)];
  expect(doubtfulNumbers(pages)).toEqual([1, 3]);
  // "231%" where the others of its column have a point.
  const column = ['12.5%', '231%', '30.4%', '34.0%'].map((text, at) => ({
    ...{ baseline: at * 12 + 8 },
    words: [{ text, confidence: 0.9, box: [0, at * 12, 20, at * 12 + 8] }],
  }));
  const lost = { ...page(4), lines: column } as unknown as RecognisedPage;
  expect(doubtfulNumbers([page(0), lost])).toEqual([4]);
});

test('a second language on a page is named as that', async () => {
  const lines = [
    ...['The total amount of the year', 'Sales by quarter', 'Date of the first price'],
    ...['Ausgaben der Bibliothek', 'Monat Einnahmen', 'Januar', 'Februar', 'Marz'],
  ].map((text) => ({
    words: text.split(' ').map((word) => ({ text: word, confidence: 0.9, box: [0, 0, 20, 8] })),
  }));
  read.mockImplementationOnce((_engine, _document, { onPage }) => {
    const one = { ...page(0), lines } as unknown as RecognisedPage;
    onPage?.(1, 1, one);
    return Promise.resolve({ languages: ['en'], pages: [one] });
  });
  expect(await started(scan)(task())).toMatchObject({
    report: { reading: { better: 'de', isPart: true } },
  });
});

test('a scan in another language than the one that was read is named', async () => {
  const words = ['Monat', 'Umsatz', 'Ergebnis', 'Januar', 'Februar', 'Mérz', '23,1'];
  read.mockImplementationOnce((_engine, _document, { onPage }) => {
    const one = page(0);
    const german = {
      ...one,
      lines: [{ words: words.map((text) => ({ text, confidence: 0.9, box: [0, 0, 20, 8] })) }],
    } as unknown as RecognisedPage;
    onPage?.(1, 1, german);
    return Promise.resolve({ languages: ['en'], pages: [german] });
  });
  expect(await started(scan)(task())).toMatchObject({ report: { reading: { better: 'de' } } });
  expect(await started(scan)(task())).not.toHaveProperty('report.reading.better');
});
