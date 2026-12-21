import { expect, test } from 'vitest';
import { cachedSource, type ByteSource } from './engine.ts';

function setUp(size: number, blockSize: number) {
  const reads: [number, number][] = [];
  const inner: ByteSource = {
    size,
    read(position, length) {
      reads.push([position, length]);
      return Uint8Array.from({ length }, (_, index) => position + index);
    },
  };
  return { source: cachedSource(inner, blockSize), reads };
}

test('reads whole blocks and serves nearby reads from them', () => {
  const { source, reads } = setUp(100, 10);
  expect([...source.read(12, 3)]).toEqual([12, 13, 14]);
  expect([...source.read(15, 3)]).toEqual([15, 16, 17]);
  expect(reads).toEqual([[10, 10]]);
});

test('stops at the end of a block and at the end of the file', () => {
  const { source, reads } = setUp(25, 10);
  expect([...source.read(18, 9)]).toEqual([18, 19]);
  expect([...source.read(23, 9)]).toEqual([23, 24]);
  expect([...source.read(25, 9)]).toEqual([]);
  expect(reads).toEqual([
    [10, 10],
    [20, 5],
  ]);
});

test('keeps recent blocks, because readers jump between the index and the content', () => {
  const { source, reads } = setUp(1000, 10);
  source.read(0, 1);
  source.read(990, 1);
  source.read(0, 1);
  source.read(990, 1);
  expect(reads).toHaveLength(2);
});
