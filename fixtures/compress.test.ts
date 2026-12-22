import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { photoPagesPdf } from './compress.ts';

test('pages of photographs, each its own picture, for benchmarks of any size', () => {
  const bytes = photoPagesPdf(6);
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  expect(pdf?.countPages()).toBe(6);
  const streams = new Set<string>();
  for (let page = 0; page < 6; page++) {
    const image = pdf?.findPage(page).get('Resources').get('XObject').get('Im');
    streams.add(Buffer.from(image?.readRawStream().asUint8Array() ?? []).toString('base64'));
  }
  expect(streams.size).toBe(6);
  expect(bytes.length / 6).toBeGreaterThan(1_000_000);
}, 30_000);
