import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { FormValues, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  editPages,
  initialPages,
  type PageEdit,
  type StampInput,
  type WorkInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, expect, test } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import type { Task } from '../workspace.ts';
import { saveEdited } from './save.ts';

/** The answers of a form in the editor: what becomes of them when its pages change as well. */
let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

const typed = (page: number, text: string): StampInput => ({
  contents: [
    {
      ...{ type: 'text', text, size: 12, color: [0, 0, 0] },
      ...{ direction: 'auto', align: 'start', maxWidth: 300 },
    },
  ],
  places: [{ content: 0, page, at: [100, 400], anchor: [0, 0], isContent: true }],
});

interface Edits extends Pick<WorkInput, 'stamps' | 'flattens'> {
  /** By the name of the field. */
  readonly answers?: FormValues;
  readonly moves?: readonly PageEdit[];
}

/** Fills in and saves a file of the fixtures, and opens the result. */
async function saved(name: string, { answers = {}, moves = [], ...input }: Edits) {
  const { make } = fixture(name);
  const own = nodeEngine() as unknown as RemoteEngine;
  const isOpen = new Set<number>();
  let most = 0;
  /** Counts the documents that are open at once. */
  const opens =
    <Args extends unknown[]>(making: (...args: Args) => Promise<number>) =>
    async (...args: Args) => {
      const id = await making(...args);
      most = Math.max(most, isOpen.add(id).size);
      return id;
    };
  const engine = {
    ...own,
    ...{ open: opens(own.open), fillForm: opens(own.fillForm) },
    ...{ stamp: opens(own.stamp), assemble: opens(own.assemble) },
    close: (one: Parameters<typeof own.close>[0]) => {
      isOpen.delete(one);
      return own.close(one);
    },
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      const looking = createMupdfEngine();
      return looking.lookAgain(await Promise.all(sources), looking.open(bytesSource(make())));
    },
  } satisfies RemoteEngine;
  await engine.useFonts(fonts);
  const id = await engine.open(new Blob([make().slice()]));
  const pages = moves.reduce(
    (state, edit) => editPages(state, edit).state,
    initialPages((await engine.pageSizes(id)).map(([width, height]) => ({ width, height }))),
  );
  const { fields } = await engine.formFields(id);
  const formValues = Object.fromEntries(
    fields.flatMap(({ key, name }) => (name in answers ? [[key, answers[name] ?? '']] : [])),
  );
  const task: Task = {
    ...{ ids: [id], files: [], names: ['form.pdf'], sizes: [5], options: {}, pages },
    input: { formValues, ...input },
  };
  const { blob } = await saveEdited(engine, task, () => undefined);
  const counted = { most, isOpen: isOpen.size };
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const again = await engine.open(new Blob([bytes]));
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return {
    pdf,
    /** The most documents that were open at once, and those that still are. */
    ...counted,
    text: Array.from({ length: pdf.countPages() }, (_, page) =>
      pdf.loadPage(page).toStructuredText('').asText(),
    ),
    fields: (await engine.formFields(again)).fields.map(({ name: field, page, value }) => [
      field,
      page,
      value,
    ]),
  };
}
const lastFirst: PageEdit = { type: 'move', from: 2, to: 0 };
const without = (position: number): PageEdit => ({ type: 'remove', positions: [position] });
const answers = { name: 'منى أحمد', notes: 'Second visit', size: 'Large' };

test('answers go with their page, and can still be changed there', async () => {
  const { fields, isOpen, most } = await saved('form-pages', {
    ...{ answers, moves: [lastFirst], stamps: typed(1, 'Beside it') },
  });
  expect(fields).toEqual([
    ['notes', 0, 'Second visit'],
    ['agree', 1, 'Yes'],
    ['size', 1, 'Large'],
    ['size', 2, 'Large'],
    ['name', 2, 'منى أحمد'],
  ]);
  // The file, one copy with the answers and the text, and what is made of it.
  expect([most, isOpen]).toEqual([3, 1]);
});

test('answers, text and a turn are all written into one copy, which stays the same file', async () => {
  const { fields, isOpen, most, pdf, text } = await saved('form-pages', {
    ...{ answers, stamps: typed(1, 'Beside it') },
    moves: [{ type: 'rotate', pages: [1], turn: 90 }],
  });
  expect(fields).toContainEqual(['name', 1, 'منى أحمد']);
  expect(text[1]).toContain('Beside it');
  expect(pdf.findPage(1).get('Rotate').asNumber()).toBe(90);
  // Bookmarks belong to the whole file, and are still there.
  expect(pdf.loadOutline()).not.toBeNull();
  expect([most, isOpen]).toEqual([2, 1]);
});

test('answers on a page that was deleted go with it, and the others stay', async () => {
  const { fields, pdf } = await saved('form-pages', { answers, moves: [without(1)] });
  expect(pdf.countPages()).toBe(2);
  expect(fields).toEqual([
    ['agree', 0, 'Yes'],
    ['size', 0, 'Large'],
    ['notes', 1, 'Second visit'],
  ]);
});

test('only the answers of a deleted page were given', async () => {
  const { fields } = await saved('form-pages', {
    ...{ answers: { name: 'Mona' }, moves: [without(1)], stamps: typed(1, 'Gone too') },
  });
  expect(fields.map(([name]) => name)).toEqual(['agree', 'size', 'notes']);
});

test('made permanent, the answers are part of their pages, wherever those went', async () => {
  const { fields, text } = await saved('form-pages', {
    ...{ answers, moves: [lastFirst], stamps: typed(1, 'Beside it'), flattens: true },
  });
  expect(fields).toEqual([]);
  expect(text[0]).toContain('Second visit');
  expect(text[2]).toContain('منى أحمد');
  expect(text[2]).toContain('Beside it');
});

test('answers that the file had can be made permanent without a new one', async () => {
  const { fields, pdf } = await saved('form-pages', { flattens: true });
  expect(fields).toEqual([]);
  expect(pdf.countPages()).toBe(3);
});

test('without the choice, a form stays one, also when only text was added', async () => {
  const { fields } = await saved('form-pages', { stamps: typed(1, 'Beside it') });
  expect(fields.map(([name]) => name)).toEqual(['agree', 'size', 'size', 'name', 'notes']);
});
