import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  editPages,
  initialPages,
  keyOnCopy,
  type PageEdit,
  type StampInput,
  type WorkInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import type { Task } from '../workspace.ts';
import { saveEdited } from './save.ts';

/** Copies of pages in the saved file, each with what was done on it (docs/tools/edit-pdf-pages.md). */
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

interface Edits extends Omit<WorkInput, 'formValues'> {
  readonly moves: readonly PageEdit[];
  /** Comes after all pages of the file, before the moves. */
  readonly added?: Uint8Array<ArrayBuffer>;
  /** By the name of the field on the page that it is on, and the number of a copy. */
  readonly answers?: readonly (readonly [name: string, copy: number | undefined, value: string])[];
}

async function saved(
  file: Uint8Array<ArrayBuffer>,
  { moves, added: other, answers = [], ...input }: Edits,
) {
  const inNode = nodeEngine();
  const engine = {
    ...inNode,
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const looking = createMupdfEngine();
      const sources = files.map(async ({ file: one, promised }) => ({
        source: bytesSource(new Uint8Array(await one.arrayBuffer())),
        promised,
      }));
      return looking.lookAgain(await Promise.all(sources), looking.open(bytesSource(file)));
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const openOf = new Set<DocumentId>();
  const withCopies = vi.spyOn(engine, 'openWithCopies');
  const shapesOf = async (id: DocumentId) =>
    (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
  const id = await engine.open(new Blob([file.slice()]));
  let pages = initialPages(await shapesOf(id));
  const added: NonNullable<Task['added']>[number][] = [];
  if (other !== undefined) {
    const document = await engine.open(new Blob([other.slice()]));
    const shapes = await shapesOf(document);
    const numbers = { first: pages.own, count: shapes.length };
    added.push({ id: document, key: 'added 1', ...numbers, hasFields: true });
    pages = editPages(pages, { type: 'insert', at: pages.own, shapes }).state;
  }
  pages = moves.reduce((state, edit) => editPages(state, edit).state, pages);
  const { fields } = await engine.formFields(id);
  const formValues = Object.fromEntries(
    answers.map(([name, copy, value]) => {
      const key = fields.find((field) => field.name === name)?.key ?? '?';
      return [copy === undefined ? key : keyOnCopy(copy, key), value];
    }),
  );
  const task: Task = {
    ...{ ids: [id], files: [], names: ['report.pdf'], sizes: [5], options: {}, pages, added },
    input: { ...input, formValues },
  };
  const close = vi.spyOn(engine, 'close');
  const { blob } = await saveEdited(engine, task, () => undefined);
  for (const { value } of withCopies.mock.settledResults) openOf.add(value as DocumentId);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const again = await engine.open(new Blob([bytes]));
  const all = (await engine.formFields(again)).fields;
  const closed = new Set(close.mock.calls.map(([one]) => one));
  return {
    ...{ pdf, bytes, isClosed: [...openOf].every((one) => closed.has(one)) },
    texts: Array.from({ length: pdf.countPages() }, (_, page) =>
      pdf.loadPage(page).toStructuredText('').asText().trim(),
    ),
    fields: all.map(({ name, page, value }) => [name, page, value]),
    marksOn: (page: number) => inNode.marksOn(again, page),
  };
}
const duplicate = (...positions: number[]): PageEdit => ({ type: 'duplicate', positions });
const form = () => fixture('form-pages').make();

describe('a copy of a page', () => {
  test('has what was put on it, and not what is on its page', async () => {
    // Pages 0, 3 (a copy of 0), 1, 2.
    const { texts: seen, isClosed } = await saved(form(), {
      ...{ moves: [duplicate(0)], stamps: texts(0, 3, 2) },
    });
    expect(seen.map((text) => text.replaceAll(/\s+/g, ' '))).toEqual([
      expect.stringMatching(/^(?=.*Form page 1)(?=.*Typed on 0)(?!.*Typed on 3)/),
      expect.stringMatching(/^(?=.*Form page 1)(?=.*Typed on 3)(?!.*Typed on 0)/),
      expect.stringMatching(/^(?=.*Form page 2)(?!.*Typed)/),
      expect.stringMatching(/^(?=.*Form page 3)(?=.*Typed on 2)/),
    ]);
    expect(isClosed).toBe(true);
  });

  test('keeps answers of its own, in fields that have a name of their own', async () => {
    const { fields } = await saved(form(), {
      moves: [duplicate(1), duplicate(1)],
      answers: [
        ['name', undefined, 'First'],
        ['name', 4, 'Third'],
      ],
    });
    // The pages are 0, 1, 4, 3, 2.
    expect(fields.filter(([name]) => String(name).startsWith('name'))).toEqual([
      ['name', 1, 'First'],
      ['name_3', 2, 'Third'],
      ['name_2', 3, ''],
    ]);
  });

  test('stays when its page is deleted, and is turned and cropped alone', async () => {
    const { pdf, texts: seen } = await saved(form(), {
      moves: [
        duplicate(0),
        { type: 'rotate', pages: [1], turn: 90 },
        { type: 'remove', positions: [0], leaves: true },
      ],
      crops: [{ page: 3, share: { x: 0, y: 0, width: 0.5, height: 0.5 } }],
    });
    expect(seen).toHaveLength(3);
    expect(pdf.findPage(0).get('Rotate').asNumber()).toBe(90);
    expect(pdf.findPage(0).get('CropBox').toString()).toContain('297.5');
    expect(pdf.findPage(1).get('CropBox').isNull()).toBe(true);
  });

  test('shares letters and pictures with its page, so the file hardly grows', async () => {
    const { pdf } = await saved(form(), { moves: [duplicate(0)] });
    const content = (page: number) => pdf.findPage(page).get('Contents').toString();
    expect(content(1)).toBe(content(0));
  });

  test('of an added file has the same, beside one of the file itself', async () => {
    // Pages 0 1 2, and 3 4 5 of the same file once more. Copies: 6 of 0, and 7 of 4.
    const { texts: seen } = await saved(form(), {
      ...{ added: form(), moves: [duplicate(0, 4)], stamps: texts(6, 7, 4) },
    });
    const typed = seen.map((text) => /Typed on \d/.exec(text)?.[0]);
    expect(typed.slice(0, 7)).toEqual([
      ...[undefined, undefined, undefined, undefined],
      ...['Typed on 4', 'Typed on 6', 'Typed on 7'],
    ]);
  });

  test('can be saved alone', async () => {
    const { texts: seen } = await saved(form(), {
      ...{ moves: [duplicate(0)], stamps: texts(0, 3), only: [3] },
    });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain('Typed on 3');
  });
});

test('a mark of the file is gone from the page and stays on its copy', async () => {
  const marks = fixture('marks').make();
  const engine = createMupdfEngine();
  const own = engine.marksOn(engine.open(bytesSource(marks)), 0);
  const id = own.find(({ kind }) => kind === 'highlight')?.id ?? -1;
  const { marksOn } = await saved(marks, {
    ...{ moves: [duplicate(0)], fileMarks: [{ page: 0, id, isRemoved: true }] },
  });
  const highlights = async (page: number) =>
    (await marksOn(page)).filter(({ kind, text }) => kind === 'highlight' && text !== '').length;
  expect(await highlights(0)).toBe((await highlights(1)) - 1);
});

test('a line is changed on the copy alone, and the result is looked at', async () => {
  const bytes = linesPdf();
  const engine = createMupdfEngine();
  const { lines } = engine.textLines(engine.open(bytesSource(bytes)), 0);
  const line = lines.find(({ text }) => text.length > 12);
  if (line === undefined) throw new Error('No line');
  const copy = Object.keys(linePages).length;
  const wanted = line.text.replace(/.$/, 'n');
  const { texts: seen } = await saved(bytes, {
    ...{ moves: [duplicate(0)], lines: [{ page: copy, line: line.line, text: wanted }] },
  });
  expect(seen[0]).toContain(line.text);
  expect(seen[0]).not.toContain(wanted);
  expect(seen[1]).toContain(wanted);
  expect(seen[1]).not.toContain(line.text);
});
