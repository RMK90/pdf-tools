import { describe, expect, test, vi } from 'vitest';
import { fitToBytes, resizePlan } from './resize-plan.ts';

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
