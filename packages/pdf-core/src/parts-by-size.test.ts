import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { collect, generatePdf } from '../../../fixtures/pdf.ts';
import { bytesSource } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';
import { partsBySize } from './parts-by-size.ts';

/** Splits made-up pages of these sizes, where a file weighs its pages and some more. */
function split(pages: readonly number[], limit: number, own = 0) {
  let calls = 0;
  const sizeOf = (first: number, count: number) => {
    calls++;
    return pages.slice(first, first + count).reduce((sum, size) => sum + size, own);
  };
  const { parts, tooLarge } = partsBySize(pages.length, limit, sizeOf);
  return { parts, tooLarge, calls: () => calls };
}

test('each part takes as many pages as fit, in order', () => {
  expect(split([4, 4, 4, 1, 1, 9], 10).parts).toEqual([[0, 1], [2, 3, 4], [5]]);
});

test('a part may be exactly as large as the limit, and counts what every file weighs', () => {
  expect(split([5, 5, 5], 10).parts).toEqual([[0, 1], [2]]);
  expect(split([5, 5, 5], 10, 1).parts).toEqual([[0], [1], [2]]);
});

test('a page over the limit is a part of its own, and is named', () => {
  const { parts, tooLarge } = split([2, 30, 2, 2], 10);
  expect(parts).toEqual([[0], [1], [2, 3]]);
  expect(tooLarge).toEqual([1]);
});

test('a file below the limit stays one part', () => {
  expect(split([1, 1, 1], 100).parts).toEqual([[0, 1, 2]]);
});

test('finds the same parts as trying every length, with far fewer files made', () => {
  const pages = Array.from({ length: 2000 }, (_, index) => 1 + ((index * 7919) % 97));
  const { parts, calls } = split(pages, 3000);
  const expected: number[][] = [[]];
  let size = 0;
  for (const [page, weight] of pages.entries()) {
    if (size + weight > 3000) {
      expected.push([]);
      size = 0;
    }
    expected.at(-1)?.push(page);
    size += weight;
  }
  expect(parts).toEqual(expected);
  expect(calls() / parts.length).toBeLessThan(8);
});

test('tells how far it is, up to all of it', () => {
  const shares: number[] = [];
  partsBySize(
    4,
    1,
    (_, count) => count,
    (share) => shares.push(share),
  );
  expect(shares).toEqual([0.25, 0.5, 0.75, 1]);
});

test('no file of a real split is over the limit, and none could take the next page', async () => {
  const engine = createMupdfEngine();
  const file = collect(generatePdf({ kind: 'mixed', pages: 24, bytes: 3_000_000 }));
  const id = engine.open(bytesSource(file));
  const limit = 700_000;
  const { parts, tooLarge } = engine.partsBySize(id, limit);
  expect(tooLarge).toEqual([]);
  expect(parts.flat()).toEqual(Array.from({ length: 24 }, (_, page) => page));
  expect(parts.length).toBeGreaterThan(3);
  const sizes = engine.assembleEach(id, parts).map((part) => part.size);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(limit);
  const longer = parts.slice(0, -1).map((part) => [...part, (part.at(-1) ?? 0) + 1]);
  // Within the spare room that is kept below the limit.
  for (const part of engine.assembleEach(id, longer))
    expect(part.size).toBeGreaterThan(limit - 2000);
  const [first] = engine.assembleEach(id, parts);
  const opened = mupdf.Document.openDocument(await (first ?? new Blob()).arrayBuffer(), 'x.pdf');
  expect(opened.countPages()).toBe(parts[0]?.length);
});

test('the parts of a file with a password are measured as they will be saved, encrypted', () => {
  const engine = createMupdfEngine();
  const { make, password } = fixture('encrypted-aes-128');
  const id = engine.open(bytesSource(make()), password);
  const [whole] = engine.assembleEach(id, [[0]]);
  const { tooLarge } = engine.partsBySize(id, (whole?.size ?? 0) - 1);
  expect(tooLarge).toContain(0);
});
