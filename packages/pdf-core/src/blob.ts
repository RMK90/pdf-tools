/** 4 MB. Larger pieces hold the page for longer, smaller ones gain nothing more. */
export const PIECE_BYTES = 4_000_000;

/**
 * A file of the bytes, which it copies. Made of pieces, because WebKit takes each new blob of a
 * worker over on the thread of the page: 200 MB at once held the page for about 135 ms.
 */
export function blobOf(bytes: Uint8Array, type: string): Blob {
  const pieces: Blob[] = [];
  for (let start = 0; start < bytes.length; start += PIECE_BYTES) {
    const piece = bytes.subarray(start, start + PIECE_BYTES) as Uint8Array<ArrayBuffer>;
    pieces.push(new Blob([piece]));
  }
  return new Blob(pieces, { type });
}
