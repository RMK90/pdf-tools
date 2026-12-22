import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { bytesSource } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

const engine = createMupdfEngine();

/** A page of 400 by 600 with a black box of 100 by 50, whose top left corner is seen at 60, 80. */
function boxPdf(rotate = 0, withBox = true, crop?: [number, number, number, number]) {
  const pdf = new mupdf.PDFDocument();
  const content = withBox ? '0 g 60 470 100 50 re f' : '';
  const page = pdf.addPage([0, 0, 400, 600], rotate as 0, {}, content);
  if (crop !== undefined) page.put('CropBox', crop);
  pdf.insertPage(-1, page);
  return bytesSource(new Uint8Array(pdf.saveToBuffer('').asUint8Array()));
}
const near = (box: readonly number[] | undefined, expected: readonly number[]) => {
  expect(box).toHaveLength(4);
  for (const [at, value] of expected.entries()) {
    expect(Math.abs((box?.[at] ?? Infinity) - value)).toBeLessThan(1.5);
  }
};

describe('cropping', () => {
  test('shows only the part that was asked for', async () => {
    const id = engine.crop(engine.open(boxPdf()), [{ page: 0, box: [50, 70, 200, 100] }]);
    expect(engine.pageSizes(id)).toEqual([[200, 100]]);
    near(engine.contentBoxes(id, [0])[0], [10, 10, 100, 50]);
    // Hidden, not deleted: the page says so, and here is why.
    const bytes = new Uint8Array(await engine.save(id).arrayBuffer());
    const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
    expect(pdf?.findPage(0).get('MediaBox').toString()).toContain('400');
  });

  test.each([90, 180, 270])('goes by what is seen on a page turned by %i', (rotation) => {
    const id = engine.open(boxPdf(rotation));
    const [seen] = engine.contentBoxes(id, [0]);
    if (seen === undefined) throw new Error('Nothing found');
    const cropped = engine.crop(id, [{ page: 0, box: seen }]);
    const [[width, height] = [0, 0]] = engine.pageSizes(cropped);
    near([0, 0, width, height], [0, 0, seen[2], seen[3]]);
    near(engine.contentBoxes(cropped, [0])[0], [0, 0, seen[2], seen[3]]);
  });

  test('a page cropped before is cropped further, never opened up', () => {
    const id = engine.open(boxPdf(0, true, [50, 400, 250, 550]));
    near(engine.contentBoxes(id, [0])[0], [10, 30, 100, 50]);
    const cropped = engine.crop(id, [{ page: 0, box: [-20, -20, 120, 500] }]);
    expect(engine.pageSizes(cropped)).toEqual([[100, 150]]);
  });

  test('a box with nothing in it is refused, and leaves the page as it was', () => {
    const id = engine.open(boxPdf());
    expect(engine.pageSizes(engine.crop(id, [{ page: 0, box: [900, 900, 10, 10] }]))).toEqual([
      [400, 600],
    ]);
  });

  test('an empty page has no content to go by', () => {
    expect(engine.contentBoxes(engine.open(boxPdf(0, false)), [0])).toEqual([undefined]);
  });
});
