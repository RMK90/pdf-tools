import { cleanJpeg, type Orientation } from '@pdf-tools/pdf-core/clean-jpeg';
import { pictureKind } from '../pictures/kind.ts';
import { saysNothing } from '../pictures/notes.ts';

type Bytes = Uint8Array<ArrayBuffer>;

/**
 * The same picture without what a camera or an editor wrote beside it. Its pixels are not touched, so it
 * gets no worse. Undefined for a kind that this cannot do, or when something is still there: the result is
 * read again by code that made none of it (D-181).
 */
export async function withoutNotes(file: Blob): Promise<Blob | undefined> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const made = cleaned(bytes);
  if (made === undefined) return undefined;
  const blob = new Blob([made], { type: file.type });
  return (await saysNothing(blob)) ? blob : undefined;
}

function cleaned(bytes: Bytes): Bytes | undefined {
  switch (pictureKind(bytes)) {
    case 'jpeg': {
      const clean = cleanJpeg(bytes);
      if (clean === undefined) return undefined;
      const { orientation, bytes: rest } = clean;
      if (orientation === 1) return rest;
      const note = joined([letters('Exif\0\0'), turnedBy(orientation)]);
      const head = Uint8Array.of(0xff, 0xe1, 0, note.length + 2);
      return joined([rest.subarray(0, 2), head, note, rest.subarray(2)]);
    }
    case 'png':
      return png(bytes);
    case 'webp-photo':
    case 'webp-exact':
      return webp(bytes);
    case 'bmp':
      // Has no place for such notes.
      return bytes;
    case 'gif':
    case 'heic':
    case 'avif':
    case undefined:
      return undefined;
  }
}

/** What a picture holds that its pixels do not need. */
const PNG_NOTES = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

function png(bytes: Bytes): Bytes | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const kept = [bytes.subarray(0, 8)];
  for (let at = 8; at + 12 <= bytes.length;) {
    const end = at + 12 + view.getUint32(at);
    if (end > bytes.length) return undefined;
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    // It would lie on its side without its note, which hardly any PNG has.
    if (name === 'eXIf' && isTurned(bytes.subarray(at + 8, end - 4))) return undefined;
    if (!PNG_NOTES.has(name)) kept.push(bytes.subarray(at, end));
    // Whatever stands behind the end is no part of the picture.
    if (name === 'IEND') return joined(kept);
    at = end;
  }
  return undefined;
}

const [HAS_XMP, HAS_EXIF] = [4, 8];

function webp(bytes: Bytes): Bytes | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const kept = [bytes.slice(0, 12)];
  const whole = Math.min(bytes.length, 8 + view.getUint32(4, true));
  for (let at = 12; at + 8 <= whole;) {
    const length = view.getUint32(at + 4, true);
    const end = at + 8 + length + (length % 2);
    if (at + 8 + length > whole) return undefined;
    const name = String.fromCharCode(...bytes.subarray(at, at + 4));
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (name === 'EXIF' && isTurned(body)) return undefined;
    if (name === 'VP8X') {
      const head = bytes.slice(at, end);
      head[8] = (head[8] ?? 0) & ~(HAS_XMP | HAS_EXIF);
      kept.push(head);
    } else if (name !== 'EXIF' && name !== 'XMP ') kept.push(bytes.slice(at, end));
    at = end;
  }
  const made = joined(kept);
  new DataView(made.buffer).setUint32(4, made.length - 8, true);
  return made;
}

/** An EXIF block that says how the picture is held, and nothing else. */
function turnedBy(orientation: Orientation): Bytes {
  const tiff = new DataView(new ArrayBuffer(26));
  tiff.setUint32(0, 0x4d4d002a);
  tiff.setUint32(4, 8);
  tiff.setUint16(8, 1);
  tiff.setUint16(10, ORIENTATION);
  tiff.setUint16(12, 3);
  tiff.setUint32(14, 1);
  tiff.setUint16(18, orientation);
  return new Uint8Array(tiff.buffer);
}

const ORIENTATION = 0x0112;

/** Whether a block of EXIF says that the picture is to be turned. */
function isTurned(block: Uint8Array): boolean {
  const tiff = block[0] === 0x45 ? block.subarray(6) : block;
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.length);
  try {
    const little = view.getUint16(0) === 0x4949;
    const at = view.getUint32(4, little);
    for (let index = 0; index < view.getUint16(at, little); index++) {
      const entry = at + 2 + index * 12;
      if (view.getUint16(entry, little) === ORIENTATION)
        return view.getUint16(entry + 8, little) > 1;
    }
  } catch {
    // It points outside of itself, so no program turns the picture by it.
  }
  return false;
}

/** Kinds that can move, which a smaller copy would not do. */
export function moves(bytes: Uint8Array): boolean {
  const text = new TextDecoder('latin1').decode(bytes.subarray(0, 4096));
  return text.includes('acTL') || text.includes('ANIM');
}

const letters = (text: string) => new TextEncoder().encode(text);

function joined(parts: readonly Uint8Array[]): Bytes {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}
