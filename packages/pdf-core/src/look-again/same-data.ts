import type * as mupdf from 'mupdf';

type PDFObject = mupdf.PDFObject;

/**
 * Whether two streams hold the same, for a check that a saved file is the old one. The engine packs what
 * was not packed; the entries that say so are then taken out of the other one, or out of neither.
 */
export function hasSameData(one: PDFObject, other: PDFObject): boolean {
  if (one.isStream() !== other.isStream()) return false;
  if (!one.isStream() || isEqual(rawOf(one), rawOf(other))) return true;
  // Saving packs what was not packed. Then it is the same once unpacked, and only then.
  if (!one.get('Filter').isNull()) return false;
  const [data, packed] = [bytesIn(one), bytesIn(other)];
  // A picture in black and white is packed as a fax, which has no bits beyond the end of a row.
  if (other.get('Filter').toString() === '/CCITTFaxDecode')
    for (const rows of [data, packed]) clearRowEnds(rows, one.get('Width').asNumber());
  if (!isEqual(data, packed)) return false;
  for (const key of ['Filter', 'DecodeParms']) other.delete(key);
  return true;
}

/** A list of one way of packing is the same as that one alone, and the engine writes it so. */
export function unlistPacking(stream: PDFObject): void {
  for (const key of ['Filter', 'DecodeParms']) {
    const list = stream.get(key);
    if (list.isArray() && list.length === 1) stream.put(key, list.get(0));
  }
}

/** One bit is one pixel here, and every row begins with a byte of its own. */
function clearRowEnds(data: Uint8Array, width: number): void {
  const row = Math.ceil(width / 8);
  if (!(row > 0)) return;
  const pixels = 0xff & (0xff << (row * 8 - width));
  for (let at = row - 1; at < data.length; at += row) data[at] = (data[at] ?? 0) & pixels;
}

const isEqual = (one: Uint8Array, other: Uint8Array) =>
  one.length === other.length && one.every((byte, at) => byte === other[at]);

export const bytesIn = (stream: PDFObject): Uint8Array => copied(stream.readStream());
const rawOf = (stream: PDFObject): Uint8Array => copied(stream.readRawStream());

function copied(buffer: mupdf.Buffer): Uint8Array {
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}
