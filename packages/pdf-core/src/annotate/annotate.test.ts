import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { bytesSource, type Engine } from '../engine.ts';
import { createMupdfEngine } from '../node.ts';
import type { StampContent } from '../stamp/index.ts';
import { fontFiles } from '../text/font-files.ts';
import type { PageAnnotation } from './index.ts';
import {
  boxWay,
  FILL_OPACITY,
  FILLS,
  HIGHLIGHTS,
  LINES,
  MAX_LINE,
  type Fill,
  type WordArea,
} from './shapes.ts';

let engine: Engine;
beforeAll(() => {
  engine = createMupdfEngine();
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
    arabicBold: bytesSource(readFileSync(fontFiles.arabicBold)),
    latinBold: bytesSource(readFileSync(fontFiles.latinBold)),
  });
});

const BLACK = [0, 0, 0] as const;
/** Two black bars that show which way is up: a long one at the top, a short one at the left. */
const bars: StampContent = {
  type: 'strokes',
  size: [30, 20],
  color: BLACK,
  strokes: [
    { width: 4, start: [2, 2], curves: [[2, 2, 28, 2, 28, 2]] },
    { width: 4, start: [2, 2], curves: [[2, 2, 2, 18, 2, 18]] },
  ],
};

function pageWith(entries: string, content = ''): Uint8Array {
  const pdf = new mupdf.PDFDocument();
  const page = pdf.addPage([0, 0, 200, 100], 0, {}, content);
  pdf.insertPage(-1, page);
  for (const entry of entries.split(';').filter(Boolean)) {
    const [key = '', ...values] = entry.split(' ');
    page.put(key, values.length === 1 ? Number(values[0]) : values.map(Number));
  }
  return pdf.saveToBuffer('').asUint8Array().slice();
}
function openPdf(bytes: Uint8Array) {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
async function saved(id: number, like: number) {
  return openPdf(
    new Uint8Array(await engine.save(id, { protectLike: like }).arrayBuffer()).slice(),
  );
}
async function annotate(
  file: Uint8Array,
  annotations: readonly PageAnnotation[],
  contents: readonly StampContent[] = [],
  password?: string,
) {
  const id = engine.open(bytesSource(file), password);
  return saved(engine.annotate(id, contents, annotations), id);
}
function greyOf(pdf: mupdf.PDFDocument, index = 0, scale = 1) {
  const pixmap = pdf
    .loadPage(index)
    .toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceGray, false, true);
  const [width, stride] = [pixmap.getWidth(), pixmap.getStride()];
  // A copy, before the engine uses that memory again.
  const pixels = pixmap.getPixels().slice();
  return {
    width,
    height: pixmap.getHeight(),
    at: (x: number, y: number) => pixels[y * stride + x] ?? 255,
  };
}
/** The box of everything darker than half, as the page is seen, in points. */
function inkBox(pdf: mupdf.PDFDocument, index = 0) {
  const { width, height, at } = greyOf(pdf, index);
  const found: (readonly [number, number])[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) if (at(x, y) < 128) found.push([x, y]);
  if (found.length === 0) return undefined;
  const [xs, ys] = [found.map(([x]) => x), found.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
}
const pageOf = (pdf: mupdf.PDFDocument) => pdf.loadPage(0);
const listOf = (pdf: mupdf.PDFDocument, page = 0) => {
  const list = pdf.findPage(page).get('Annots');
  return Array.from({ length: list.isArray() ? list.length : 0 }, (_, at) => list.get(at));
};
const keysOf = (dictionary: mupdf.PDFObject) => {
  const keys: string[] = [];
  dictionary.forEach((_, key) => keys.push(String(key)));
  return keys.sort();
};
const only = (pdf: mupdf.PDFDocument, page = 0) => {
  const [one] = listOf(pdf, page);
  if (one === undefined) throw new Error('No annotation');
  return one;
};

const style = { page: 0, color: BLACK, line: 4 } as const;
const area = { x: 22, y: 32, width: 36, height: 16 };
const everyKind: readonly [string, PageAnnotation, readonly StampContent[]][] = [
  ['Ink', { ...style, kind: 'ink', strokes: [boxWay(area)] }, []],
  ['Line', { ...style, kind: 'line', from: [22, 40], to: [58, 40] }, []],
  ['Line', { ...style, kind: 'arrow', from: [22, 40], to: [58, 40] }, []],
  ['Square', { ...style, kind: 'box', area }, []],
  ['Circle', { ...style, kind: 'oval', area }, []],
  ['Text', { page: 0, color: BLACK, kind: 'note', at: [20, 30], text: 'Hello' }, []],
  [
    'Stamp',
    { page: 0, kind: 'stamp', content: 0, at: [20, 30], size: [60, 40], name: 'Image' },
    [bars],
  ],
];

describe('where it goes', () => {
  test.each([
    ['a plain page', ''],
    ['a page that does not begin at zero', 'MediaBox -50 20 150 120'],
    ['a cropped page', 'CropBox 40 10 160 90'],
    ['a page turned by 90 degrees', 'Rotate 90'],
    ['a page turned by 180 degrees', 'Rotate 180'],
    ['a cropped page turned by 270 degrees', 'Rotate 270;CropBox 40 10 160 90'],
  ])('from the top left corner that people see: %s', async (_name, entries) => {
    const boxOf = async (annotation: PageAnnotation, contents: readonly StampContent[]) =>
      inkBox(await annotate(pageWith(entries), [annotation], contents));
    const [ink, line, , square, circle, , stamp] = everyKind;
    expect(await boxOf(ink?.[1] as PageAnnotation, [])).toEqual([20, 30, 60, 50]);
    expect(await boxOf(square?.[1] as PageAnnotation, [])).toEqual([20, 30, 60, 50]);
    expect(await boxOf(circle?.[1] as PageAnnotation, [])).toEqual([20, 30, 60, 50]);
    expect(await boxOf(line?.[1] as PageAnnotation, [])).toEqual([20, 38, 60, 42]);
    expect(await boxOf(stamp?.[1] as PageAnnotation, [bars])).toEqual([20, 30, 80, 70]);
  });

  test('what is turned stands around its corner, and its picture with it', async () => {
    const stamp = { page: 0, kind: 'stamp', content: 0, size: [30, 20], name: 'Image' } as const;
    const pdf = await annotate(pageWith(''), [{ ...stamp, at: [100, 50], rotation: 90 }], [bars]);
    expect(inkBox(pdf)).toEqual([80, 50, 100, 80]);
    const { at } = greyOf(pdf);
    // The long bar was at the top, and is on the right now.
    expect([at(98, 78), at(82, 78)]).toEqual([0, 255]);
  });

  test.each(everyKind.slice(0, 5))(
    'its box holds all of its line: %s',
    async (type, one, contents) => {
      const pdf = await annotate(pageWith('Rotate 90;CropBox 10 0 190 100'), [one], contents);
      const annotation = only(pdf);
      expect(annotation.get('Subtype').asName()).toBe(type);
      const { width, height, at } = greyOf(pdf, 0, 4);
      // Not cut off at the box, the page looks the same.
      const everything = [-1000, -1000, 2000, 2000];
      annotation.get('AP', 'N').put('BBox', everything);
      annotation.put('Rect', everything);
      const uncut = greyOf(pdf, 0, 4);
      let most = 0;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) most = Math.max(most, Math.abs(at(x, y) - uncut.at(x, y)));
      expect(most).toBeLessThanOrEqual(1);
    },
  );
});

test('the file says where lines go, for programs that change them', async () => {
  const pdf = await annotate(pageWith('Rotate 90'), [
    { ...style, kind: 'arrow', from: [10, 20], to: [60, 30] },
    {
      ...style,
      kind: 'ink',
      strokes: [{ start: [10, 20], curves: [[11, 21, 12, 22, 13, 23]] }, boxWay(area)],
    },
  ]);
  const [arrow, ink] = pageOf(pdf).getAnnotations();
  expect(arrow?.getLine()).toEqual([
    [10, 20],
    [60, 30],
  ]);
  expect(arrow?.getLineEndingStyles()).toEqual({ start: 'None', end: 'OpenArrow' });
  expect(ink?.getInkList()[0]).toEqual([
    [10, 20],
    [13, 23],
  ]);
  expect(ink?.getInkList()).toHaveLength(2);
  expect(ink?.getBorderWidth()).toBe(4);
});

test('a note holds its words, in every script', async () => {
  const pdf = await annotate(pageWith(''), [
    { page: 0, kind: 'note', color: BLACK, at: [10, 10], text: 'مرحبا\nHello €' },
  ]);
  expect(only(pdf).get('Contents').asString()).toBe('مرحبا\nHello €');
  // The words are not on the page itself.
  expect(pdf.loadPage(0).toStructuredText('').asText().trim()).toBe('');
});

describe('what the file does not say', () => {
  const common = ['AP', 'F', 'Rect', 'Subtype', 'Type'];
  test('no name, no date and no number of its own, whatever it is', async () => {
    const own: Record<string, readonly string[]> = {
      Ink: ['BS', 'C', 'InkList'],
      Line: ['BS', 'C', 'L', 'LE'],
      Square: ['BS', 'C'],
      Circle: ['BS', 'C'],
      Text: ['C', 'Contents', 'Name'],
      Stamp: ['Name'],
    };
    for (const [type, one, contents] of everyKind) {
      const annotation = only(await annotate(pageWith(''), [one], contents));
      expect(keysOf(annotation), type).toEqual([...common, ...(own[type] ?? [])].sort());
      const look = annotation.get('AP', 'N');
      expect(keysOf(look).filter((key) => /Date|Info|Meta|Modified/.test(key))).toEqual([]);
    }
  });

  test('our own look at hidden data finds them as comments, without an author', async () => {
    const id = engine.open(bytesSource(pageWith('')));
    const copy = engine.annotate(
      id,
      [bars],
      everyKind.map(([, one]) => one),
    );
    const again = engine.open(
      bytesSource(new Uint8Array(await engine.save(copy, { protectLike: id }).arrayBuffer())),
    );
    const { findings } = engine.inspectFile(again);
    expect(findings.filter(({ thing }) => thing !== 'comments')).toEqual([]);
    expect(findings).toHaveLength(everyKind.length);
    for (const finding of findings) expect(finding).not.toHaveProperty('author');
    expect(findings.map(({ text }) => text).filter(Boolean)).toEqual(['Hello']);
  });
});

/** Of paper with this colour over it, from 0 to 1. */
const luminance = (color: readonly number[]) => {
  const [red = 0, green = 0, blue = 0] = color.map((part) =>
    part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (one: number, other: number) =>
  (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);

describe('nothing covers what is on the page', () => {
  /** The page is black there, as inside of a letter, and paper beside it. */
  const words = '0 g 100 0 20 100 re f';
  const fills = Object.keys(FILLS) as Fill[];
  const colourAt = (pdf: mupdf.PDFDocument, x: number, y: number) => {
    const pixmap = pdf
      .loadPage(0)
      .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false, true);
    const at = y * pixmap.getStride() + x * 3;
    return [...pixmap.getPixels().slice(at, at + 3)].map((part) => part / 255);
  };
  const large = { x: 20, y: 10, width: 160, height: 80 };

  test.each(
    fills.flatMap((fill) => (['box', 'oval'] as const).map((kind) => [fill, kind] as const)),
  )(
    'a %s %s is no darker than a highlighter, also when another program draws it again',
    async (fill, kind) => {
      const one = { ...style, kind, area: large, fill } as const;
      const pdf = await annotate(pageWith('', words), [one]);
      const annotation = only(pdf);
      expect(annotation.get('CA').asNumber()).toBeCloseTo(FILL_OPACITY);
      const check = (from: mupdf.PDFDocument) => {
        const [paper, letter] = [colourAt(from, 60, 50), colourAt(from, 110, 50)].map(
          luminance,
        ) as [number, number];
        // Yellow of an ordinary highlighter is 0.93, green 0.75 and pink 0.6.
        expect(paper).toBeGreaterThan(0.6);
        expect(paper).toBeLessThan(0.99);
        // What the rules for readable text on the web ask at least.
        expect(contrast(paper, letter)).toBeGreaterThan(4.5);
      };
      check(pdf);
      // As a program does it after somebody changed it, without our picture.
      annotation.delete('AP');
      const page = pageOf(pdf);
      const [again] = page.getAnnotations();
      again?.setBorderWidth(2);
      page.update();
      expect(annotation.get('AP', 'N').isStream()).toBe(true);
      check(pdf);
    },
  );

  test('without a fill, nothing but the line is drawn', async () => {
    for (const kind of ['box', 'oval'] as const) {
      const pdf = await annotate(pageWith('', words), [{ ...style, kind, area: large }]);
      expect(colourAt(pdf, 60, 50)).toEqual([1, 1, 1]);
      expect(only(pdf).get('IC').isNull()).toBe(true);
    }
  });

  test('no line is thicker than small letters are high', async () => {
    const letters: StampContent = {
      ...{ type: 'text', text: 'xxxxxx', size: 9, color: BLACK },
      ...{ direction: 'ltr', align: 'start' },
    };
    const id = engine.open(bytesSource(pageWith('')));
    const written = engine.stamp(id, [letters], [{ content: 0, page: 0, at: [20, 20] }]);
    const { width, height, at } = greyOf(await saved(written, id), 0, 10);
    const rows = Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_unused, x) => at(x, y)).some((value) => value < 128),
    ).filter(Boolean).length;
    expect(Math.max(...Object.values(LINES))).toBe(MAX_LINE);
    expect(rows / 10).toBeGreaterThan(MAX_LINE);
  });

  test.each([MAX_LINE + 0.1, 0, -1, NaN])('a line of %s is refused', (line) => {
    const id = engine.open(bytesSource(pageWith('')));
    for (const [, one] of everyKind.slice(0, 5)) {
      const thick = { ...one, line } as PageAnnotation;
      expect(() => engine.annotate(id, [], [thick])).toThrow('engine-failure');
    }
  });
});

describe('marks along words', () => {
  const words = { x: 20, y: 30, width: 60, height: 20 };
  const kinds = ['underline', 'strike'] as const;
  const highlight = (areas: readonly WordArea[], fill: Fill = 'yellow') =>
    ({ page: 0, kind: 'highlight', fill, areas }) as const;

  test('are the standard ones, with four corners for each line, as it is read', async () => {
    const second = { x: 20, y: 55, width: 30, height: 20 };
    const pdf = await annotate(pageWith('CropBox 10 0 190 90'), [
      highlight([words, second]),
      ...kinds.map((kind) => ({ page: 0, kind, color: BLACK, areas: [words] }) as const),
    ]);
    expect(listOf(pdf).map((one) => one.get('Subtype').asName())).toEqual([
      ...['Highlight', 'Underline', 'StrikeOut'],
    ]);
    // Upper left, upper right, lower left, lower right, in the coordinates of the page.
    expect(only(pdf).get('QuadPoints').toString()).toBe(
      '[30 60 90 60 30 40 90 40 30 35 60 35 30 15 60 15]',
    );
    for (const one of listOf(pdf))
      expect(keysOf(one)).toEqual(['AP', 'C', 'F', 'QuadPoints', 'Rect', 'Subtype', 'Type'].sort());
  });

  test('words that run up or down the page have their line at their own foot', async () => {
    const upright = { x: 40, y: 10, width: 20, height: 80 };
    const boxOf = async (turn: number) =>
      inkBox(
        await annotate(pageWith(''), [
          { page: 0, kind: 'underline', color: BLACK, areas: [{ ...upright, turn }] },
        ]),
      );
    // Down the page, their foot is on the left. Up the page, on the right.
    expect((await boxOf(90))?.[2]).toBeLessThan(45);
    expect((await boxOf(-90))?.[0]).toBeGreaterThan(55);
    expect(await boxOf(270)).toEqual(await boxOf(-90));
  });

  test('a highlight is light, and is no darker where its lines meet', async () => {
    const page = pageWith('', '0 g 100 0 20 100 re f');
    for (const fill of Object.keys(HIGHLIGHTS) as Fill[]) {
      const both = [
        { x: 20, y: 20, width: 160, height: 30 },
        { x: 20, y: 40, width: 160, height: 30 },
      ];
      const pdf = await annotate(page, [highlight(both, fill)]);
      const picture = pdf
        .loadPage(0)
        .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false, true);
      const pixels = picture.getPixels().slice();
      const colourAt = (x: number, y: number) =>
        Array.from(pixels.slice(y * picture.getStride() + x * 3).subarray(0, 3));
      const wanted = HIGHLIGHTS[fill].map((part) => Math.round(part * 255));
      for (const y of [30, 45, 60])
        for (const [at, part] of colourAt(60, y).entries())
          expect(Math.abs(part - (wanted[at] ?? 0)), `${fill} ${String(y)}`).toBeLessThan(3);
      expect(colourAt(110, 30)).toEqual([0, 0, 0]);
      const light = luminance(HIGHLIGHTS[fill]);
      expect(light).toBeGreaterThan(0.6);
    }
  });

  test('a line through words is thinner than half of the smallest letters', async () => {
    for (const height of [6, 12, 40]) {
      const pdf = await annotate(pageWith(''), [
        { page: 0, kind: 'strike', color: BLACK, areas: [{ ...words, height }] },
      ]);
      const [line] = /([\d.]+) w/.exec(only(pdf).get('AP', 'N').readStream().asString()) ?? [];
      expect(Number.parseFloat(line ?? '')).toBeLessThanOrEqual(Math.min(2, height * 0.1));
    }
  });

  test('can have words of their own, and have none otherwise', async () => {
    const pdf = await annotate(pageWith(''), [
      { ...highlight([words]), text: 'انظر هنا' },
      highlight([words]),
    ]);
    const [one, other] = listOf(pdf);
    expect(one?.get('Contents').asString()).toBe('انظر هنا');
    expect(other?.get('Contents').isNull()).toBe(true);
  });

  test('need a line of words', () => {
    const id = engine.open(bytesSource(pageWith('')));
    expect(() => engine.annotate(id, [], [highlight([])])).toThrow('engine-failure');
  });
});

describe('the rest of the file', () => {
  const box: PageAnnotation = { ...style, kind: 'box', area };

  test('keeps the annotations it has, and its other pages theirs', async () => {
    const pdf = openPdf(pageWith(''));
    pdf.insertPage(-1, pdf.addPage([0, 0, 200, 100], 0, {}, ''));
    const note = pdf.addObject({ Type: 'Annot', Subtype: 'Text', Rect: [0, 0, 20, 20] });
    // Both pages have the same list.
    const shared = pdf.addObject([note]);
    for (const page of [0, 1]) pdf.findPage(page).put('Annots', shared);
    const after = await annotate(pdf.saveToBuffer('').asUint8Array().slice(), [box]);
    const types = (page: number) => listOf(after, page).map((one) => one.get('Subtype').asName());
    expect([types(0), types(1)]).toEqual([['Text', 'Square'], ['Text']]);
  });

  test('goes on in a copy that was made here, and the opened file stays as it is', async () => {
    const id = engine.open(bytesSource(pageWith('')));
    const copy = engine.annotate(id, [], [box]);
    expect(copy).not.toBe(id);
    expect(engine.annotate(copy, [], [box])).toBe(copy);
    expect(listOf(await saved(copy, id))).toHaveLength(2);
    expect(listOf(await saved(id, id))).toHaveLength(0);
  });

  test('they stay with their page when it moves, and go when it goes', async () => {
    const id = engine.open(bytesSource(fixture('geometry').make()));
    const copy = engine.annotate(
      id,
      [bars],
      [3, 4].flatMap((page) => everyKind.map(([, one]) => ({ ...one, page }))),
    );
    const plain = greyOf(await saved(copy, id), 3);
    const moved = await saved(
      engine.assemble([5, 3, 0].map((page) => ({ document: copy, page }))),
      id,
    );
    expect([0, 1, 2].map((page) => listOf(moved, page).length)).toEqual([0, everyKind.length, 0]);
    const after = greyOf(moved, 1);
    const changed: (readonly number[])[] = [];
    for (let y = 0; y < plain.height; y++)
      for (let x = 0; x < plain.width; x++)
        if (after.at(x, y) !== plain.at(x, y)) changed.push([x, y, plain.at(x, y), after.at(x, y)]);
    expect(changed).toEqual([]);
  });

  test('a file with a password can be read with it, words included', async () => {
    const { make, password } = fixture('encrypted-aes-256');
    const note = { page: 0, kind: 'note', color: BLACK, at: [9, 9], text: 'Secret words' } as const;
    const id = engine.open(bytesSource(make()), password);
    const bytes = new Uint8Array(
      await engine.save(engine.annotate(id, [], [note]), { protectLike: id }).arrayBuffer(),
    );
    expect(Buffer.from(bytes).toString('latin1')).not.toContain('Secret words');
    const pdf = openPdf(bytes);
    pdf.authenticatePassword(password ?? '');
    expect(listOf(pdf).at(-1)?.get('Contents').asString()).toBe('Secret words');
  });
});

test('a word can have a line around it', async () => {
  const word: StampContent = {
    ...{ type: 'text', text: 'Approved', size: 20, color: BLACK, bold: true },
    ...{ direction: 'auto', align: 'start', frame: { line: 2, space: [10, 0] } },
  };
  const { size } = engine.drawStamp(word, 200);
  const without = engine.drawStamp({ ...word, frame: { line: 2, space: [0, 0] } }, 200).size;
  expect(size[0] - without[0]).toBeCloseTo(20);
  const at = [20, 20] as const;
  const pdf = await annotate(
    pageWith(''),
    [{ page: 0, kind: 'stamp', content: 0, at, size, name: 'Approved' }],
    [word],
  );
  expect(inkBox(pdf)).toEqual([20, 20, Math.ceil(20 + size[0]), Math.ceil(20 + size[1])]);
  // Edge puts a sign of its own on everything that has a text, also on a code that is to be scanned.
  expect(only(pdf).get('Contents').isNull()).toBe(true);
});

test('"inspect" finds comments and nothing else, and takes all of them out again', async () => {
  const look = { page: 0, color: BLACK, line: LINES.medium } as const;
  const way = { start: [5, 50], curves: [[10, 60, 20, 60, 30, 50]] } as const;
  const file = pageWith('');
  const drawn = await annotate(
    file,
    [
      { ...look, kind: 'ink', strokes: [way] },
      { ...look, kind: 'arrow', from: [10, 10], to: [60, 40] },
      { ...look, kind: 'box', area: { x: 50, y: 20, width: 40, height: 20 }, fill: 'yellow' },
      { page: 0, kind: 'note', color: BLACK, at: [100, 20], text: 'Look here' },
      { page: 0, kind: 'stamp', content: 0, at: [100, 50], size: [60, 40], name: 'Image' },
    ],
    [bars],
  );
  const id = engine.open(bytesSource(drawn.saveToBuffer('').asUint8Array().slice()));
  const found = [...engine.inspectFile(id).findings, ...engine.inspectPages(id, 0, 1).findings];
  expect([...new Set(found.map(({ thing }) => thing))]).toEqual(['comments']);
  const result = engine.cleanCopy(id, ['comments']);
  if (result.outcome === 'refused') throw new Error(result.reason);
  const clean = openPdf(new Uint8Array(await result.file.arrayBuffer()));
  expect(clean.findPage(0).get('Annots').length).toBe(0);
  expect(inkBox(clean)).toEqual(inkBox(openPdf(file)));
});
