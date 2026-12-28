import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import {
  nearness,
  photograph,
  scan,
  screenshot,
  type Drawing,
} from '../../../../../fixtures/quality.ts';
import { fieldsAvif } from '../../../../../fixtures/pictures.ts';
import { qualityFor, stepsFor, stepsOf } from '@pdf-tools/pdf-core/jpeg-steps';
import { howWritten, settingsFor } from './source.ts';
import { startJpeg, type JpegSettings } from './write.ts';

const folder = new URL('.', import.meta.url);
const write = await startJpeg(readFileSync(new URL('encoder.wasm', folder)));

const rowsOf =
  ({ width, pixels }: Drawing) =>
  (from: number, count: number) =>
    pixels.subarray(from * width * 4, (from + count) * width * 4);

const make = async (drawing: Drawing, settings: Partial<JpegSettings> = {}) =>
  new Uint8Array(
    await (
      await write(rowsOf(drawing), drawing, {
        steps: stepsOf(0.92),
        sampling: [1, 1],
        ...settings,
      })
    ).arrayBuffer(),
  );

/** By libjpeg, which shares nothing with the encoder. */
function decoded(bytes: Uint8Array) {
  const pixmap = new mupdf.Image(bytes).toPixmap();
  return { width: pixmap.getWidth(), height: pixmap.getHeight(), pixels: pixmap.getPixels() };
}
function byLibjpeg({ width, height, pixels }: Drawing): Uint8Array {
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const rgb = pixmap.getPixels();
  for (let from = 0, to = 0; from < pixels.length; from += 4, to += 3)
    for (let colour = 0; colour < 3; colour++) rgb[to + colour] = pixels[from + colour] ?? 0;
  return pixmap.asJPEG(92).slice();
}
const near = (drawing: Drawing, bytes: Uint8Array) =>
  nearness(drawing.pixels, decoded(bytes).pixels, [4, 3]);

const drawings = {
  photograph: photograph(301, 203),
  screenshot: screenshot(301, 203),
  scan: scan(301, 203),
};

describe('a JPG written by our own encoder', () => {
  test.each(Object.entries(drawings))('%s: is what was drawn, in its size', async (_, drawing) => {
    const bytes = await make(drawing);
    expect(decoded(bytes)).toMatchObject({ width: 301, height: 203 });
    // As near as libjpeg comes with the same steps. That one writes in passes, which saves up to 8%.
    const other = byLibjpeg(drawing);
    expect(near(drawing, bytes)).toBeGreaterThan(near(drawing, other) - 0.1);
    expect(bytes.length).toBeLessThan(other.length * 1.09);
  });

  test('says its sampling and its steps, and is read back by them', async () => {
    for (const sampling of [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2],
    ] as const) {
      const bytes = await make(drawings.photograph, { sampling });
      expect(howWritten(bytes)).toEqual({ sampling, steps: stepsOf(0.92) });
      expect(near(drawings.photograph, bytes)).toBeGreaterThan(33);
    }
  });

  test('coloured letters lose their colour only where the sampling takes it', async () => {
    const [full, less] = await Promise.all([
      make(drawings.screenshot),
      make(drawings.screenshot, { sampling: [2, 2] }),
    ]);
    expect(near(drawings.screenshot, full)).toBeGreaterThan(36);
    expect(near(drawings.screenshot, less)).toBeLessThan(28);
  });

  test('any size works, also one pixel, and rows that come in strips', async () => {
    for (const [width, height] of [
      [1, 1],
      [7, 200],
      [16, 16],
      [17, 129],
      [130, 1],
    ] as const) {
      const drawing = photograph(width, height);
      for (const sampling of [
        [1, 1],
        [2, 2],
      ] as const) {
        const bytes = await make(drawing, { sampling });
        expect(decoded(bytes)).toMatchObject({ width, height });
        if (sampling[0] === 1) expect(near(drawing, bytes)).toBeGreaterThan(32);
      }
    }
  });

  test('the finest and the coarsest steps stay a picture', async () => {
    expect(
      near(drawings.photograph, await make(drawings.photograph, { steps: stepsOf(1) })),
    ).toBeGreaterThan(48);
    const coarse = await make(drawings.photograph, { steps: stepsOf(0.05) });
    expect(near(drawings.photograph, coarse)).toBeGreaterThan(15);
    const noise = photograph(256, 256);
    let state = 7;
    for (let at = 0; at < noise.pixels.length; at++)
      if (at % 4 !== 3) noise.pixels[at] = (state = (state * 48_271) % 2_147_483_647) & 1 ? 255 : 0;
    expect(near(noise, await make(noise, { steps: stepsOf(1) }))).toBeGreaterThan(45);
  });

  test('the shipped file is made of the source beside it ("pnpm jpeg:build")', () => {
    const source = readFileSync(new URL('encoder.c', folder), 'utf8').replaceAll('\r\n', '\n');
    const digest = createHash('sha256').update(source).digest('hex');
    expect(readFileSync(new URL('encoder.wasm.sha256', folder), 'utf8').trim()).toBe(digest);
  });
});

describe('how a picture is written anew', () => {
  test('never coarser than its source, never coarser than 92, never finer than 98', () => {
    const steps = (quality: number) => stepsOf(quality);
    expect(stepsFor(steps(0.97))).toEqual(steps(0.97));
    expect(stepsFor(steps(0.5))).toEqual(steps(0.92));
    expect(stepsFor(steps(1))).toEqual(steps(0.98));
    expect(stepsFor(undefined)).toEqual(steps(0.92));
  });

  test('steps that no quality has, as of a camera, are kept where they are finer', () => {
    const own = stepsOf(0.92).map((table) => table.map((step, at) => (at === 5 ? 3 : 90)));
    const found = stepsFor(own as never);
    expect(found[0][5]).toBe(3);
    expect(found[0][6]).toBe(stepsOf(0.92)[0][6]);
  });

  test('what no JPG is says its sampling as far as it can', () => {
    // The fixture was made by a video encoder: 4:2:0.
    expect(howWritten(fieldsAvif())?.sampling).toEqual([2, 2]);
    expect(howWritten(new Uint8Array([1, 2, 3]))).toBeUndefined();
    expect(howWritten(new Uint8Array([0xff, 0xd8, 0xff]))).toBeUndefined();
  });

  test('for a program that takes only a quality', () => {
    expect(qualityFor(undefined)).toBe(92);
    expect(qualityFor(stepsOf(0.95))).toBe(95);
    expect(qualityFor(stepsOf(1))).toBe(98);
  });

  test('a limit for the size may ask for less, and for more than usual', () => {
    const source = { sampling: [1, 1], steps: stepsOf(0.97) } as const;
    expect(settingsFor(source)).toEqual(source);
    expect(settingsFor(source, 0.6)).toEqual({ sampling: [2, 2], steps: stepsOf(0.6) });
    expect(settingsFor(source, 1).steps).toEqual(stepsOf(1));
    expect(settingsFor(undefined)).toEqual({ sampling: [1, 1], steps: stepsOf(0.92) });
  });
});
