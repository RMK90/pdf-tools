import { expect, test } from 'vitest';
import type { Raster } from './raster.ts';
import { similarity } from './ssim.ts';

const picture = (width: number, height: number, at: (x: number, y: number) => number): Raster => {
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = at(x, y);
      pixels.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  return { width, height, pixels };
};

const waves = (x: number, y: number) => 128 + 100 * Math.sin(x / 3) * Math.cos(y / 5);

test('a picture is fully similar to itself', () => {
  expect(similarity(picture(64, 64, waves), picture(64, 64, waves))).toBeCloseTo(1, 6);
});

test('slight noise costs a little, a shifted picture a lot, a flat one more', () => {
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 10;
  const original = picture(64, 64, waves);
  const noisy = similarity(
    original,
    picture(64, 64, (x, y) => waves(x, y) + noise()),
  );
  const shifted = similarity(
    original,
    picture(64, 64, (x, y) => waves(x + 5, y)),
  );
  const flat = similarity(
    original,
    picture(64, 64, () => 128),
  );
  expect(noisy).toBeGreaterThan(0.9);
  expect(noisy).toBeLessThan(1);
  expect(shifted).toBeLessThan(noisy);
  expect(flat).toBeLessThan(0.1);
});

test('pictures of different sizes are not similar at all', () => {
  expect(similarity(picture(64, 64, waves), picture(64, 32, waves))).toBe(0);
});
