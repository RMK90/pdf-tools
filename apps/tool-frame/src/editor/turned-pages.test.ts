import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import type { RemoteContent, RemoteEngine } from '@pdf-tools/pdf-core';
import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import {
  editPages,
  initialPages,
  type PageEdit,
  type PagesState,
  type StampInput,
} from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { writtenLines } from '../../../../fixtures/written-text.ts';
import type { Rotation } from '../../../../packages/ui/src/pages.ts';
import type { Box } from '../../../../packages/ui/src/placement.ts';
import { emptySigning, signingInput } from '../../../../packages/ui/src/sign-tool.tsx';
import {
  boxOf,
  emptyText,
  pictureOf,
  textInput,
  type TextItem,
} from '../../../../packages/ui/src/text-items.ts';
import {
  placedOn,
  seenBox,
  seenPage,
  type OnPage,
  type TurnedPage,
} from '../../../../packages/ui/src/turned.ts';
import type { Task } from '../workspace.ts';
import { saveEdited } from './save.ts';

let fonts: Awaited<ReturnType<typeof nodeFonts>>;
beforeAll(async () => {
  fonts = await nodeFonts();
});

/** A file of the fixtures, open, with its pages as the editor has them. */
async function opened(name: string) {
  const { make, password } = fixture(name);
  const engine = {
    ...nodeEngine(),
    // Blobs in place of sources, as in a browser. It opens each file by itself.
    lookAgain: async (files: Parameters<RemoteEngine['lookAgain']>[0]) => {
      const sources = files.map(async ({ file, promised }) => ({
        source: bytesSource(new Uint8Array(await file.arrayBuffer())),
        promised,
      }));
      const looking = createMupdfEngine();
      return looking.lookAgain(await Promise.all(sources), looking.open(bytesSource(make())));
    },
  } as unknown as RemoteEngine;
  await engine.useFonts(fonts);
  const id = await engine.open(new Blob([make().slice()]), password);
  const sizes = await engine.pageSizes(id);
  const pages = initialPages(sizes.map(([width, height]) => ({ width, height })));
  return { engine, id, pages };
}
type Opened = Awaited<ReturnType<typeof opened>>;

const edit = (pages: PagesState, ...edits: readonly PageEdit[]) =>
  edits.reduce((state, one) => editPages(state, one).state, pages);
const drop = (position: number): PageEdit => ({
  type: 'remove',
  positions: [position],
  leaves: true,
});

async function save({ engine, id }: Opened, pages: PagesState, stamps?: StampInput) {
  const used = {
    stamp: vi.spyOn(engine, 'stamp'),
    turn: vi.spyOn(engine, 'turn'),
    assemble: vi.spyOn(engine, 'assemble'),
    close: vi.spyOn(engine, 'close'),
  };
  const task: Task = {
    ...{ ids: [id], files: [], names: ['report.pdf'], sizes: [5], options: {}, pages },
    input: stamps === undefined ? {} : { stamps },
  };
  const { blob } = await saveEdited(engine, task, () => undefined);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { bytes, pdf: openPdf(bytes), used };
}
function openPdf(bytes: Uint8Array) {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}

/** Black where there is ink, one value for each point of the page. */
function inkOf(pdf: mupdf.PDFDocument, page: number) {
  const pixmap = pdf
    .loadPage(page)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false, true);
  const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
  const pixels = pixmap.getPixels();
  return {
    ...{ width, height },
    at: (x: number, y: number) => (pixels[y * stride + x] ?? 255) < 128,
  };
}

/**
 * How much of what the saved page has gained lies where the screen showed it, and the other way round. The
 * screen puts the picture of a thing into its box and turns it with the page.
 */
function likeness(
  [before, after]: readonly [ReturnType<typeof inkOf>, ReturnType<typeof inkOf>],
  picture: { readonly width: number; readonly height: number; readonly pixels: Uint8ClampedArray },
  { box, turn }: { readonly box: Box; readonly turn: Rotation },
) {
  const shown = (x: number, y: number) => {
    const [across, down] = [(x - box.x) / box.width, (y - box.y) / box.height];
    if (across < 0 || across >= 1 || down < 0 || down >= 1) return false;
    // Back to the picture as it was drawn.
    const [u, v] = {
      0: [across, down],
      90: [down, 1 - across],
      180: [1 - across, 1 - down],
      270: [1 - down, across],
    }[turn] as [number, number];
    const at = Math.floor(v * picture.height) * picture.width + Math.floor(u * picture.width);
    return (picture.pixels[at * 4 + 3] ?? 0) > 128;
  };
  let [both, either] = [0, 0];
  for (let y = 0; y < after.height; y++) {
    for (let x = 0; x < after.width; x++) {
      if (before.at(x, y)) continue;
      const [isShown, isSaved] = [shown(x + 0.5, y + 0.5), after.at(x, y)];
      if (isShown || isSaved) either++;
      if (isShown && isSaved) both++;
    }
  }
  return either === 0 ? 0 : both / either;
}

/** Two thick lines that look different whichever way they are turned. */
const signature: RemoteContent = {
  type: 'strokes',
  size: [90, 45],
  color: [0, 0, 0],
  strokes: [
    { width: 10, start: [5, 5], curves: [[30, 5, 60, 5, 85, 5]] },
    { width: 10, start: [5, 5], curves: [[5, 15, 5, 30, 5, 40]] },
  ],
};
const BOX: Box = { x: 30, y: 20, width: 90, height: 45 };
/** Every page of this file is another size, turned in the file, cropped, or begins elsewhere. */
const PAGES = [0, 3, 4, 5, 6, 7];
const turns = [0, 90, 180, 270] as const satisfies readonly Rotation[];
const turnedBy = (pages: PagesState, position: number, by: Rotation) => {
  const quarters = Array.from({ length: by / 90 }, () => ({
    ...{ type: 'rotate', pages: [position], turn: 90 },
  }));
  return edit(pages, ...(quarters as PageEdit[]));
};

/** Puts one thing on a page that is turned, turns the page on, and saves both. */
async function putAndTurn(
  page: number,
  [placedAt, savedAt]: readonly [Rotation, Rotation],
  make: (on: OnPage, seen: TurnedPage) => { readonly stamps: StampInput; readonly box: Box },
  content: RemoteContent,
) {
  const file = await opened('geometry');
  const placedPage = seenPage(turnedBy(file.pages, page, placedAt), page);
  const pages = turnedBy(file.pages, page, savedAt);
  const seen = seenPage(pages, page);
  if (placedPage === undefined || seen === undefined) throw new Error('There is no such page');
  const on = placedOn(placedPage);
  const { stamps, box } = make(on, placedPage);
  const picture = await file.engine.drawStamp(content, 400);
  // The same page without the thing: its own text is not what is looked for.
  const isSame = savedAt === 0;
  const plain = isSame ? openPdf(fixture('geometry').make()) : (await save(file, pages)).pdf;
  const { pdf } = await save(file, pages, stamps);
  const drawn = [inkOf(plain, page), inkOf(pdf, page)] as const;
  expect([drawn[1].width, drawn[1].height]).toEqual([seen.width, seen.height]);
  return likeness(drawn, picture, seenBox(on, box, seen));
}

const cases = turns.flatMap((placedAt) => turns.map((savedAt) => [placedAt, savedAt] as const));

describe('the saved page shows what the screen showed', () => {
  test.each(cases)('a signature put on a page turned by %i, saved at %i', async (...by) => {
    for (const page of PAGES) {
      const alike = await putAndTurn(
        page,
        by,
        (on) => ({
          box: BOX,
          stamps: signingInput({
            ...emptySigning,
            made: [
              {
                ...{ id: 1, kind: 'signature', content: signature, size: [90, 45] },
                picture: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
              },
            ],
            placed: [{ key: 2, made: 1, page, box: BOX, ...on }],
          }),
        }),
        signature,
      );
      // The wrong way round it is under a half.
      expect(alike, `page ${String(page + 1)}`).toBeGreaterThan(0.8);
    }
  });

  test.each(cases)('a text typed on a page turned by %i, saved at %i', async (...by) => {
    for (const text of ['Hello', 'مرحبا']) {
      const item = (on: OnPage): TextItem => ({
        ...{ key: 1, page: 6, kind: 'text', size: 24, colour: 'black', text },
        ...{ at: { x: 90, y: 40 }, align: 'start', isBold: true, hasPaper: false, wrap: 90 },
        ...on,
      });
      const { content, unit } = pictureOf(item({}));
      const { engine } = await opened('plain');
      const { size } = await engine.drawStamp(content, 400);
      const alike = await putAndTurn(
        6,
        by,
        (on) => ({
          box: boxOf(item(on), [size[0] / unit, size[1] / unit]),
          stamps: textInput({ ...emptyText, items: [item(on)] }),
        }),
        content,
      );
      // Letters are thin: one point more or less at each edge counts for much.
      expect(alike, text).toBeGreaterThan(0.6);
    }
  });
});

const rotations = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) => {
    const rotate = pdf.findPage(page).getInheritable('Rotate');
    return rotate.isNumber() ? rotate.asNumber() : 0;
  });
const title = (pdf: mupdf.PDFDocument) => {
  const found = pdf.getTrailer().get('Info', 'Title');
  return found.isString() ? found.asString() : undefined;
};
const quarter = (position: number): PageEdit => ({ type: 'rotate', pages: [position], turn: 90 });
const mark = (page: number): StampInput => ({
  contents: [signature],
  places: [{ content: 0, page, at: [30, 30] }],
});

test('a file that was only turned keeps all the rest', async () => {
  const file = await opened('structure');
  const { pdf, used } = await save(file, edit(file.pages, quarter(1)));
  expect(used.assemble).not.toHaveBeenCalled();
  expect(rotations(pdf)[1]).toBe(90);
  const source = openPdf(fixture('structure').make());
  expect(title(pdf)).toBe(title(source));
  expect(title(pdf)).toBeDefined();
  expect(used.close).toHaveBeenCalledTimes(1);
});

test('with something on it, the page is turned in the copy that is there already', async () => {
  const file = await opened('structure');
  const { pdf, used } = await save(file, edit(file.pages, quarter(0)), mark(0));
  expect(rotations(pdf)[0]).toBe(90);
  // No more than the file and one copy are open.
  expect(await used.turn.mock.results[0]?.value).toBe(await used.stamp.mock.results[0]?.value);
  expect(used.close).toHaveBeenCalledTimes(1);
});

test('pages that are turned and moved are made anew once, turns included', async () => {
  const file = await opened('form-pages');
  const pages = edit(file.pages, quarter(0), { type: 'move', from: 0, to: 2 });
  const { pdf, used } = await save(file, pages);
  expect(used.turn).not.toHaveBeenCalled();
  expect(rotations(pdf)).toEqual([0, 0, 90]);
});

test('turned all the way round is not turned', async () => {
  const file = await opened('form-pages');
  const pages = edit(file.pages, quarter(0), quarter(0), quarter(0), quarter(0));
  const { used } = await save(file, pages, mark(1));
  expect(used.turn).not.toHaveBeenCalled();
});

/** Everything a file holds, with its streams unpacked, to look for words in. */
function allOf(pdf: mupdf.PDFDocument): string {
  const parts: string[] = [];
  for (let number = 1; number < pdf.countObjects(); number++) {
    const object = pdf.newIndirect(number).resolve();
    parts.push(object.toString());
    if (pdf.newIndirect(number).isStream())
      parts.push(
        Buffer.from(pdf.newIndirect(number).readStream().asUint8Array()).toString('latin1'),
      );
  }
  return parts.join('\n');
}

test('nothing of a deleted page stays in the file, nor what lay on it', async () => {
  const file = await opened('form-pages');
  const source = openPdf(fixture('form-pages').make());
  const own = 'Form page 2';
  expect(allOf(source)).toContain(own);
  const text = (page: number, words: string): StampInput['contents'][number] => ({
    ...{ type: 'text', text: words, size: 12, color: [0, 0, 0] },
    ...{ direction: 'auto', align: 'start', maxWidth: 300 },
  });
  const pages = edit(file.pages, drop(1));
  const { pdf, bytes, used } = await save(file, pages, {
    contents: [text(0, 'Stays'), text(1, 'Goes')],
    places: [0, 1].map((page) => ({ content: page, page, at: [100, 300], isContent: true })),
  });
  expect(pdf.countPages()).toBe(2);
  expect(allOf(pdf)).not.toContain(own);
  expect(Buffer.from(bytes).toString('latin1')).not.toContain(own);
  // What lay on the page is not even written into the copy on the way.
  const [, , places] = used.stamp.mock.calls[0] ?? [];
  expect(places?.map(({ page }) => page)).toEqual([0]);
  const lines = [0, 1].flatMap((page) => writtenLines(pdf.loadPage(page)));
  expect(lines).toContain('Stays');
  expect(lines).not.toContain('Goes');
  expect(lines).toEqual(expect.arrayContaining(['Form page 1', 'Form page 3']));
});

test('a signature on a deleted page alone is not written at all', async () => {
  const file = await opened('form-pages');
  const { used } = await save(file, edit(file.pages, drop(2)), mark(2));
  expect(used.stamp).not.toHaveBeenCalled();
  expect(used.assemble).toHaveBeenCalledTimes(1);
});
