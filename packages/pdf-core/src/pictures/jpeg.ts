/** How a camera held: 1 is upright, 2 to 8 are turned or mirrored, as EXIF numbers them. */
export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const [SOI, EOI, SOS] = [0xd8, 0xd9, 0xda];
const isRestart = (marker: number) => marker >= 0xd0 && marker <= 0xd7;
const [APP0, APP1, APP2, APP14, APP15, COMMENT] = [0xe0, 0xe1, 0xe2, 0xee, 0xef, 0xfe];

/**
 * The JPEG without what surrounds the picture: place, camera, comments, small previews and
 * anything after its end, such as the film of a "live" photograph. The picture itself is not
 * touched. What says how to read its colours stays. Undefined if it is not a complete JPEG.
 */
export function cleanJpeg(
  jpeg: Uint8Array,
): { readonly bytes: Uint8Array<ArrayBuffer>; readonly orientation: Orientation } | undefined {
  if (jpeg[0] !== 0xff || jpeg[1] !== SOI) return undefined;
  const kept: Uint8Array[] = [jpeg.subarray(0, 2)];
  let orientation: Orientation = 1;
  let at = 2;
  while (at + 1 < jpeg.length) {
    if (jpeg[at] !== 0xff) return undefined;
    const marker = jpeg[at + 1] ?? 0;
    // Any number of fill bytes may stand before a marker.
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker === EOI) {
      kept.push(jpeg.subarray(at, at + 2));
      return { bytes: joined(kept), orientation };
    }
    const end = at + 2 + (((jpeg[at + 2] ?? 0) << 8) | (jpeg[at + 3] ?? 0));
    if (end > jpeg.length || end < at + 4) return undefined;
    const body = jpeg.subarray(at + 4, end);
    if (marker === APP1) orientation = orientationIn(body) ?? orientation;
    // The data of a scan has no length. It goes on until the next marker that is not part of it.
    const next = marker === SOS ? endOfScan(jpeg, end) : end;
    if (isKept(marker, body)) kept.push(jpeg.subarray(at, next));
    at = next;
  }
  return undefined;
}

function isKept(marker: number, body: Uint8Array): boolean {
  // The plain JFIF header has 14 bytes. A longer one carries a small preview.
  if (marker === APP0) return startsWith(body, 'JFIF\0') && body.length === 14;
  if (marker === APP2) return startsWith(body, 'ICC_PROFILE\0');
  if (marker === APP14) return startsWith(body, 'Adobe');
  return marker !== COMMENT && !(marker >= APP0 && marker <= APP15);
}

function endOfScan(jpeg: Uint8Array, start: number): number {
  for (let at = start; at + 1 < jpeg.length; at++) {
    if (jpeg[at] !== 0xff) continue;
    const next = jpeg[at + 1] ?? 0;
    if (next !== 0 && next !== 0xff && !isRestart(next)) return at;
  }
  return jpeg.length;
}

const startsWith = (bytes: Uint8Array, text: string) =>
  Array.from(text).every((letter, index) => bytes[index] === letter.charCodeAt(0));

const ORIENTATION_TAG = 0x0112;

function orientationIn(body: Uint8Array): Orientation | undefined {
  if (!startsWith(body, 'Exif\0\0') || body.length < 14) return undefined;
  const tiff = new DataView(body.buffer, body.byteOffset + 6, body.length - 6);
  const little = tiff.getUint16(0) === 0x4949;
  try {
    const directory = tiff.getUint32(4, little);
    const count = tiff.getUint16(directory, little);
    for (let index = 0; index < count; index++) {
      const entry = directory + 2 + index * 12;
      if (tiff.getUint16(entry, little) !== ORIENTATION_TAG) continue;
      const value = tiff.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? (value as Orientation) : undefined;
    }
  } catch {
    // An entry points outside the block. The picture is shown as it is stored.
  }
  return undefined;
}

function joined(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}
