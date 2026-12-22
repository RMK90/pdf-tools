import type { Raster } from './raster.ts';

const WINDOW = 8;
const STEP = 4;
// The constants of Wang, Bovik, Sheikh and Simoncelli (2004), for 8-bit values.
const C1 = (0.01 * 255) ** 2;
const C2 = (0.03 * 255) ** 2;

/**
 * Structural similarity of two pictures, from 0 to 1, on their lightness. The mean over windows of
 * 8 by 8 pixels, every 4 pixels. Written here, after the published formula, so that it needs no
 * dependency.
 */
export function similarity(a: Raster, b: Raster): number {
  if (a.width !== b.width || a.height !== b.height) return 0;
  const [first, second] = [lightness(a), lightness(b)];
  const { width, height } = a;
  let total = 0;
  let windows = 0;
  for (let top = 0; top + WINDOW <= height; top += STEP) {
    for (let left = 0; left + WINDOW <= width; left += STEP) {
      let [sumA, sumB, sumAA, sumBB, sumAB] = [0, 0, 0, 0, 0];
      for (let y = top; y < top + WINDOW; y++) {
        for (let x = left; x < left + WINDOW; x++) {
          const [p, q] = [first[y * width + x] ?? 0, second[y * width + x] ?? 0];
          sumA += p;
          sumB += q;
          sumAA += p * p;
          sumBB += q * q;
          sumAB += p * q;
        }
      }
      const n = WINDOW * WINDOW;
      const [meanA, meanB] = [sumA / n, sumB / n];
      const varianceA = sumAA / n - meanA * meanA;
      const varianceB = sumBB / n - meanB * meanB;
      const covariance = sumAB / n - meanA * meanB;
      total +=
        ((2 * meanA * meanB + C1) * (2 * covariance + C2)) /
        ((meanA * meanA + meanB * meanB + C1) * (varianceA + varianceB + C2));
      windows += 1;
    }
  }
  return windows === 0 ? 0 : total / windows;
}

/** Rec. 601 luma of RGBA pixels. */
function lightness({ width, height, pixels }: Raster): Float64Array {
  const values = new Float64Array(width * height);
  for (let index = 0; index < values.length; index++) {
    const at = index * 4;
    values[index] =
      0.299 * (pixels[at] ?? 0) + 0.587 * (pixels[at + 1] ?? 0) + 0.114 * (pixels[at + 2] ?? 0);
  }
  return values;
}
