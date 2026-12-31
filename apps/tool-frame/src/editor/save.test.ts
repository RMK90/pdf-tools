import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import { editPages, initialPages, type PageEdit, type StampInput } from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, expect, test, vi } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { writtenFonts, writtenLines } from '../../../../fixtures/written-text.ts';
import type { Task } from '../workspace.ts';
import { saveEdited } from './save.ts';

let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

/** A text on each of the given pages of the file, by number from 0. */
const texts = (...pages: readonly number[]): StampInput => ({
  contents: pages.map((page) => ({
    ...{ type: 'text', text: `Typed on ${String(page + 1)}`, size: 12, color: [0, 0, 0] },
    ...{ direction: 'auto', align: 'start', maxWidth: 300 },
  })),
  places: pages.map((page, content) => ({
    ...{ content, page, at: [100, 300] as const, anchor: [0, 0] as const, isContent: true },
  })),
});

interface Edits {
  readonly stamps?: StampInput;
  readonly moves?: readonly PageEdit[];
  /** By the name of the field. */
  readonly answers?: Readonly<Record<string, string>>;
  readonly options?: Task['options'];
}

/** Saves a file of the fixtures after some edits, and opens the result. */
async function edited(name: string, { stamps, moves = [], answers = {}, options = {} }: Edits) {
  const { make, password } = fixture(name);
  const engine = {
    ...nodeEngine(),
    // Blobs in place of sources, as in a browser. It opens each file by itself.
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const sources = files.map(async ({ file, promised }) => {
        const source = bytesSource(new Uint8Array(await file.arrayBuffer()));
        return { source, promised };
      });
      const looking = createMupdfEngine();
      const like = looking.open(bytesSource(make()), password);
      return looking.lookAgain(await Promise.all(sources), like);
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const id = await engine.open(new Blob([make().slice()]), password);
  const sizes = await engine.pageSizes(id);
  const pages = moves.reduce(
    (state, edit) => editPages(state, edit).state,
    initialPages(sizes.map(([width, height]) => ({ width, height }))),
  );
  const { fields } = await engine.formFields(id);
  const formValues = Object.fromEntries(
    fields.flatMap(({ key, name }) => (name in answers ? [[key, answers[name] ?? '']] : [])),
  );
  const used = {
    fillForm: vi.spyOn(engine, 'fillForm'),
    stamp: vi.spyOn(engine, 'stamp'),
    assemble: vi.spyOn(engine, 'assemble'),
    close: vi.spyOn(engine, 'close'),
  };
  const shares: number[] = [];
  const task: Task = {
    ...{ ids: [id], files: [], names: ['report.pdf'], sizes: [5], options, pages },
    input: { ...(stamps && { stamps }), ...(fields.length > 0 && { formValues }) },
  };
  const result = await saveEdited(engine, task, (share) => shares.push(share));
  const bytes = new Uint8Array(await result.blob.arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return { name: result.name, pdf, used, shares, password };
}

const linesOf = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) => {
    const lines = writtenLines(pdf.loadPage(page));
    return [lines[0], ...lines.filter((line) => line.startsWith('Typed'))];
  });
const title = (pdf: mupdf.PDFDocument) => {
  const found = pdf.getTrailer().get('Info', 'Title');
  return found.isString() ? found.asString() : undefined;
};
/** The last page comes first. */
const lastFirst: PageEdit = { type: 'move', from: 2, to: 0 };

test('a text stays on its page when the page moves', async () => {
  const { name, pdf } = await edited('form-pages', { stamps: texts(2, 0), moves: [lastFirst] });
  expect(name).toBe('report-edited.pdf');
  expect(linesOf(pdf)).toEqual([
    ['Form page 3', 'Typed on 3'],
    ['Form page 1', 'Typed on 1'],
    ['Form page 2'],
  ]);
});

test('each font is in the file once, also after pages moved', async () => {
  const { pdf } = await edited('form-pages', { stamps: texts(0, 1, 2), moves: [lastFirst] });
  const used = [0, 1, 2].flatMap((page) => writtenFonts(pdf.loadPage(page) as mupdf.PDFPage));
  expect(new Set(used).size).toBe(1);
  let files = 0;
  for (let object = 1; object < pdf.countObjects(); object++) {
    const found = pdf.newIndirect(object).resolve();
    if (found.isDictionary() && !found.get('FontFile2').isNull()) files++;
  }
  expect(files).toBe(1);
});

test('without a move, only the page is written on, and the rest of the file stays', async () => {
  const { pdf, used } = await edited('structure', { stamps: texts(1) });
  expect(used.assemble).not.toHaveBeenCalled();
  expect(linesOf(pdf)[1]).toContain('Typed on 2');
  const source = mupdf.Document.openDocument(
    fixture('structure').make(),
    'application/pdf',
  ).asPDF();
  expect(title(pdf)).toBe(source && title(source));
});

test('pages that were moved there and back again are not made anew', async () => {
  const back: PageEdit = { type: 'move', from: 0, to: 2 };
  const { used } = await edited('form-pages', { stamps: texts(0), moves: [lastFirst, back] });
  expect(used.assemble).not.toHaveBeenCalled();
});

test('without a text, only the pages change their order', async () => {
  const { pdf, used } = await edited('form-pages', { moves: [lastFirst] });
  expect(used.stamp).not.toHaveBeenCalled();
  expect(linesOf(pdf)).toEqual([['Form page 3'], ['Form page 1'], ['Form page 2']]);
});

test('a file with a password keeps it, and every copy is closed', async () => {
  const { pdf, password, used } = await edited('encrypted-aes-256', {
    stamps: texts(0),
    moves: [{ type: 'move', from: 0, to: 1 }],
  });
  expect(pdf.needsPassword()).toBe(true);
  expect(pdf.authenticatePassword(password ?? '-')).toBeGreaterThan(0);
  expect(linesOf(pdf)[1]).toContain('Typed on 1');
  // The copy with the text, and the new document made of it.
  expect(used.close).toHaveBeenCalledTimes(2);
});

test('progress goes from the text to the pages, and never back', async () => {
  const { shares } = await edited('form-pages', { stamps: texts(0, 1), moves: [lastFirst] });
  expect(shares).toEqual(shares.toSorted((one, other) => one - other));
  expect(shares.at(-1)).toBeLessThanOrEqual(1);
});

const answersOf = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf
      .loadPage(page)
      .getWidgets()
      .filter((widget) => widget.isText())
      .map((widget) => widget.getValue()),
  );

test('fields come first, then what lies on the pages, then their order, in one file', async () => {
  const { pdf, used } = await edited('form-pages', {
    answers: { name: 'Mona' },
    stamps: texts(1),
    moves: [lastFirst],
  });
  const order = [used.fillForm, used.stamp, used.assemble].map(
    ({ mock }) => mock.invocationCallOrder[0] ?? 0,
  );
  expect(order).toEqual(order.toSorted((one, other) => one - other));
  expect(order).not.toContain(0);
  expect(answersOf(pdf).flat()).toContain('Mona');
  expect(linesOf(pdf).flat()).toContain('Typed on 2');
  // Every copy on the way is closed: with the answers, with the text, and the new document.
  expect(used.close).toHaveBeenCalledTimes(3);
});

test('no copy is made for a part that has nothing to save', async () => {
  const { used } = await edited('form-pages', { answers: { name: 'Mona' } });
  expect(used.stamp).not.toHaveBeenCalled();
  expect(used.assemble).not.toHaveBeenCalled();
});
