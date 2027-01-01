import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { DocumentId, FileMarkChange, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { editPages, initialPages, type PageEdit, type WorkInput } from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { marksPdf, markWords } from '../../../../fixtures/marks.ts';
import type { Task } from '../workspace.ts';
import { saveEdited } from './save.ts';

/** What becomes of the marks of a file when it is saved with other work (docs/tools/edit-pdf-marks.md). */
let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});
const bytes = marksPdf();

interface Edits extends Pick<WorkInput, 'fileMarks' | 'drawn' | 'only'> {
  readonly moves?: readonly PageEdit[];
  /** The same file once more, with its pages after the others. */
  readonly isTwice?: boolean;
  /** The engine makes none of the changes. */
  readonly forgets?: boolean;
}

async function edited({ moves = [], isTwice = false, forgets = false, ...input }: Edits) {
  const inNode = nodeEngine();
  const engine = {
    ...inNode,
    changeMarks: (id: DocumentId, changes: readonly FileMarkChange[]) =>
      inNode.changeMarks(id, forgets ? [] : changes),
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const looking = createMupdfEngine();
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      return looking.lookAgain(await Promise.all(sources), looking.open(bytesSource(bytes)));
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const id = await engine.open(new Blob([bytes.slice()]));
  const shapes = (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
  let pages = initialPages(shapes);
  const added: NonNullable<Task['added']>[number][] = [];
  if (isTwice) {
    const other = await engine.open(new Blob([bytes.slice()]));
    added.push({ id: other, key: 'again', first: 3, count: 3, hasFields: false });
    pages = editPages(pages, { type: 'insert', at: 3, shapes }).state;
  }
  pages = moves.reduce((state, edit) => editPages(state, edit).state, pages);
  const task: Task = {
    ...{ ids: [id], files: [], names: ['marks.pdf'], sizes: [5], options: {}, pages, input },
    ...(added.length > 0 && { added }),
  };
  const { blob } = await saveEdited(engine, task, () => undefined);
  return new mupdf.PDFDocument(new Uint8Array(await blob.arrayBuffer()));
}
/** The engine's own list, in its order. */
const engine = createMupdfEngine();
const marks = [0, 1].map((page) => engine.marksOn(engine.open(bytesSource(bytes)), page));
const idOf = (kind: string, page = 0) => {
  const found = marks[page]?.find((one) => one.kind === kind);
  if (found === undefined) throw new Error(`No ${kind}`);
  return found.id;
};
const textsOn = (pdf: mupdf.PDFDocument, page: number) =>
  pdf
    .loadPage(page)
    .getAnnotations()
    .map((one) => [one.getType(), one.getContents()] as const);

const note = { kind: 'note', color: [1, 0, 0], at: [20, 20] } as const;

test('marks are changed before new ones come, which keep their own places', async () => {
  const pdf = await edited({
    fileMarks: [
      { page: 0, id: idOf('highlight'), isRemoved: true },
      { page: 0, id: idOf('ink'), by: [10, 10] },
      { page: 0, id: idOf('note'), text: 'Called' },
    ],
    drawn: { contents: [], annotations: [{ page: 0, ...note, text: 'A new one' }] },
  });
  const texts = textsOn(pdf, 0);
  expect(texts.some(([type]) => type === 'Highlight')).toBe(false);
  expect(texts).toContainEqual(['Text', 'Called']);
  expect(texts.at(-1)).toEqual(['Text', 'A new one']);
  expect(textsOn(pdf, 1)).toContainEqual(['Text', markWords.note]);
});

test('somebody can remove a note and write the same again', async () => {
  const pdf = await edited({
    fileMarks: [{ page: 1, id: idOf('note', 1), isRemoved: true }],
    drawn: { contents: [], annotations: [{ page: 1, ...note, text: markWords.note }] },
  });
  expect(textsOn(pdf, 1)).toEqual([
    ['Circle', ''],
    ['Text', markWords.note],
  ]);
});

test('they follow their pages, which are turned, moved, deleted or come twice', async () => {
  const pdf = await edited({
    isTwice: true,
    fileMarks: [
      { page: 0, id: idOf('highlight'), isRemoved: true },
      { page: 4, id: idOf('note', 1), by: [5, 5] },
    ],
    moves: [
      { type: 'rotate', pages: [0], turn: 90 },
      { type: 'remove', positions: [2], leaves: true },
    ],
  });
  expect(textsOn(pdf, 0).some(([type]) => type === 'Highlight')).toBe(false);
  // The same page of the other file keeps its own.
  expect(textsOn(pdf, 2)).toContainEqual(['Highlight', markWords.highlight]);
  const rectOf = (page: number) =>
    pdf
      .loadPage(page)
      .getAnnotations()
      .find((one) => one.getType() === 'Text')
      ?.getObject()
      .get('Rect')
      .toString();
  expect(rectOf(1)).toBe('[300 700 320 720]');
  expect(rectOf(3)).not.toBe(rectOf(1));
});

describe('no file is handed over', () => {
  test('in which a mark is still there', async () => {
    const fileMarks = [{ page: 0, id: idOf('highlight'), isRemoved: true }];
    await expect(edited({ fileMarks, forgets: true })).rejects.toMatchObject({
      code: 'still-there',
    });
  });
  test('in which a note says what it said before', async () => {
    const fileMarks = [{ page: 0, id: idOf('box'), text: 'Something else' }];
    await expect(edited({ fileMarks, forgets: true })).rejects.toMatchObject({
      code: 'still-there',
    });
  });
});
