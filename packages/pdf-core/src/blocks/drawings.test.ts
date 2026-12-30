import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import type { Box } from '@pdf-tools/reading';
import { asDrawn } from './as-drawn.ts';
import { DrawingStore } from './drawings.ts';
import { PictureStore } from './pictures.ts';

/** A page of 200 by 200 points, measured from its top as everywhere else. */
function pageWith(content: string): mupdf.PDFPage {
  const document = new mupdf.PDFDocument();
  const font = document.addObject({ Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica' });
  const pixels = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, 4, 4], false);
  pixels.clear(90);
  const image = document.addImage(new mupdf.Image(pixels));
  const resources = document.addObject({ Font: { F: font }, XObject: { I: image } });
  const flipped = `1 0 0 -1 0 200 cm ${content}`;
  document.insertPage(-1, document.addPage([0, 0, 200, 200], 0, resources, flipped));
  return document.loadPage(0);
}
const rounded = (box: Box | undefined) => box?.map(Math.round);
const CIRCLE = '40 60 m 40 71 31 80 20 80 c 9 80 0 71 0 60 c 0 49 9 40 20 40 c 31 40 40 49 40 60 c';

test('a picture that something cuts is as large as what can be seen of it', () => {
  const picture = 'q 100 0 0 100 0 0 cm /I Do Q';
  const seen = (cut: string) => asDrawn(mupdf, pageWith(`q ${cut} W n ${picture} Q`)).pictures[0];
  expect(rounded(seen('10 20 30 40 re')?.seen)).toEqual([10, 20, 40, 60]);
  expect(seen('10 20 30 40 re')?.isCutOut).toBe(false);
  expect(seen(CIRCLE)?.isCutOut).toBe(true);
  expect(rounded(seen(CIRCLE)?.seen)).toEqual([0, 40, 40, 80]);
});

test('a picture that is seen through stays so', () => {
  const document = new mupdf.PDFDocument();
  const pixels = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, 4, 4], false);
  pixels.clear(0);
  const image = document.addImage(new mupdf.Image(pixels));
  const group = document.addStream('100 0 0 100 0 0 cm /I Do', {
    ...{ Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 100, 100] },
    ...{ Group: { S: 'Transparency' }, Resources: { XObject: { I: image } } },
  });
  const half = document.addObject({ Type: 'ExtGState', ca: 0.4, BM: 'Multiply' });
  const resources = document.addObject({ XObject: { G: group }, ExtGState: { H: half } });
  document.insertPage(
    -1,
    document.addPage([0, 0, 200, 200], 0, resources, '1 0 0 -1 0 200 cm q /H gs /G Do Q'),
  );
  const page = document.loadPage(0);
  const [seen] = asDrawn(mupdf, page).pictures;
  expect(seen?.isCutOut).toBe(true);
  const pictures = new PictureStore(mupdf);
  const own = new DrawingStore(mupdf, pictures).cutOut(page, 0, [0, 0, 100, 100]);
  const bytes = pictures.pictures.get(own ?? -1)?.bytes ?? new Uint8Array();
  const shown = new mupdf.Image(bytes).toPixmap();
  expect(shown.getAlpha()).toBe(1);
  // The last of the four numbers of a dot says how much is seen of it.
  expect((shown.getPixels()[3] ?? 0) / 255).toBeCloseTo(0.4, 1);
});

test('a large photo gets white for its holes only where nothing lies under it', () => {
  const pictures = new PictureStore(mupdf);
  const draw = (hasHoles: boolean) => {
    const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, 700, 700], hasHoles);
    const pixels = pixmap.getPixels();
    for (let at = 0; at < pixels.length; at++) pixels[at] = at % 4 === 3 ? 100 : at % 97;
    return pixmap;
  };
  const typeOf = (number: number | undefined) => pictures.pictures.get(number ?? -1)?.type;
  expect(typeOf(pictures.keepPhoto(draw, false))).toBe('image/jpeg');
  expect(typeOf(pictures.keepPhoto(draw, true))).toBe('image/png');
});

test('a shadow that is seen through stays so', () => {
  const document = new mupdf.PDFDocument();
  const colours = { FunctionType: 2, Domain: [0, 1], C0: [0, 0, 0], C1: [0.1, 0, 0], N: 1 };
  const shading = document.addObject({
    ...{ ShadingType: 2, ColorSpace: 'DeviceRGB', Coords: [0, 0, 100, 0] },
    ...{ Function: colours, Extend: [true, true] },
  });
  const group = document.addStream('0 0 100 100 re W n /S sh', {
    ...{ Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 100, 100] },
    ...{ Group: { S: 'Transparency' }, Resources: { Shading: { S: shading } } },
  });
  const part = document.addObject({ Type: 'ExtGState', ca: 0.2, BM: 'Multiply' });
  const resources = document.addObject({ XObject: { G: group }, ExtGState: { P: part } });
  document.insertPage(
    -1,
    document.addPage([0, 0, 200, 200], 0, resources, '1 0 0 -1 0 200 cm q /P gs /G Do Q'),
  );
  const [seen] = asDrawn(mupdf, document.loadPage(0)).pictures;
  expect(seen).toMatchObject({ isShade: true, isCutOut: true });
});

test('a line as thick as a shade is known by the box that the list of the page gives it', () => {
  const page = pageWith('0 0 1 RG 15 w 20 50 m 80 50 l S 1 w 20 90 m 80 90 l S');
  const { thick } = asDrawn(mupdf, page);
  const listed: Box[] = [];
  page.toStructuredText('vectors').walk({
    onVector(box) {
      listed.push([...box]);
    },
  });
  expect(thick.map(({ line }) => rounded(line))).toEqual([[20, 43, 80, 58]]);
  expect(rounded(thick[0]?.box)).toEqual(rounded(listed[0]));
});

test('a line of dots or dashes is named, and its two ends that are drawn apart are none', () => {
  const styles = (content: string) =>
    asDrawn(mupdf, pageWith(content)).broken.map(({ style }) => style);
  expect(styles('1 J 1 w [0 3] 0 d 50 20 m 50 180 l S')).toEqual(['dotted']);
  expect(styles('1 w [6 3] 0 d 50 20 m 50 180 l S')).toEqual(['dashed']);
  expect(styles('1 w 50 20 m 50 180 l S')).toEqual([]);
  // As a program for books writes it: the first and the last dot, one path.
  expect(asDrawn(mupdf, pageWith('1 J 1 w 50 20 m 50 20 l 50 180 m 50 180 l S')).covered).toEqual([
    expect.any(Array),
  ]);
});

test('what a shade covers later is named, and nothing else', () => {
  const lines = '1 w 20 50 m 80 50 l S 20 150 m 80 150 l S';
  const covered = (content: string) => asDrawn(mupdf, pageWith(content)).covered.length;
  expect(covered(`${lines} 0.9 g 10 10 100 100 re f`)).toBe(1);
  expect(covered(`0.9 g 10 10 100 100 re f ${lines}`)).toBe(0);
  // Something round does not cover the corners of its box.
  expect(covered(`1 w 1 41 m 5 41 l S 0.9 g ${CIRCLE} f`)).toBe(0);
});

test('a drawing is a picture without the text on it, and the same one twice is one', () => {
  const pictures = new PictureStore(mupdf);
  const store = new DrawingStore(mupdf, pictures);
  const add = (content: string, box: Box) =>
    store.add(pageWith(content), [{ box, isOnShade: false, picturesBefore: 0 }], [0, 0]);
  const mark = `0 0.5 0 rg ${CIRCLE} f`;
  const text = '0 g BT /F 20 Tf 1 0 0 -1 2 65 Tm (Text) Tj ET';
  const [plain] = add(mark, [0, 40, 40, 80]);
  const [written] = add(`${mark} ${text}`, [0, 40, 40, 80]);
  const [moved] = add(`q 1 0 0 1 50 60 cm ${mark} Q`, [50, 100, 90, 140]);
  const [other] = add(`0.5 0 0 rg ${CIRCLE} f`, [0, 40, 40, 80]);
  expect(plain).toMatchObject({ stands: 'behind', box: [0, 40, 40, 80] });
  expect(written?.picture).toBe(plain?.picture);
  expect(moved?.picture).toBe(plain?.picture);
  expect(other?.picture).not.toBe(plain?.picture);
  expect(pictures.pictures.size).toBe(2);
});
