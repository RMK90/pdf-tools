export type PictureKind =
  'jpeg' | 'png' | 'gif' | 'bmp' | 'webp-photo' | 'webp-exact' | 'heic' | 'avif';

/** Brands of the container that phones store photographs in. */
const AVIF = ['avif', 'avis'];
const HEIC = ['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1'];

/**
 * What a picture is, from its content. Names and types can be wrong, and a browser would also draw
 * things that are no pictures of these kinds, such as SVG.
 */
export function pictureKind(bytes: Uint8Array): PictureKind | undefined {
  const text = (from: number, to: number) =>
    String.fromCharCode(...bytes.subarray(from, Math.min(to, bytes.length)));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (text(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (/^GIF8[79]a$/.test(text(0, 6))) return 'gif';
  if (text(0, 2) === 'BM' && bytes.length > 26) return 'bmp';
  if (text(4, 8) === 'ftyp' && AVIF.includes(text(8, 12))) return 'avif';
  if (text(4, 8) === 'ftyp' && HEIC.includes(text(8, 12))) return 'heic';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') {
    // The extended format says so first, and has the picture itself in a later part.
    return text(12, 16) === 'VP8L' || hasPart(bytes, 'VP8L') ? 'webp-exact' : 'webp-photo';
  }
  return undefined;
}

/** Walks the parts of a RIFF file: a name of four letters, a length, and as many bytes. */
function hasPart(bytes: Uint8Array, name: string): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let at = 12;
  while (at + 8 <= bytes.length) {
    if (String.fromCharCode(...bytes.subarray(at, at + 4)) === name) return true;
    const length = view.getUint32(at + 4, true);
    at += 8 + length + (length % 2);
  }
  return false;
}
