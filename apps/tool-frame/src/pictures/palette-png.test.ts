import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { palettePng } from './palette-png.ts';

type Colour = readonly [number, number, number, number];

function picture(width: number, height: number, colourAt: (x: number, y: number) => Colour) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) pixels.set(colourAt(x, y), (y * width + x) * 4);
  return { width, height, pixels };
}
/** The colours that another program reads, with opacity. */
async function read(blob: Blob) {
  const pixmap = new mupdf.Image(new Uint8Array(await blob.arrayBuffer())).toPixmap();
  const samples = pixmap.getStride() / pixmap.getWidth();
  const pixels = pixmap.getPixels();
  return {
    width: pixmap.getWidth(),
    height: pixmap.getHeight(),
    samples,
    at: (x: number, y: number) => {
      const from = y * pixmap.getStride() + x * samples;
      return [...pixels.slice(from, from + samples)];
    },
  };
}
const smooth = (x: number, y: number): Colour => [x * 2, y * 2, (x + y) & 255, 255];

test.each([2, 4, 16, 200])('a picture of %i colours keeps every one exactly', async (count) => {
  const colourAt = (x: number, y: number): Colour => {
    const number = (y * 37 + x) % count;
    return [number, 255 - number, (number * 7) % 256, 255];
  };
  const source = picture(37, 11, colourAt);
  const found = await read(await palettePng(source, 256));
  expect([found.width, found.height]).toEqual([37, 11]);
  for (const [x, y] of [
    [0, 0],
    [36, 0],
    [5, 7],
    [36, 10],
  ] as const) {
    expect(found.at(x, y).slice(0, 3)).toEqual(colourAt(x, y).slice(0, 3));
  }
});

test('many colours become few, near to what they were on average', async () => {
  const source = picture(128, 128, smooth);
  const found = await read(await palettePng(source, 64));
  const seen = new Set<string>();
  let [difference, count] = [0, 0];
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const colour = found.at(x, y).slice(0, 3);
      seen.add(colour.join());
      colour.forEach((value, side) => {
        difference += Math.abs(value - (smooth(x, y)[side] ?? 0));
        count++;
      });
    }
  }
  expect(seen.size).toBeLessThanOrEqual(64);
  expect(difference / count).toBeLessThan(16);
});

test('see-through parts stay see-through, and half see-through ones half', async () => {
  const source = picture(30, 10, (x) =>
    x < 10 ? [9, 9, 9, 0] : x < 20 ? [200, 30, 30, 128] : [200, 30, 30, 255],
  );
  const found = await read(await palettePng(source, 256));
  expect(found.samples).toBe(4);
  expect([5, 15, 25].map((x) => found.at(x, 5)[3])).toEqual([0, 128, 255]);
});

test('is smaller with fewer colours', async () => {
  const source = picture(200, 200, (x, y) => [x, y, (x * y) & 255, 255]);
  const [many, few] = [await palettePng(source, 256), await palettePng(source, 32)];
  expect(few.size).toBeLessThan(many.size);
  expect(many.type).toBe('image/png');
});
