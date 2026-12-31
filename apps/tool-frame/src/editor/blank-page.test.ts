import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { blankPage } from './blank-page.ts';

const opened = async (width: number, height: number) => {
  const bytes = await blankPage({ width, height }).arrayBuffer();
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};

test('one page of the size asked for, in a sound file', async () => {
  const pdf = await opened(595.276, 841.89);
  expect([pdf.countPages(), pdf.wasRepaired()]).toEqual([1, false]);
  const page = pdf.loadPage(0);
  expect(page.getBounds().map((value) => Math.round(value * 100) / 100)).toEqual([
    0, 0, 595.28, 841.89,
  ]);
  expect(page.toStructuredText('').asText().trim()).toBe('');
  const pixels = page
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false)
    .getPixels();
  expect(pixels.every((value) => value === 255)).toBe(true);
});

test('no page is larger or smaller than programs show', async () => {
  const pdf = await opened(20_000, 0);
  expect(pdf.loadPage(0).getBounds()).toEqual([0, 0, 14_400, 3]);
});
