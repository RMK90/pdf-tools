import { deflateSync } from 'fflate';

/** Something to put into a ZIP: text, which is packed, or bytes that are packed already. */
export type Entry = { readonly name: string } & (
  { readonly text: Uint8Array } | { readonly packed: Uint8Array | ShelvedBytes }
);

/** Bytes that were put aside as soon as they were made, so that they are not in memory. */
export interface ShelvedBytes {
  readonly file: Blob;
  readonly sum: number;
}

/** The first day that a ZIP can name, 1 January 1980. It says nothing about the device. */
const DATE = 0x21;
const VERSION = 20;
/** Names are UTF-8. */
const FLAGS = 0x800;

/**
 * A ZIP in pieces, in their order. Nothing in it is copied: a blob made of the pieces holds pictures that
 * never were in memory together. Sizes stand before the bytes, which every program can read.
 */
export function zipPieces(entries: readonly Entry[]): (Uint8Array | Blob)[] {
  const pieces: (Uint8Array | Blob)[] = [];
  const list: Uint8Array[] = [];
  let at = 0;
  const add = (piece: Uint8Array | Blob) => {
    pieces.push(piece);
    at += piece instanceof Blob ? piece.size : piece.length;
  };
  for (const entry of entries) {
    const name = new TextEncoder().encode(entry.name);
    const { method, bytes, sum, size } = contentOf(entry);
    const packed = bytes instanceof Blob ? bytes.size : bytes.length;
    const facts = [VERSION, FLAGS, method, 0, DATE] as const;
    const sizes = [sum, packed, size] as const;
    list.push(
      record([0x02014b50], [VERSION, ...facts], sizes, [name.length, 0, 0, 0, 0], [0, at]),
      name,
    );
    add(record([0x04034b50], facts, sizes, [name.length, 0]));
    add(name);
    add(bytes);
  }
  const start = at;
  for (const piece of list) add(piece);
  const count = entries.length;
  add(record([0x06054b50], [0, 0, count, count], [at - start, start], [0]));
  return pieces;
}

function contentOf(entry: Entry) {
  if ('text' in entry) {
    const { text } = entry;
    return { method: 8, bytes: deflateSync(text), sum: sumOf(text), size: text.length };
  }
  const { packed } = entry;
  if (packed instanceof Uint8Array)
    return { method: 0, bytes: packed, sum: sumOf(packed), size: packed.length };
  return { method: 0, bytes: packed.file, sum: packed.sum, size: packed.file.size };
}

/** Numbers of four and of two bytes, by turns, as the records of a ZIP have them. */
function record(...parts: readonly (readonly number[])[]): Uint8Array {
  const bytes: number[] = [];
  for (const [at, part] of parts.entries())
    for (const value of part)
      for (let shift = 0; shift < (at % 2 === 0 ? 32 : 16); shift += 8)
        bytes.push((value >>> shift) & 0xff);
  return Uint8Array.from(bytes);
}

const TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});

/** The check sum that a ZIP has of each file in it (CRC-32). */
export function sumOf(bytes: Uint8Array): number {
  let sum = 0xffffffff;
  for (const byte of bytes) sum = (sum >>> 8) ^ (TABLE[(sum ^ byte) & 0xff] ?? 0);
  return (sum ^ 0xffffffff) >>> 0;
}
