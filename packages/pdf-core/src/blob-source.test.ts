import { expect, test } from 'vitest';
import { blobSource } from './blob-source.ts';
import { cachedSource } from './engine.ts';

const MB = 1024 * 1024;

/** A blob that counts the bytes of the pieces cut from it, as the browser does. */
function counted(size: number) {
  const blob = new Blob([new Uint8Array(size).map((_, at) => at % 251)]);
  let cut = 0;
  const slice = blob.slice.bind(blob);
  blob.slice = (start = 0, end = size) => {
    cut += Math.min(end, size) - start;
    return slice(start, end);
  };
  return { blob, cut: () => cut };
}

/** Answers with the place and the length of a piece. What a browser reads, the browser tests prove. */
const reader = { readAsArrayBuffer: ({ size }: Blob) => new ArrayBuffer(size) };

test('a file in memory that is read over and over is cut once', () => {
  const size = 20 * MB;
  const { blob, cut } = counted(size);
  const source = cachedSource(blobSource(blob, reader));
  // More blocks than the cache keeps, so that each round reads them all again.
  for (let round = 0; round < 50; round++) {
    for (let at = 0; at < size; at += MB) expect(source.read(at, 10)).toHaveLength(10);
  }
  expect(cut()).toBe(size);
});

test('each piece is the one that was asked for', () => {
  const asked: Blob[] = [];
  const source = blobSource(new Blob([new Uint8Array(100)]), {
    readAsArrayBuffer: (piece) => {
      asked.push(piece);
      return new ArrayBuffer(piece.size);
    },
  });
  expect(
    [source.read(0, 10), source.read(0, 20), source.read(95, 10)].map((one) => one.length),
  ).toEqual([10, 20, 5]);
  source.read(0, 20);
  expect(new Set(asked).size).toBe(3);
});
