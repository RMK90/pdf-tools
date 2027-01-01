import type { ByteSource } from './engine.ts';

/**
 * Reads a file piece by piece from disk, so that it is never in memory as a whole.
 *
 * Each piece is cut from it once. For a file that is in memory, such as the result of another tool, Chromium counts
 * every piece that was ever cut against its room for such files until it tidies up, which it does not do during
 * work. So cutting anew for each reading ended the work after 2 GB, which 100 MB reach when they are read over and
 * over (S46). Files on disk, Firefox and WebKit have no such limit.
 */
export function blobSource(
  blob: Blob,
  reader: Pick<FileReaderSync, 'readAsArrayBuffer'>,
): ByteSource {
  const pieces = new Map<string, Blob>();
  return {
    size: blob.size,
    read(position, length) {
      const place = `${String(position)}:${String(length)}`;
      const piece = pieces.get(place) ?? blob.slice(position, position + length);
      pieces.set(place, piece);
      return new Uint8Array(reader.readAsArrayBuffer(piece));
    },
  };
}
