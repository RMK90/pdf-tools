import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { jpegQuality } from './jpeg-quality.ts';

test.each([30, 45, 50, 75, 92, 100])('reads quality %i back from a JPEG', (quality) => {
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, 16, 16], false);
  pixmap.clear(120);
  expect(jpegQuality(pixmap.asJPEG(quality).slice())).toBe(quality);
});

test('refuses what is not a JPEG', () => {
  expect(() => jpegQuality(new Uint8Array(20))).toThrow('no table');
});
