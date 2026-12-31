import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { fixture } from '../../../../fixtures/index.ts';
import { photoJpeg } from '../../../../fixtures/pictures.ts';
import { bytesSource, type Engine } from '../engine.ts';
import { createMupdfEngine } from '../mupdf-engine.ts';
import { fontFiles } from '../text/font-files.ts';
import type { StampContent, StampPlace } from './index.ts';

let engine: Engine;
beforeAll(() => {
  engine = createMupdfEngine();
  engine.useFonts({
    arabic: bytesSource(readFileSync(fontFiles.arabic)),
    latin: bytesSource(readFileSync(fontFiles.latin)),
  });
});

const BLACK = [0, 0, 0] as const;
/** A black square, which is easy to find in a picture of the page. */
const square: StampContent = {
  type: 'strokes',
  size: [10, 10],
  color: BLACK,
  strokes: [{ width: 10, start: [0, 5], curves: [[0, 5, 10, 5, 10, 5]] }],
};

function pageWith(entries: string, content = ''): Uint8Array {
  const pdf = new mupdf.PDFDocument();
  const page = pdf.addPage([0, 0, 200, 100], 0, {}, content);
  pdf.insertPage(-1, page);
  for (const entry of entries.split(';').filter(Boolean)) {
    const [key = '', ...values] = entry.split(' ');
    const value = values.length === 1 ? Number(values[0]) : values.map(Number);
    page.put(key, value);
  }
  return pdf.saveToBuffer('').asUint8Array().slice();
}

async function stamp(
  file: Uint8Array,
  contents: readonly StampContent[],
  places: readonly StampPlace[],
) {
  const id = engine.open(bytesSource(file));
  const stamped = engine.stamp(id, contents, places);
  const bytes = new Uint8Array(await engine.save(stamped, { protectLike: id }).arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}

/** The box of everything darker than half, as the page is seen, in points. */
function inkBox(pdf: mupdf.PDFDocument, index = 0, limit = 128) {
  const pixmap = pdf
    .loadPage(index)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
  const [width, pixels] = [pixmap.getWidth(), pixmap.getPixels()];
  let box: [number, number, number, number] | undefined;
  pixels.forEach((value, at) => {
    if (value >= limit) return;
    const [x, y] = [at % width, Math.floor(at / width)];
    box = [
      Math.min(box?.[0] ?? x, x),
      Math.min(box?.[1] ?? y, y),
      Math.max(box?.[2] ?? 0, x + 1),
      Math.max(box?.[3] ?? 0, y + 1),
    ];
  });
  return box;
}

const at = (x: number, y: number, more: Partial<StampPlace> = {}): StampPlace => ({
  content: 0,
  page: 0,
  at: [x, y],
  ...more,
});

describe('where a stamp goes', () => {
  test.each([
    ['a plain page', '', [20, 30, 30, 40]],
    ['a page that does not begin at zero', 'MediaBox -50 20 150 120', [20, 30, 30, 40]],
    ['a cropped page', 'CropBox 40 10 160 90', [20, 30, 30, 40]],
    ['a page turned by 90 degrees', 'Rotate 90', [20, 30, 30, 40]],
    ['a page turned by 180 degrees', 'Rotate 180', [20, 30, 30, 40]],
    ['a cropped page turned by 270 degrees', 'Rotate 270;CropBox 40 10 160 90', [20, 30, 30, 40]],
  ])('from the top left corner that people see: %s', async (_name, entries, box) => {
    expect(inkBox(await stamp(pageWith(entries), [square], [at(20, 30)]))).toEqual(box);
  });

  test('by any point of its box, in any size', async () => {
    const place = at(100, 50, { anchor: [0.5, 0.5], size: [40, 20] });
    expect(inkBox(await stamp(pageWith(''), [square], [place]))).toEqual([80, 40, 120, 60]);
    const corner = at(200, 100, { anchor: [1, 1] });
    expect(inkBox(await stamp(pageWith(''), [square], [corner]))).toEqual([190, 90, 200, 100]);
  });

  test('turned clockwise around the point it is placed by', async () => {
    const place = at(100, 50, { size: [40, 10], rotation: 90 });
    // It began to the right and below the point. A quarter turn puts it to the left and below.
    expect(inkBox(await stamp(pageWith(''), [square], [place]))).toEqual([90, 50, 100, 90]);
  });

  test('upright on a turned page, where text begins at the left', async () => {
    const text: StampContent = {
      type: 'text',
      text: 'IIIIIIII',
      size: 20,
      color: BLACK,
      direction: 'ltr',
      align: 'start',
    };
    const box = inkBox(await stamp(pageWith('Rotate 90'), [text], [at(10, 20)])) ?? [0, 0, 0, 0];
    expect(box[0]).toBeGreaterThanOrEqual(10);
    expect(box[2] - box[0]).toBeGreaterThan(box[3] - box[1]);
  });
});

describe('how it looks', () => {
  test('below the page, what is on the page covers it', async () => {
    const white = pageWith('', '1 g 0 0 200 100 re f');
    expect(inkBox(await stamp(white, [square], [at(20, 30)]))).toBeDefined();
    expect(inkBox(await stamp(white, [square], [at(20, 30, { below: true })]))).toBeUndefined();
  });

  test('see-through', async () => {
    const pdf = await stamp(pageWith(''), [square], [at(20, 30, { opacity: 0.25 })]);
    const pixels = pdf
      .loadPage(0)
      .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false)
      .getPixels();
    expect(pixels[35 * 200 + 25]).toBeGreaterThan(180);
    expect(pixels[35 * 200 + 25]).toBeLessThan(200);
  });

  test('text can have paper of its own, which covers what is under it', async () => {
    const black = pageWith('', '0 g 0 0 200 100 re f');
    const text = {
      type: 'text',
      text: 'IIII',
      size: 20,
      color: BLACK,
      direction: 'auto',
      align: 'start',
    } as const;
    const lightAt = async (content: StampContent) => {
      const pdf = await stamp(black, [content], [at(20, 30)]);
      const pixels = pdf
        .loadPage(0)
        .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false)
        .getPixels();
      return pixels[32 * 200 + 22];
    };
    expect(await lightAt(text)).toBe(0);
    expect(await lightAt({ ...text, background: [1, 1, 1] })).toBe(255);
  });

  test('a picture, upright and with its proportions', async () => {
    const picture: StampContent = {
      type: 'picture',
      picture: bytesSource(photoJpeg({ size: [60, 30], orientation: 6 })),
    };
    const pdf = await stamp(pageWith(''), [picture], [at(10, 10, { size: [30, 60] })]);
    expect(inkBox(pdf, 0, 250)).toEqual([10, 10, 40, 70]);
  });

  test.each([
    'q 0.1 0 0 0.1 0 0 cm',
    'Q q 5 0 0 5 9 9 cm q',
    '2 0 0 2 0 0 cm Q',
    '1 0 0 -1 0 100 cm',
  ])('is not moved by what the page left behind: %s', async (content) => {
    expect(inkBox(await stamp(pageWith('', content), [square], [at(20, 30)]))).toEqual([
      20, 30, 30, 40,
    ]);
  });
});

describe('what happens to the document', () => {
  test('a page that restores more than it saved looks as browsers show it', async () => {
    // They ignore a state restored without having been saved, so the scale stays.
    const page = pageWith('', '2 0 0 2 0 0 cm Q 10 10 20 20 re f');
    expect(inkBox(await stamp(page, [square], [at(300, 300)]))).toEqual([20, 40, 60, 80]);
  });

  test('what people wrote is content for programs that read aloud, a stamp is not', async () => {
    const contentWith = async (more: Partial<StampPlace>) => {
      const pdf = await stamp(pageWith(''), [square], [at(20, 30, more)]);
      let all = '';
      pdf
        .findPage(0)
        .get('Contents')
        .forEach((piece) => {
          all += piece.readStream().asString();
        });
      return all;
    };
    expect(await contentWith({})).toContain('/Artifact BMC');
    expect(await contentWith({ isContent: true })).not.toContain('/Artifact');
  });

  test('the same content on many pages is stored once', async () => {
    const file = fixture('structure').make();
    const places = [0, 1, 2, 3].map((page) => ({ ...at(20, 30), page }));
    const pdf = await stamp(file, [square], places);
    const stored = new Set(
      places.map(({ page }) => {
        let number = 0;
        pdf
          .findPage(page)
          .get('Resources', 'XObject')
          .forEach((value) => {
            number = value.asIndirect();
          });
        return number;
      }),
    );
    expect(stored.size).toBe(1);
  });

  test('pages that share their resources and contents do not get the stamp of another', async () => {
    const source = new mupdf.PDFDocument();
    const shared = source.addObject({ Font: {} });
    const content = source.addStream('0 g', {});
    for (let page = 0; page < 2; page++) {
      const added = source.addPage([0, 0, 200, 100], 0, shared, '');
      added.put('Contents', content);
      source.insertPage(-1, added);
    }
    const file = source.saveToBuffer('').asUint8Array().slice();
    const pdf = await stamp(file, [square], [at(20, 30)]);
    expect(inkBox(pdf, 0)).toEqual([20, 30, 30, 40]);
    expect(inkBox(pdf, 1)).toBeUndefined();
  });

  test('text, links, bookmarks and form fields stay, and the opened file is not touched', () => {
    const id = engine.open(bytesSource(fixture('structure').make()));
    const before = engine.extractText(id, 0);
    const stamped = engine.stamp(id, [square], [at(20, 30)]);
    expect(engine.extractText(stamped, 0)).toBe(before);
    expect(engine.outlinePages(stamped)).toEqual(engine.outlinePages(id));
    expect(engine.stamp(id, [square], [])).not.toBe(id);
  });

  test('a page or content that is not there is refused', () => {
    const id = engine.open(bytesSource(pageWith('')));
    expect(() => engine.stamp(id, [square], [{ ...at(0, 0), page: 1 }])).toThrow('engine-failure');
    expect(() => engine.stamp(id, [], [at(0, 0)])).toThrow('engine-failure');
  });
});

test('text is measured before it is placed', () => {
  const [width, height] = engine.measureText('مرحبا', {
    size: 20,
    direction: 'rtl',
    align: 'start',
  });
  expect(width).toBeGreaterThan(20);
  expect(height).toBe(32);
});

describe('a stamp by itself, for the screen', () => {
  test('has the size asked for, and nothing behind it', () => {
    const { width, height, pixels, size } = engine.drawStamp(
      {
        type: 'strokes',
        size: [40, 20],
        color: [1, 0, 0],
        strokes: [{ width: 4, start: [0, 10], curves: [[0, 10, 20, 10, 20, 10]] }],
      },
      200,
    );
    expect([width, height]).toEqual([200, 100]);
    expect(size).toEqual([40, 20]);
    const pixel = (x: number, y: number) => [
      ...pixels.slice((y * 200 + x) * 4, (y * 200 + x) * 4 + 4),
    ];
    expect(pixel(50, 50)).toEqual([255, 0, 0, 255]);
    expect(pixel(150, 50)[3]).toBe(0);
  });

  test('edges keep their colour while they fade, so that they are not grey on white', () => {
    const { pixels } = engine.drawStamp(
      { type: 'text', text: 'سلام', size: 40, color: [1, 0, 0], direction: 'rtl', align: 'start' },
      100,
    );
    let faded = 0;
    for (let at = 0; at < pixels.length; at += 4) {
      const opacity = pixels[at + 3] ?? 0;
      if (opacity < 20 || opacity > 200) continue;
      faded++;
      expect(pixels[at]).toBeGreaterThan(240);
    }
    expect(faded).toBeGreaterThan(10);
  });
});

test('a stamp as a file is a PNG, see-through and in its own colour, as large as it is asked for', async () => {
  const blue = [0.05, 0.15, 0.6] as const;
  const file = engine.stampPicture(
    {
      type: 'strokes',
      size: [40, 20],
      color: blue,
      strokes: [{ width: 4, start: [2, 2], curves: [[10, 6, 20, 10, 38, 18]] }],
    },
    2,
  );
  expect(file.type).toBe('image/png');
  const bytes = new Uint8Array(await file.arrayBuffer());
  // The header of a PNG: its size, 8 bits, and colours with their opacity.
  const header = new DataView(bytes.buffer);
  expect([header.getUint32(16), header.getUint32(20)]).toEqual([80, 40]);
  expect([bytes[24], bytes[25]]).toEqual([8, 6]);
  const pixmap = new mupdf.Image(bytes).toPixmap();
  const pixels = pixmap.getPixels();
  let [ink, faded, nothing] = [0, 0, 0];
  for (let at = 0; at < pixels.length; at += 4) {
    const opacity = pixels[at + 3] ?? 0;
    if (opacity === 0) nothing++;
    else if (opacity < 255) faded++;
    else {
      ink++;
      const colour = [...pixels.slice(at, at + 3)];
      colour.forEach((part, side) => {
        expect(Math.abs(part - (blue[side] ?? 0) * 255)).toBeLessThan(2);
      });
    }
  }
  expect(ink).toBeGreaterThan(200);
  expect(faded).toBeGreaterThan(20);
  expect(nothing).toBeGreaterThan(1500);
});
