import { pngChunk } from './palette-png.ts';

const INCHES_PER_METRE = 39.3701;
const APP0 = 0xffe0;

/** Writes into a JPG or PNG how many dots go on an inch, so that programs print it in its size. */
export function withDensity(file: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  return file[0] === 0xff ? jpegWithDensity(file, dpi) : pngWithDensity(file, dpi);
}

function jpegWithDensity(file: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const view = new DataView(file.buffer, file.byteOffset, file.length);
  const hasOne = view.getUint16(2) === APP0;
  const rest = file.subarray(hasOne ? 4 + view.getUint16(4) : 2);
  const head = Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1);
  const density = new DataView(new ArrayBuffer(6));
  density.setUint16(0, dpi);
  density.setUint16(2, dpi);
  return joined([head, new Uint8Array(density.buffer), rest]);
}

/** The first chunk of a PNG, which says how large it is, always ends here. */
const PNG_HEAD = 33;

function pngWithDensity(file: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  const density = new DataView(new ArrayBuffer(9));
  const perMetre = Math.round(dpi * INCHES_PER_METRE);
  density.setUint32(0, perMetre);
  density.setUint32(4, perMetre);
  density.setUint8(8, 1);
  const chunk = pngChunk('pHYs', new Uint8Array(density.buffer));
  return joined([file.subarray(0, PNG_HEAD), chunk, file.subarray(PNG_HEAD)]);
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
