import { describe, expect, test, vi } from 'vitest';
import { fitBetween, fitToBytes, resizePlan } from './resize-plan.ts';

const wide = { width: 2000, height: 1000 };

describe('resizePlan', () => {
  test('keeps the size', () => {
    expect(resizePlan(wide, { type: 'keep' })).toEqual({
      canvas: { width: 2000, height: 1000 },
      from: [0, 0, 2000, 1000],
      to: [0, 0, 2000, 1000],
    });
  });

  test('fits the whole picture into the exact size, in its middle', () => {
    const size = { type: 'fit', width: 500, height: 500 } as const;
    expect(resizePlan(wide, size)).toEqual({
      canvas: { width: 500, height: 500 },
      from: [0, 0, 2000, 1000],
      to: [0, 125, 500, 250],
    });
  });

  test('fills the exact size, and cuts off what is too much on both sides alike', () => {
    const size = { type: 'crop', width: 500, height: 500 } as const;
    expect(resizePlan(wide, size)).toEqual({
      canvas: { width: 500, height: 500 },
      from: [500, 0, 1000, 1000],
      to: [0, 0, 500, 500],
    });
  });
});

/** An encoder whose files grow with the pixels and the quality. */
const encoder = (full: number, takesQuality = true) =>
  vi.fn((scale: number, quality: number) =>
    Promise.resolve(
      new Blob(['x'.repeat(Math.ceil(full * scale * scale * (takesQuality ? quality : 1)))]),
    ),
  );

describe('fitToBytes', () => {
  test('without a limit, the best quality', async () => {
    const encode = encoder(10_000);
    const result = await fitToBytes(encode, { takesQuality: true });
    expect(result.scale).toBe(1);
    expect(encode).toHaveBeenCalledTimes(1);
  });

  test('finds a quality close below the limit, with every pixel', async () => {
    const result = await fitToBytes(encoder(10_000), { target: 7000, takesQuality: true });
    expect(result).toMatchObject({ reached: true, scale: 1 });
    expect(result.blob.size).toBeLessThanOrEqual(7000);
    expect(result.blob.size).toBeGreaterThan(6500);
  });

  test('takes pixels away once quality alone is not enough', async () => {
    const result = await fitToBytes(encoder(100_000), { target: 7000, takesQuality: true });
    expect(result.reached).toBe(true);
    expect(result.scale).toBeLessThan(1);
    expect(result.blob.size).toBeLessThanOrEqual(7000);
    expect(result.blob.size).toBeGreaterThan(5000);
  });

  test('has only pixels to take away where a format has no quality', async () => {
    const result = await fitToBytes(encoder(100_000, false), { target: 7000, takesQuality: false });
    expect(result.reached).toBe(true);
    expect(result.blob.size).toBeGreaterThan(5000);
  });

  test('gives the smallest there is when a limit is out of reach, and ends', async () => {
    const encode = vi.fn(() => Promise.resolve(new Blob(['x'.repeat(9000)])));
    const result = await fitToBytes(encode, { target: 5000, takesQuality: true });
    expect(result).toMatchObject({ reached: false });
    expect(encode.mock.calls.length).toBeLessThan(30);
  });
});

describe('a file between two sizes, with its pixels as they are', () => {
  /** Grows with the quality, from "least" to "most" bytes, a good deal faster near the end. */
  const encoder = (least: number, most: number) => {
    const asked: number[] = [];
    const encode = (quality: number) => {
      asked.push(quality);
      return Promise.resolve(new Blob([new Uint8Array(least + (most - least) * quality ** 4)]));
    };
    return { encode, asked };
  };

  test('keeps the best quality while that is inside', async () => {
    const { encode, asked } = encoder(1000, 30_000);
    const { size } = await fitBetween(encode, { to: 40_000 });
    expect(size).toBeGreaterThan(15_000);
    expect(asked).toEqual([0.92]);
  });

  test('goes down to the upper limit', async () => {
    const { encode } = encoder(1000, 100_000);
    const { size } = await fitBetween(encode, { from: 10_000, to: 20_000 });
    expect(size).toBeLessThanOrEqual(20_000);
    expect(size).toBeGreaterThan(18_000);
  });

  test('goes up to the lower limit, and not over the upper one', async () => {
    const { encode } = encoder(1000, 24_000);
    const { size } = await fitBetween(encode, { from: 19_000, to: 22_000 });
    expect(size).toBeGreaterThanOrEqual(19_000);
    expect(size).toBeLessThanOrEqual(22_000);
  });

  test('gives the nearest size when a limit cannot be met', async () => {
    const small = await fitBetween(encoder(100, 8000).encode, { from: 10_000, to: 20_000 });
    expect(small.size).toBe(8000);
    const large = await fitBetween(encoder(50_000, 90_000).encode, { to: 20_000 });
    expect(large.size).toBeLessThan(51_000);
  });

  test('without limits it is made once', async () => {
    const { encode, asked } = encoder(1000, 30_000);
    await fitBetween(encode, {});
    expect(asked).toHaveLength(1);
  });
});
