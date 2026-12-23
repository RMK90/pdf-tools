import { afterEach, expect, test, vi } from 'vitest';
import { blobOf, PIECE_BYTES } from './blob.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('keeps the bytes, in order, and the type', async () => {
  const bytes = new Uint8Array(PIECE_BYTES * 2 + 5).map((_, index) => index % 251);
  const blob = blobOf(bytes, 'application/pdf');
  expect(blob.type).toBe('application/pdf');
  expect(blob.size).toBe(bytes.length);
  expect(Buffer.compare(Buffer.from(await blob.arrayBuffer()), bytes)).toBe(0);
});

test('makes an empty file from nothing', () => {
  expect(blobOf(new Uint8Array(), 'application/pdf').size).toBe(0);
});

test('never hands the browser more than one piece at a time', () => {
  const sizes: number[] = [];
  const RealBlob = Blob;
  vi.stubGlobal(
    'Blob',
    class extends RealBlob {
      constructor(parts: BlobPart[], options?: BlobPropertyBag) {
        super(parts, options);
        for (const part of parts) if (part instanceof Uint8Array) sizes.push(part.byteLength);
      }
    },
  );
  blobOf(new Uint8Array(PIECE_BYTES * 2 + 5), 'application/pdf');
  expect(sizes).toEqual([PIECE_BYTES, PIECE_BYTES, 5]);
});
