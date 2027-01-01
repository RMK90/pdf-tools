import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { DocumentId, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, type Engine } from '@pdf-tools/pdf-core/node';
import { frameTools, tools } from '@pdf-tools/tools';
import {
  editPages,
  initialPages,
  type FinishInput,
  type PageCropInput,
  type PageEdit,
  type StampInput,
  type WorkInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { linesPdf } from '../../../../fixtures/letters-invoices.ts';
import type { Task } from '../workspace.ts';
import { finishing } from './finish.ts';
import { orRefusal } from './lines.ts';
import { saveEdited } from './save.ts';

/** Cropped pages in the editor (docs/tools/edit-pdf-finish.md, "Cropping"). */
let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

/** What "inspect" ticks by itself. */
const ticked = Object.fromEntries(
  (frameTools(tools, ['en']).find(({ id }) => id === 'inspect')?.fields ?? []).map((field) => [
    field.name,
    field.default,
  ]),
);

interface Edits extends Omit<WorkInput, 'lines'> {
  readonly moves?: readonly PageEdit[];
  /** A file whose pages are put in before all others. */
  readonly added?: Uint8Array<ArrayBuffer>;
  readonly line?: readonly [page: number, from: string, to: string];
}

async function saved(bytes: Uint8Array<ArrayBuffer>, { moves = [], added, line, ...rest }: Edits) {
  const inNode = nodeEngine();
  const engine = {
    ...inNode,
    lookAgain: async (...[files, like]: Parameters<RemoteEngine['lookAgain']>) => {
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      return (inNode as unknown as Engine).lookAgain(await Promise.all(sources), like);
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const shapesOf = async (id: DocumentId) =>
    (await engine.pageSizes(id)).map(([width, height]) => ({ width, height }));
  const file = new File([bytes.slice()], 'report.pdf');
  const id = await engine.open(file);
  let pages = initialPages(await shapesOf(id));
  const others: NonNullable<Task['added']>[number][] = [];
  if (added !== undefined) {
    const other = await engine.open(new Blob([added.slice()]));
    const shapes = await shapesOf(other);
    const numbers = { first: pages.shapes.length, count: shapes.length };
    others.push({ id: other, key: 'added 1', ...numbers, hasFields: false });
    pages = editPages(pages, { type: 'insert', at: 0, shapes }).state;
  }
  pages = moves.reduce((state, edit) => editPages(state, edit).state, pages);
  const lines = [];
  if (line !== undefined) {
    const [page, from, text] = line;
    const found = (await engine.textLines(id, page)).lines.find((one) => one.text === from);
    if (found === undefined) throw new Error(`There is no line "${from}"`);
    lines.push({ page, line: found.line, text });
  }
  const task: Task = {
    ...{ ids: [id], files: [file], names: ['report.pdf'], sizes: [bytes.length], options: {} },
    ...{ pages, added: others, input: { ...rest, lines } },
  };
  const output = await orRefusal(saveEdited(engine, task, () => undefined, finishing(ticked)));
  if (!('blob' in output)) throw new Error(`Refused: ${JSON.stringify(output)}`);
  const made = new Uint8Array(await output.blob.arrayBuffer());
  const pdf = mupdf.Document.openDocument(made, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return { name: output.name, output, pdf };
}

/** A text on each of these pages, by its number among all. */
const texts = (...pages: readonly number[]): StampInput => ({
  contents: pages.map((page) => ({
    ...{ type: 'text', text: `Typed on ${String(page)}`, size: 8, color: [0, 0, 0] },
    ...{ direction: 'auto', align: 'start', maxWidth: 300 },
  })),
  places: pages.map((page, content) => ({
    ...{ content, page, at: [90, 90] as const, anchor: [0, 0] as const, isContent: true },
  })),
});
/** Where a text is seen on a page, from its upper left corner. */
function placeOf(page: mupdf.Page, text: string) {
  const [quads] = page.toStructuredText('').search(text, '');
  const [x = NaN, y = NaN] = quads?.[0] ?? [];
  const [left, top] = page.getBounds();
  return [Math.round(x - left), Math.round(y - top)];
}
const sizesOf = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) => {
    const [x0, y0, x1, y1] = pdf.loadPage(page).getBounds();
    return [Math.round(x1 - x0), Math.round(y1 - y0)];
  });
const share = { x: 0.1, y: 0.1, width: 0.8, height: 0.6 };
const crop = (...pages: readonly number[]): PageCropInput[] =>
  pages.map((page) => ({ page, share }));
const hidden: FinishInput = {
  ...{ size: 'same', email: 'mb25', megabytes: 15, hidden: true, keep: [] },
};

describe('cropped pages in the editor', () => {
  test('what lies on a page keeps its place, on pages of every kind', async () => {
    const bytes = fixture('geometry').make();
    const count = 8;
    const all = Array.from({ length: count }, (_, page) => page);
    const { pdf: before } = await saved(bytes, { stamps: texts(...all) });
    const { pdf: after } = await saved(bytes, { stamps: texts(...all), crops: crop(...all) });
    expect(before.countPages()).toBe(count);
    const was = sizesOf(before);
    expect(sizesOf(after)).toEqual(
      was.map(([width = 0, height = 0]) => [Math.round(width * 0.8), Math.round(height * 0.6)]),
    );
    for (const page of all) {
      const [width = 0, height = 0] = was[page] ?? [];
      const [x = 0, y = 0] = placeOf(before.loadPage(page), `Typed on ${String(page)}`);
      const [nowX = 0, nowY = 0] = placeOf(after.loadPage(page), `Typed on ${String(page)}`);
      expect(Math.abs(nowX - (x - width * 0.1))).toBeLessThanOrEqual(1);
      expect(Math.abs(nowY - (y - height * 0.1))).toBeLessThanOrEqual(1);
    }
  });

  test('turned here as well, a page is cropped and then turned', async () => {
    const bytes = fixture('geometry').make();
    const moves: PageEdit[] = [{ type: 'rotate', turn: 90, pages: [0, 3] }];
    const plain = await saved(bytes, { crops: crop(0, 3) });
    const turned = await saved(bytes, { crops: crop(0, 3), moves });
    const [one, other] = [sizesOf(plain.pdf), sizesOf(turned.pdf)];
    for (const page of [0, 3]) expect(other[page]).toEqual(one[page]?.toReversed());
    expect(other[1]).toEqual(one[1]);
  });

  test('pages that were added, and pages that are saved alone, are cropped as well', async () => {
    const bytes = fixture('geometry').make();
    const added = fixture('form-pages').make();
    const first = 8;
    const { pdf } = await saved(bytes, { added, crops: crop(first, 1), stamps: texts(first) });
    const { pdf: plain } = await saved(bytes, { added, stamps: texts(first) });
    const [was, now] = [sizesOf(plain), sizesOf(pdf)];
    const part = ([width = 0, height = 0]: number[] = []) => [
      Math.round(width * 0.8),
      Math.round(height * 0.6),
    ];
    const at = plain.countPages() - first + 1;
    expect(now).toEqual(was.map((size, page) => ([0, at].includes(page) ? part(size) : size)));
    expect(pdf.loadPage(0).toStructuredText('').asText()).toContain(`Typed on ${String(first)}`);

    const alone = await saved(bytes, { crops: crop(0, 1), only: [1, 2] });
    expect(sizesOf(alone.pdf)).toEqual([part(was[at]), was[at + 1]]);
  });

  test('what lies outside is hidden and still in the file, and text there goes with hidden data', async () => {
    const bytes = fixture('geometry').make();
    const above: PageCropInput[] = [{ page: 0, share: { x: 0, y: 0.5, width: 1, height: 0.5 } }];
    const input = { stamps: texts(0), crops: above };
    const raw = (pdf: mupdf.PDFDocument) => {
      const page = pdf.findPage(0);
      const box = page.getInheritable('MediaBox');
      page.put('CropBox', box);
      return pdf.loadPage(0).toStructuredText('').asText();
    };
    expect(raw((await saved(bytes, input)).pdf)).toContain('Typed on 0');
    const clean = await saved(bytes, { ...input, finish: hidden });
    expect(raw(clean.pdf)).not.toContain('Typed on 0');
    expect(clean.output.report).toMatchObject({ type: 'finish', outcome: 'done' });
  });

  test.each([{ finish: undefined }, { finish: hidden }])(
    'a changed line is looked at on a cropped page, inside and outside (%o)',
    async ({ finish }) => {
      const bytes = linesPdf();
      const engine = nodeEngine() as unknown as RemoteEngine;
      const id = await engine.open(new Blob([bytes.slice()]));
      const [first] = (await engine.textLines(id, 0)).lines;
      if (first === undefined) throw new Error('No line');
      for (const y of [0, 0.5]) {
        const { pdf } = await saved(bytes, {
          line: [0, first.text, 'Another name'],
          crops: [{ page: 0, share: { x: 0, y, width: 1, height: 0.5 } }],
          ...(finish && { finish }),
        });
        const text = pdf.loadPage(0).toStructuredText('').asText();
        expect(text.includes('Another name')).toBe(y === 0);
      }
    },
  );
});
