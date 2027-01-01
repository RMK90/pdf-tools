import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  editPages,
  initialPages,
  type DrawnInput,
  type PageEdit,
  type StampInput,
  type WorkInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, expect, test, vi } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { writtenLines } from '../../../../fixtures/written-text.ts';
import type { Task } from '../workspace.ts';
import { blankPage } from './blank-page.ts';
import { saveEdited } from './save.ts';

/** Pages of other files in the editor: what is written on them, and what they bring along. */
let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

/** A text on each of these pages, by its number among all pages. */
const texts = (...pages: readonly number[]): StampInput => ({
  contents: pages.map((page) => ({
    ...{ type: 'text', text: `Typed on ${String(page)}`, size: 12, color: [0, 0, 0] },
    ...{ direction: 'auto', align: 'start', maxWidth: 300 },
  })),
  places: pages.map((page, content) => ({
    ...{ content, page, at: [100, 300] as const, anchor: [0, 0] as const, isContent: true },
  })),
});
/** A box around the same place of each of these pages, and a stamp of its own on it. */
const drawings = (...pages: readonly number[]): DrawnInput => ({
  contents: pages.map((page) => ({
    ...{ type: 'text', text: `Stamp ${String(page)}`, size: 12, color: [0, 0, 0] },
    ...{ direction: 'auto', align: 'start' },
  })),
  annotations: pages.flatMap((page, content) => [
    {
      ...{ page, kind: 'box', color: [0, 0, 0], line: 2, fill: 'yellow' },
      area: { x: 41, y: 61, width: 98, height: 28 },
    },
    { page, kind: 'stamp', content, at: [40, 100], size: [60, 20], name: 'Approved' },
  ]),
});
/** What is drawn over a page: where it is seen, and the letters in it. */
const drawnOn = (pdf: mupdf.PDFDocument, page: number) =>
  pdf
    .loadPage(page)
    .getAnnotations()
    .filter((one) => ['Square', 'Stamp'].includes(one.getType()))
    .map((one) => [
      one.getType(),
      one.getBounds().map(Math.round),
      one.toDisplayList().toStructuredText('').asText().trim(),
    ]);
const blobOf = (name: string) => new Blob([fixture(name).make().slice()]);

interface Edits extends Omit<WorkInput, 'formValues'> {
  /** Files whose pages are put in, one after the other, each before the page at a position. */
  readonly added: readonly (readonly [file: Blob, at: number])[];
  readonly moves?: readonly PageEdit[];
  /** By the name of the field, and the file that has it: 0 is the one that was opened. */
  readonly answers?: readonly (readonly [file: number, name: string, value: string])[];
}

/** Saves "form-pages", which has three pages, with pages of other files. */
async function saved({ added, moves = [], answers = [], ...input }: Edits, own = 'form-pages') {
  const { make, password } = fixture(own);
  const engine = {
    ...nodeEngine(),
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      const looking = createMupdfEngine();
      const like = looking.open(bytesSource(make()), password);
      return looking.lookAgain(await Promise.all(sources), like);
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const shapesOf = async (id: number) =>
    (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
  const id = await engine.open(blobOf(own), password);
  let pages = initialPages(await shapesOf(id));
  const files: NonNullable<Task['added']>[number][] = [];
  for (const [file, at] of added) {
    const other = await engine.open(file);
    const shapes = await shapesOf(other);
    const { kind } = await engine.formFields(other);
    const numbers = { first: pages.shapes.length, count: shapes.length };
    const key = `added ${String(files.length + 1)}`;
    files.push({ id: other, key, ...numbers, hasFields: kind === 'fields' });
    pages = editPages(pages, { type: 'insert', at, shapes }).state;
  }
  pages = moves.reduce((state, edit) => editPages(state, edit).state, pages);
  const formValues: Record<string, string> = {};
  for (const [at, name, value] of answers) {
    const file = files[at - 1];
    const { fields } = await engine.formFields(file?.id ?? id);
    const key = fields.find((field) => field.name === name)?.key ?? '?';
    formValues[file === undefined ? key : `${file.key}:${key}`] = value;
  }
  const used = {
    ...{ fillForm: vi.spyOn(engine, 'fillForm'), stamp: vi.spyOn(engine, 'stamp') },
    close: vi.spyOn(engine, 'close'),
  };
  const shares: number[] = [];
  const task: Task = {
    ...{ ids: [id], files: [], names: ['report.pdf'], sizes: [5], options: {}, pages },
    added: files.filter(({ first, count }) =>
      pages.items.some(({ page }) => page >= first && page < first + count),
    ),
    input: { ...input, formValues },
  };
  const result = await saveEdited(engine, task, (share) => shares.push(share));
  const bytes = new Uint8Array(await result.blob.arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const isLocked = pdf.needsPassword();
  if (isLocked) pdf.authenticatePassword(password ?? '-');
  const { fields } = await engine.formFields(await engine.open(new Blob([bytes]), password));
  return {
    ...{ name: result.name, pdf, used, shares, isLocked },
    lines: Array.from({ length: pdf.countPages() }, (_, page) => {
      const lines = writtenLines(pdf.loadPage(page));
      return [lines[0], ...lines.filter((line) => line.startsWith('Typed'))].filter(Boolean);
    }),
    fields: fields.map(({ name, page, value }) => [name, page, value]),
  };
}

test('pages of another file stand where they were put, and what was typed on them is there', async () => {
  const { name, lines, used, shares } = await saved({
    added: [[blobOf('collision-first'), 1]],
    stamps: texts(4, 0, 3),
  });
  expect(name).toBe('report-edited.pdf');
  expect(lines).toEqual([
    ['Form page 1', 'Typed on 0'],
    ['The first file, page 1', 'Typed on 3'],
    ['The first file, page 2', 'Typed on 4'],
    ['Form page 2'],
    ['Form page 3'],
  ]);
  // The copies of both files, and the new document.
  expect(used.close).toHaveBeenCalledTimes(3);
  expect(shares).toEqual(shares.toSorted((one, other) => one - other));
});

test('fields with the same name keep their own answers, and none is lost', async () => {
  const { fields } = await saved({
    added: [
      [blobOf('collision-first'), 3],
      [blobOf('collision-first'), 5],
    ],
    answers: [
      [0, 'name', 'Mona'],
      [1, 'name', 'Omar'],
    ],
  });
  expect(fields.filter(([name]) => String(name).startsWith('name'))).toEqual([
    ['name', 1, 'Mona'],
    ['name_2', 3, 'Omar'],
    ['name_3', 5, 'Value of the first file'],
  ]);
  expect(fields.filter(([name]) => String(name).endsWith('city'))).toHaveLength(2);
});

test('made permanent, the answers of every file are part of the pages', async () => {
  const { fields, pdf, used } = await saved({
    added: [
      [blobOf('collision-first'), 3],
      [blankPage({ width: 200, height: 300 }), 0],
    ],
    flattens: true,
  });
  expect(fields).toEqual([]);
  expect(pdf.loadPage(4).toStructuredText('').asText()).toContain('Value of the first file');
  // There is nothing to fill in on an empty page.
  expect(used.fillForm).toHaveBeenCalledTimes(2);
});

test('an empty page can be written on and turned', async () => {
  const { pdf, lines } = await saved({
    added: [[blankPage({ width: 400, height: 600 }), 3]],
    stamps: texts(3),
    moves: [{ type: 'rotate', pages: [3], turn: 90 }],
  });
  expect(lines[3]).toEqual(['Typed on 3', 'Typed on 3']);
  expect(pdf.loadPage(3).getBounds()).toEqual([0, 0, 600, 400]);
});

test('bookmarks of both files lead to their pages', async () => {
  const { pdf } = await saved({ added: [[blobOf('collision-second'), 0]] });
  const all = (pdf.loadOutline() ?? []).flatMap((one) => [one, ...(one.down ?? [])]);
  expect(all.find(({ title }) => title?.startsWith('Start of the second'))?.page).toBe(0);
  expect(all.length).toBeGreaterThan(2);
});

test('added pages that were taken back leave the file as it was', async () => {
  const { pdf, used } = await saved({
    added: [[blobOf('collision-first'), 0]],
    moves: [{ type: 'undo' }],
    stamps: texts(0, 3),
  });
  expect(pdf.countPages()).toBe(3);
  expect(used.stamp).toHaveBeenCalledTimes(1);
  expect(used.stamp.mock.calls[0]?.[2]).toHaveLength(1);
});

test('all pages of the file itself can go, and its password stays', async () => {
  const { isLocked, lines } = await saved(
    {
      added: [[blobOf('collision-first'), 0]],
      moves: [{ type: 'remove', positions: [2, 3, 4], leaves: true }],
    },
    'encrypted-aes-256',
  );
  expect(isLocked).toBe(true);
  expect(lines[0]).toEqual(['The first file, page 1']);
});

test('chosen pages become a file of their own, with what was put on them alone', async () => {
  const input = { added: [[blobOf('collision-first'), 1]] as const, stamps: texts(0, 3, 2) };
  const { name, lines, pdf } = await saved({ ...input, only: [2, 1, 4] });
  expect(name).toBe('report-pages-3-5.pdf');
  expect(lines).toEqual([
    ['The first file, page 2'],
    ['Form page 2'],
    ['Form page 3', 'Typed on 2'],
  ]);
  const bytes = pdf.saveToBuffer('decompress').asString();
  expect(bytes).not.toContain('Form page 1');
  expect((await saved({ ...input, only: [3] })).name).toBe('report-page-2.pdf');
  expect((await saved({ ...input, only: [0, 2] })).name).toBe('report-extracted.pdf');
});

test('chosen pages can be all pages, also when nothing was changed', async () => {
  const { lines } = await saved({ added: [], only: [0, 1, 2] });
  expect(lines).toEqual([['Form page 1'], ['Form page 2'], ['Form page 3']]);
});

test('chosen pages that were only turned are turned once', async () => {
  const rotations = ({ pdf }: { pdf: mupdf.PDFDocument }) =>
    Array.from({ length: pdf.countPages() }, (_, page) =>
      pdf.findPage(page).getInheritable('Rotate').asNumber(),
    );
  const moves: readonly PageEdit[] = [{ type: 'rotate', pages: [1], turn: 90 }];
  expect(rotations(await saved({ added: [], moves, only: [0, 1] }))).toEqual([0, 90]);
  // As all pages are, when none is chosen.
  expect(rotations(await saved({ added: [], moves }))).toEqual([0, 90, 0]);
});

test('what was put on added pages that are gone is written nowhere, and the file is given as it is', async () => {
  const { lines, fields } = await saved({
    added: [[blobOf('collision-first'), 0]],
    answers: [[1, 'name', 'Omar']],
    stamps: texts(3),
    moves: [{ type: 'undo' }],
  });
  expect(lines).toEqual([['Form page 1'], ['Form page 2'], ['Form page 3']]);
  expect(JSON.stringify(fields)).not.toContain('Omar');
});

test('what is drawn on pages of both files is there after one save, where they stand and as they are turned', async () => {
  const { lines, pdf } = await saved({
    added: [[blobOf('collision-first'), 1]],
    drawn: drawings(4, 0, 3),
    stamps: texts(3),
    moves: [
      { type: 'move', from: 0, to: 4 },
      { type: 'rotate', pages: [1, 4], turn: 90 },
    ],
  });
  expect(lines.map(([first]) => first)).toEqual([
    ...['The first file, page 1', 'The first file, page 2'],
    ...['Form page 2', 'Form page 3', 'Form page 1'],
  ]);
  const upright = (number: number) => [
    ['Square', [40, 60, 140, 90], ''],
    ['Stamp', [40, 100, 100, 120], `Stamp ${String(number)}`],
  ];
  /** The same a quarter further: what was at the top is at the end of the line. */
  const turned = (number: number, page: number) => {
    const [, , width] = pdf.loadPage(page).getBounds();
    return [
      ['Square', [width - 90, 40, width - 60, 140], ''],
      ['Stamp', [width - 120, 40, width - 100, 100], `Stamp ${String(number)}`],
    ];
  };
  expect(drawnOn(pdf, 0)).toEqual(upright(3));
  expect(drawnOn(pdf, 1)).toEqual(turned(4, 1));
  expect([2, 3].flatMap((page) => drawnOn(pdf, page))).toEqual([]);
  expect(drawnOn(pdf, 4)).toEqual(turned(0, 4));
});

test('what is drawn on pages that are not saved is written nowhere', async () => {
  const input = { added: [[blobOf('collision-first'), 1]] as const, drawn: drawings(3, 0, 4) };
  const { pdf } = await saved({ ...input, only: [1, 4] });
  expect(drawnOn(pdf, 0).map(([, , text]) => text)).toEqual(['', 'Stamp 4']);
  expect(drawnOn(pdf, 1)).toEqual([]);
  expect(pdf.saveToBuffer('decompress').asString()).not.toContain('Stamp 3');
});
