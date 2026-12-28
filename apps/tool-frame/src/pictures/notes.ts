/**
 * Whether a finished picture says nothing about its place, its camera, its day or its author. Pictures
 * are drawn anew, and this reads what the browser then wrote, block by block, without any code that
 * made it. Browsers write a few harmless notes of their own, such as the size, so it looks for these.
 */
export async function saysNothing(picture: Blob): Promise<boolean> {
  return !notesOf(new Uint8Array(await picture.arrayBuffer())).some(tells);
}

type Note = { readonly kind: 'exif' | 'text'; readonly bytes: Uint8Array };

function notesOf(bytes: Uint8Array): Note[] {
  const text = (from: number, count: number) => latin(bytes.subarray(from, from + count));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const notes: Note[] = [];
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let at = 2; at + 4 <= bytes.length && bytes[at] === 0xff;) {
      const block = bytes[at + 1] ?? 0;
      if (block === 0xda) break;
      const length = view.getUint16(at + 2);
      const body = bytes.subarray(at + 4, at + 2 + length);
      if (block === 0xe1 && latin(body.subarray(0, 4)) === 'Exif')
        notes.push({ kind: 'exif', bytes: body.subarray(6) });
      else if (block === 0xe1 || block === 0xed || block === 0xfe)
        notes.push({ kind: 'text', bytes: body });
      at += 2 + length;
    }
  } else if (text(1, 3) === 'PNG') {
    for (let at = 8; at + 8 <= bytes.length;) {
      const [length, name] = [view.getUint32(at), text(at + 4, 4)];
      const body = bytes.subarray(at + 8, at + 8 + length);
      if (name === 'eXIf') notes.push({ kind: 'exif', bytes: body });
      if (/^(?:[tiz]TXt|tEXt|tIME)$/.test(name)) notes.push({ kind: 'text', bytes: body });
      at += 12 + length;
    }
  } else if (text(8, 4) === 'WEBP') {
    for (let at = 12; at + 8 <= bytes.length;) {
      const [length, name] = [view.getUint32(at + 4, true), text(at, 4)];
      const body = bytes.subarray(at + 8, at + 8 + length);
      const start = latin(body.subarray(0, 4)) === 'Exif' ? 6 : 0;
      if (name === 'EXIF') notes.push({ kind: 'exif', bytes: body.subarray(start) });
      if (name === 'XMP ') notes.push({ kind: 'text', bytes: body });
      at += 8 + length + (length % 2);
    }
  }
  return notes;
}

/** Description, make, model, date, artist, copyright, the dates of the photo, its place, serials. */
const TELLING = new Set([
  0x010e, 0x010f, 0x0110, 0x0132, 0x013b, 0x8298, 0x9003, 0x9004, 0x8825, 0x927c, 0x9286, 0xa430,
  0xa431, 0xa434, 0xa435,
]);
const WORDS =
  /GPS|tiff:(?:Make|Model|Artist)|CreateDate|DateCreated|DateTimeOriginal|dc:creator|Author|Comment|Copyright/i;

/** Begins each entry that the programs of newspapers write. */
const PRESS = 0x1c;

function tells({ kind, bytes }: Note): boolean {
  if (kind === 'text') return WORDS.test(latin(bytes)) || bytes.includes(PRESS);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const little = latin(bytes.subarray(0, 2)) === 'II';
  const seen = new Set<number>();
  const visit = (at: number): boolean => {
    if (at === 0 || seen.has(at)) return false;
    seen.add(at);
    const count = view.getUint16(at, little);
    for (let index = 0; index < count; index++) {
      const entry = at + 2 + index * 12;
      const tag = view.getUint16(entry, little);
      if (TELLING.has(tag)) return true;
      if (tag === 0x8769 && visit(view.getUint32(entry + 8, little))) return true;
    }
    return visit(view.getUint32(at + 2 + count * 12, little));
  };
  try {
    return visit(view.getUint32(4, little));
  } catch {
    // Not to be read, so nobody can say what is in it.
    return true;
  }
}

const latin = (bytes: Uint8Array) => {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return text;
};
