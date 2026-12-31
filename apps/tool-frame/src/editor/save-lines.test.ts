import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  editPages,
  initialPages,
  type DrawnInput,
  type PageEdit,
  type StampInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import type { Task } from '../workspace.ts';
import { orRefusal } from './lines.ts';
import { saveEdited } from './save.ts';

let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

type Wish = readonly [page: number, from: string, to: string];
interface Edits {
  readonly wishes: readonly Wish[];
  readonly moves?: readonly PageEdit[];
  readonly stamps?: StampInput;
  readonly drawn?: DrawnInput;
  readonly answers?: Readonly<Record<string, string>>;
  /** Files whose pages are put in, each before the page at a position. */
  readonly added?: readonly (readonly [file: Uint8Array<ArrayBuffer>, at: number])[];
  /** The only pages that are saved. */
  readonly only?: readonly number[];
  /** What becomes of the file between the work and the look at it. */
  readonly meanwhile?: (file: Blob) => Promise<Blob>;
}

const bytes = linesPdf();
const pageCount = Object.keys(linePages).length;

async function edited({ wishes, moves = [], added = [], meanwhile, ...rest }: Edits) {
  const { stamps, drawn, answers = {}, only } = rest;
  const inNode = nodeEngine();
  const save = async (id: DocumentId, options?: Parameters<RemoteEngine['save']>[1]) => {
    const file = await inNode.save(id, options);
    return meanwhile === undefined ? file : meanwhile(file);
  };
  const engine = {
    ...inNode,
    save,
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const looking = createMupdfEngine();
      const like = looking.open(bytesSource(bytes));
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      return looking.lookAgain(await Promise.all(sources), like);
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const id = await engine.open(new Blob([bytes.slice()]));
  const shapesOf = async (of: DocumentId) =>
    (await engine.pageSizes(of)).map(([width, height]) => ({ width, height }));
  let pages = initialPages(await shapesOf(id));
  const own = { id, first: 0, count: pages.own };
  const others: NonNullable<Task['added']>[number][] = [];
  for (const [file, at] of added) {
    const other = await engine.open(new Blob([file.slice()]));
    const shapes = await shapesOf(other);
    const numbers = { first: pages.shapes.length, count: shapes.length };
    others.push({ id: other, key: `added ${String(at)}`, ...numbers, hasFields: false });
    pages = editPages(pages, { type: 'insert', at, shapes }).state;
  }
  pages = moves.reduce((state, edit) => editPages(state, edit).state, pages);
  const { fields } = await engine.formFields(id);
  const formValues = Object.fromEntries(
    fields.flatMap(({ key, name }) => (name in answers ? [[key, answers[name] ?? '']] : [])),
  );
  const lines = await Promise.all(
    wishes.map(async ([page, from, text]) => {
      const file = [own, ...others].findLast(({ first }) => page >= first) ?? own;
      const { lines: all } = await engine.textLines(file.id, page - file.first);
      const found = all.find((one) => one.text === from);
      if (found === undefined) throw new Error(`There is no line "${from}"`);
      return { page, line: found.line, text };
    }),
  );
  const task: Task = {
    ...{ ids: [id], files: [], names: ['letter.pdf'], sizes: [5], options: {}, pages },
    added: others,
    input: {
      ...{ lines, formValues, ...(stamps && { stamps }) },
      ...{ ...(drawn && { drawn }), ...(only && { only }) },
    },
  };
  const shares: number[] = [];
  const output = await orRefusal(saveEdited(engine, task, (share) => shares.push(share)));
  if (!('blob' in output)) return { output, texts: [], shares };
  const pdf = mupdf.Document.openDocument(
    new Uint8Array(await output.blob.arrayBuffer()),
    'application/pdf',
  );
  const texts = Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText(),
  );
  return { output, texts, shares, pdf };
}

/** Something else that is put on a page, right over a line. */
const over = (page: number, at: readonly [number, number], text = 'Typed'): StampInput => ({
  contents: [
    {
      ...{ type: 'text', text, size: 12, color: [0, 0, 0] },
      ...{ direction: 'auto', align: 'start', maxWidth: 300 },
    },
  ],
  places: [{ content: 0, page, at, anchor: [0, 0], isContent: true }],
});
/** A yellow box right over the street of the letter, on each of these pages. */
const boxes = (...pages: readonly number[]): DrawnInput => ({
  contents: [],
  annotations: pages.map((page) => ({
    ...{ page, kind: 'box', color: [0, 0, 0], line: 2, fill: 'yellow' },
    area: { x: 60, y: 60, width: 300, height: 120 },
  })),
});
const typesOn = (pdf: mupdf.Document | undefined, number: number) => {
  const page = pdf?.loadPage(number);
  return page instanceof mupdf.PDFPage ? page.getAnnotations().map((one) => one.getType()) : [];
};
const street: Wish = [linePages.letter, '27 Mill Road', '84 Mill Road'];

test('a line that was changed is in the file, and the report is about its words', async () => {
  const { output, texts, shares } = await edited({ wishes: [street] });
  expect(texts[0]).toContain('84 Mill Road');
  expect(texts[0]).not.toContain('27 Mill Road');
  expect(output).toMatchObject({
    name: 'letter-edited.pdf',
    report: { type: 'lines', outcome: 'done', left: { words: [] } },
  });
  expect(shares.at(-1)).toBe(1);
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
});

test('the report names words that stand elsewhere in the file', async () => {
  const { output } = await edited({
    wishes: [[linePages.letter, 'Dear Mr and Mrs Harper,', 'Dear Mr and Mrs Miller,']],
  });
  expect(output).toMatchObject({ report: { left: { words: ['Harper'], pages: [0] } } });
});

describe('with other work on the same file', () => {
  test('lines go with their page when it moves, and are turned with it', async () => {
    const { texts, pdf } = await edited({
      wishes: [street],
      moves: [
        { type: 'move', from: 0, to: 2 },
        { type: 'rotate', pages: [2], turn: 90 },
      ],
    });
    expect(texts[2]).toContain('84 Mill Road');
    expect(pdf?.loadPage(2).getBounds().slice(2)).toEqual([842, 595]);
  });
  test('a line of a page that was deleted is written nowhere', async () => {
    const wishes: Wish[] = [
      street,
      [linePages.linked, 'The hall measures 120 m2', 'The hall measures 210 m2'],
    ];
    const { texts, output } = await edited({
      wishes,
      moves: [{ type: 'remove', positions: [0], leaves: true }],
    });
    expect(texts.join()).not.toContain('Mill Road');
    expect(texts.join()).toContain('210 m2');
    expect(output).toMatchObject({ report: { outcome: 'done' } });
  });
  test('something can be put over a changed line', async () => {
    const { texts } = await edited({
      wishes: [street],
      stamps: over(0, [90, 842 - 700]),
    });
    expect(texts[0]).toContain('Typed');
  });
  test('and also when the page moves', async () => {
    const { texts } = await edited({
      wishes: [street],
      stamps: over(0, [90, 842 - 700]),
      moves: [{ type: 'move', from: 0, to: 1 }],
    });
    expect(texts[1]).toContain('Typed');
  });
  test('something can be drawn over a changed line', async () => {
    const { texts, pdf, output } = await edited({ wishes: [street], drawn: boxes(0) });
    expect(texts[0]).toContain('84 Mill Road');
    expect(typesOn(pdf, 0)).toEqual(['Square']);
    expect(output).toMatchObject({ report: { outcome: 'done' } });
  });
  test('answers in fields beside a changed line stay', async () => {
    const { pdf, output } = await edited({
      wishes: [[linePages.fields, 'Name of the child', 'Name of child']],
      answers: { name: 'Emma' },
    });
    expect(output).toMatchObject({ report: { outcome: 'done' } });
    const page = pdf?.loadPage(linePages.fields) as mupdf.PDFPage | undefined;
    expect(page?.getWidgets().map((one) => one.getValue())).toContain('Emma');
  });
});

describe('with pages of another file', () => {
  /** The same file once more, so that a line that went into the wrong one would be seen. */
  const added = [[bytes, 1]] as const;
  const first = pageCount;
  const theirs: Wish = [first + linePages.letter, '27 Mill Road', '95 Mill Road'];

  test('a line of each is changed in one save', async () => {
    const { texts, output, shares } = await edited({ wishes: [street, theirs], added });
    expect(texts).toHaveLength(2 * pageCount);
    expect(texts.map((text) => /(\d+) Mill Road/.exec(text)?.[1])).toEqual([
      ...['84', '95'],
      ...texts.slice(2).map(() => undefined),
    ]);
    expect(output).toMatchObject({
      name: 'letter-edited.pdf',
      report: { type: 'lines', outcome: 'done', left: { words: [] } },
    });
    expect(shares.at(-1)).toBe(1);
    expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  });
  test('also when their pages are moved and turned', async () => {
    const { texts, pdf, output } = await edited({
      wishes: [street, theirs],
      added,
      moves: [
        { type: 'move', from: 0, to: 4 },
        { type: 'rotate', pages: [0], turn: 90 },
      ],
    });
    expect(output).toMatchObject({ report: { outcome: 'done' } });
    expect(texts[0]).toContain('95 Mill Road');
    expect(texts[4]).toContain('84 Mill Road');
    expect(pdf?.loadPage(0).getBounds().slice(2)).toEqual([842, 595]);
  });
  test('and when both are drawn on', async () => {
    const { texts, pdf, output } = await edited({
      wishes: [street, theirs],
      added,
      drawn: boxes(0, first),
      moves: [
        { type: 'move', from: 0, to: 4 },
        { type: 'rotate', pages: [0], turn: 90 },
      ],
    });
    expect(output).toMatchObject({ report: { outcome: 'done' } });
    expect(texts[0]).toContain('95 Mill Road');
    expect(texts[4]).toContain('84 Mill Road');
    expect(Array.from(texts, (_, page) => typesOn(pdf, page).length)).toEqual(
      texts.map((_, page) => (page === 0 || page === 4 ? 1 : 0)),
    );
  });
  test('and in a file of some of the pages', async () => {
    const { texts, output } = await edited({
      wishes: [street, theirs],
      added,
      only: [first + linePages.letter, first + linePages.invoice],
    });
    expect(output).toMatchObject({ report: { outcome: 'done' } });
    expect(texts).toHaveLength(2);
    expect(texts[0]).toContain('95 Mill Road');
    expect(texts.join()).not.toMatch(/(27|84) Mill Road/);
  });
  test('a line on an added page alone leaves the file that was opened as it is', async () => {
    const { texts, output } = await edited({ wishes: [theirs], added });
    expect(texts[0]).toContain('27 Mill Road');
    expect(texts[1]).toContain('95 Mill Road');
    expect(output).toMatchObject({ report: { outcome: 'done' } });
  });
  test('what is left of all lines is told together, by the pages of the new file', async () => {
    const dear = 'Dear Mr and Mrs Harper,';
    const { output } = await edited({
      wishes: [
        [linePages.letter, dear, 'Dear Mr and Mrs Miller,'],
        [first + linePages.letter, dear, 'Dear Mr and Mrs Mason,'],
      ],
      added,
    });
    expect(output).toMatchObject({ report: { left: { words: ['Harper'], pages: [0, 1] } } });
  });
  test('a file whose added page is not as promised is given to nobody', async () => {
    const { output } = await edited({
      wishes: [theirs],
      added,
      meanwhile: () => Promise.resolve(new Blob([bytes.slice()])),
    });
    expect(output).toEqual({ report: { type: 'lines', outcome: 'refused' } });
  });
});

describe('a file that is not as promised', () => {
  /** Writes over the finished file, as a fault of the program could. */
  const written = (page: number, words: string) => async (file: Blob) => {
    const pdf = mupdf.Document.openDocument(await file.arrayBuffer(), 'application/pdf').asPDF();
    if (pdf === null) throw new Error('Not a PDF');
    const own = pdf.findPage(page);
    const contents = pdf.newArray();
    contents.push(own.get('Contents'));
    contents.push(pdf.addStream(words, {}));
    own.put('Contents', contents);
    return new Blob([pdf.saveToBuffer('').asUint8Array().slice()]);
  };
  test.each([
    ['on the page of the line', 0],
    ['on the page after it', 1],
  ])('is given to nobody: %s', async (_name, page) => {
    const { output } = await edited({
      wishes: [street],
      meanwhile: written(page, ' 0 0 0 rg 300 300 40 40 re f'),
    });
    expect(output).toEqual({ report: { type: 'lines', outcome: 'refused' } });
  });
  test('nor is one that has the old line', async () => {
    const { output } = await edited({
      wishes: [street],
      moves: [{ type: 'move', from: 0, to: 1 }],
      meanwhile: () => Promise.resolve(new Blob([bytes.slice()])),
    });
    expect(output).toEqual({ report: { type: 'lines', outcome: 'refused' } });
  });
});
