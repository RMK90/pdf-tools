import type { Letter } from '@pdf-tools/reading';
import * as mupdf from 'mupdf';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { blocksPdf } from '../../../../fixtures/blocks.ts';
import { brokenArabicPdf, brokenKind, opened } from '../../../../fixtures/broken-arabic.ts';
import { PdfBuilder } from '../../../../fixtures/builder.ts';
import { imagesPdf, scannedPdf } from '../../../../fixtures/images.ts';
import { wordPages, wordPdf } from '../../../../fixtures/word.ts';
import { drawnOnce, toWord } from './from-pdf.ts';
import { lookForWord, stillUnreadable } from './look.ts';

const made = (file: Uint8Array, onProgress?: (share: number) => void) =>
  toWord(mupdf, () => opened(file), onProgress);
async function partsOf(file: Uint8Array) {
  const result = await made(file);
  if (result.outcome !== 'done') throw new Error('No file');
  const parts = unzipSync(new Uint8Array(await result.file.arrayBuffer()));
  return { result, parts, body: strFromU8(parts['word/document.xml'] ?? new Uint8Array()) };
}
const look = (file: Uint8Array) => lookForWord(opened(file), 0, 60_000);

describe.each([false, true])('a report, Arabic: %s', (isArabic) => {
  test('becomes a Word file in which no page differs', async () => {
    const { result, body, parts } = await partsOf(blocksPdf({ isArabic, isTagged: true }));
    expect(result).toMatchObject({ differs: [], tables: [], scans: [], forms: [], unreadable: [] });
    expect(body).toContain(isArabic ? 'أعمال المكتبة' : 'What the library did');
    expect(body.includes('<w:bidi/>')).toBe(isArabic);
    expect(Object.keys(parts)).toContain('word/media/image1.png');
  });
});

test('its pictures are those that the reader drew', async () => {
  const { parts } = await partsOf(wordPdf());
  const images = Object.entries(parts).filter(([name]) => name.startsWith('word/media/'));
  expect(images.length).toBeGreaterThan(1);
  for (const [, bytes] of images) expect(new mupdf.Image(bytes).getWidth()).toBeGreaterThan(0);
});

test('names what the file does not have, before the work and after it alike', async () => {
  const { table, form, scan, unreadable } = wordPages;
  const pages = { scans: [scan], forms: [form], unreadable: [unreadable] };
  expect(look(wordPdf())).toEqual({ ...pages, readable: 5, next: 6 });
  const { result } = await partsOf(wordPdf());
  expect(result).toMatchObject({ ...pages, tables: [table], differs: [] });
});

test('looks at a few pages at a time, and at one at least', () => {
  const document = opened(wordPdf());
  expect(lookForWord(document, 0, 0)).toMatchObject({ next: 1, readable: 1 });
  expect(lookForWord(document, 4, 0)).toMatchObject({ next: 5, scans: [4], readable: 0 });
});

test('Arabic that can be repaired is not called unreadable in the end', () => {
  const [file, lost] = ['no-table', 'no-table-nothing'].map((name) =>
    brokenArabicPdf(brokenKind(name), 2),
  ) as [Uint8Array, Uint8Array];
  expect(look(file).unreadable).toEqual([0, 1]);
  expect(stillUnreadable(mupdf, () => opened(file), [0, 1])).toEqual([]);
  expect(stillUnreadable(mupdf, () => opened(lost), [0, 1])).toEqual([0, 1]);
});

describe('no Word file', () => {
  test('of scans, also with a number on each', async () => {
    expect(look(scannedPdf(2)).readable).toBe(0);
    expect(await made(scannedPdf(2))).toEqual({ outcome: 'nothing', why: 'pictures' });
    const numbered = opened(scannedPdf(1));
    const page = numbered.findPage(0);
    const font = numbered.addSimpleFont(new mupdf.Font('Helvetica'));
    page.get('Resources').put('Font', { F: font });
    const own = page.get('Contents').readStream().asString();
    page.get('Contents').writeStream(`${own} BT /F 9 Tf 300 20 Td (ABC-000123) Tj ET`);
    const bytes = numbered.saveToBuffer('').asUint8Array().slice();
    expect(await made(bytes)).toEqual({ outcome: 'nothing', why: 'pictures' });
  });

  test('of small pictures alone, or of empty pages', async () => {
    expect(await made(imagesPdf())).toEqual({ outcome: 'nothing', why: 'pictures' });
    const empty = new PdfBuilder();
    empty.addPage();
    expect(await made(empty.build())).toEqual({ outcome: 'nothing', why: 'empty' });
  });
});

test('says how far it is, in steps of a percent, up to the end', async () => {
  const shares: number[] = [];
  await made(wordPdf(), (share) => shares.push(share));
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  expect(new Set(shares).size).toBe(shares.length);
  expect(shares.at(-1)).toBe(1);
});

test('a letter that is drawn twice counts once, and so does what shares its shape', () => {
  const letter = (text: string, left: number, width: number, baseline = 0) =>
    ({ text, left, right: left + width, size: 10, turn: 0, baseline }) as Letter;
  // Lam and alef as one sign: the alef has no width of its own.
  const pair = (shift: number) => [letter('ل', 5 + shift, 4), letter('ا', 9 + shift, 0)];
  const textOf = (letters: readonly Letter[]) =>
    drawnOnce(letters)
      .map(({ text }) => text)
      .join('');
  expect(textOf([...pair(0), ...pair(0.5)])).toBe('لا');
  expect(textOf([...pair(0), ...pair(12)])).toBe('لالا');
  // Three letters in one sign, two of them the same.
  expect(textOf([letter('ا', 0, 3), letter('ل', 3, 0), letter('ل', 3, 0)])).toBe('الل');
  // After a space that is there twice comes a letter that is not.
  expect(textOf([letter(' ', 0, 3), letter(' ', 0, 3), letter('ا', 3, 0)]).trim()).toBe('ا');
  expect(textOf([letter('a', 0, 5), letter('a', 0, 5, 12)])).toBe('aa');
});
