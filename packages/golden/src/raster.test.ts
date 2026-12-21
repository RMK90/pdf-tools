import { expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { differingShare, renderPdf, type Raster } from './raster.ts';

function square(width: number, height: number, paint: (x: number, y: number) => number): Raster {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++)
      pixels.fill(paint(x, y), (y * width + x) * 4, (y * width + x) * 4 + 3);
  }
  return { width, height, pixels };
}
const white = square(20, 20, () => 255);

test('equal pictures do not differ', () => {
  expect(
    differingShare(
      white,
      square(20, 20, () => 255),
    ),
  ).toBe(0);
});

test('a change that nobody can see is tolerated', () => {
  expect(
    differingShare(
      white,
      square(20, 20, () => 253),
    ),
  ).toBe(0);
});

test('counts the share of pixels that visibly differ', () => {
  const half = square(20, 20, (x) => (x < 10 ? 0 : 255));
  expect(differingShare(white, half)).toBeCloseTo(0.5, 1);
});

test('pictures of different size differ completely', () => {
  expect(
    differingShare(
      white,
      square(20, 21, () => 255),
    ),
  ).toBe(1);
});

test('renders at a fixed resolution', () => {
  const { width, height, pixels } = renderPdf(fixture('images').make(), { page: 0, dpi: 36 });
  expect([width, height]).toEqual([298, 421]);
  expect(pixels).toHaveLength(298 * 421 * 4);
});

test('tells two documents apart', () => {
  const options = { page: 0, dpi: 72 };
  const [images, scanned] = ['images', 'scanned'].map((name) =>
    renderPdf(fixture(name).make(), options),
  ) as [Raster, Raster];
  expect(differingShare(images, scanned)).toBeGreaterThan(0.05);
});
