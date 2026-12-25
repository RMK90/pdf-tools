import { deflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { pngChunk } from './images.ts';

/**
 * Pictures as people bring them. Each has four fields of colour, so that a picture that is turned,
 * mirrored or cut is noticed: red and green above, blue and yellow below, when shown upright.
 * Every channel has only two values, which keeps the WebP encoder below simple.
 */
export const FIELDS = {
  topLeft: [220, 40, 40],
  topRight: [40, 220, 40],
  bottomLeft: [40, 40, 220],
  bottomRight: [220, 220, 40],
} as const;

const WIDTH = 96;
const HEIGHT = 64;

/** The colour at a place of the upright picture, from 0 to 1. */
const colourAt = (x: number, y: number): readonly [number, number, number] => {
  if (y < 0.5) return x < 0.5 ? FIELDS.topLeft : FIELDS.topRight;
  return x < 0.5 ? FIELDS.bottomLeft : FIELDS.bottomRight;
};

/** Where a stored pixel is seen, for each EXIF orientation. */
const seenAt: Readonly<Record<number, (x: number, y: number) => readonly [number, number]>> = {
  1: (x, y) => [x, y],
  2: (x, y) => [1 - x, y],
  3: (x, y) => [1 - x, 1 - y],
  4: (x, y) => [x, 1 - y],
  5: (x, y) => [y, x],
  6: (x, y) => [1 - y, x],
  7: (x, y) => [1 - y, 1 - x],
  8: (x, y) => [y, 1 - x],
};

interface PhotoOptions {
  /** As a camera writes it. The pixels are stored so that the picture is upright when obeyed. */
  readonly orientation?: number;
  readonly littleEndian?: boolean;
  /** Text in the metadata, standing for a place. */
  readonly place?: string;
  /** Text after the end of the picture. */
  readonly trailer?: string;
  /** Upright. */
  readonly size?: readonly [number, number];
  /** Adds detail that is hard to compress. */
  readonly noise?: number;
}

export function photoJpeg({
  orientation,
  littleEndian = true,
  place,
  trailer = '',
  size = [WIDTH, HEIGHT],
  noise = 0,
}: PhotoOptions): Uint8Array<ArrayBuffer> {
  const seen = seenAt[orientation ?? 1] ?? ((x: number, y: number) => [x, y] as const);
  const isTurned = orientation !== undefined && orientation > 4 && orientation < 9;
  const [width, height] = isTurned ? [size[1], size[0]] : size;
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const pixels = pixmap.getPixels();
  let random = 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const colour = colourAt(...seen((x + 0.5) / width, (y + 0.5) / height));
      random = (random * 48_271) % 2_147_483_647;
      const extra = noise === 0 ? 0 : (random % noise) - noise / 2;
      pixels.set(
        colour.map((value) => value + extra),
        (y * width + x) * 3,
      );
    }
  }
  const jpeg = pixmap.asJPEG(92).slice();
  pixmap.destroy();
  const blocks = [
    ...(orientation === undefined ? [] : [exif(orientation, littleEndian)]),
    ...(place === undefined ? [] : [block(0xfe, Buffer.from(place))]),
  ];
  return new Uint8Array(
    Buffer.concat([jpeg.subarray(0, 2), ...blocks, jpeg.subarray(2), Buffer.from(trailer)]),
  );
}

function block(marker: number, body: Buffer): Buffer {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

/** The smallest EXIF block that says how the camera was held. */
function exif(orientation: number, little: boolean): Buffer {
  const tiff = Buffer.alloc(26);
  const [two, four] = little
    ? [tiff.writeUInt16LE.bind(tiff), tiff.writeUInt32LE.bind(tiff)]
    : [tiff.writeUInt16BE.bind(tiff), tiff.writeUInt32BE.bind(tiff)];
  tiff.write(little ? 'II' : 'MM', 0, 'latin1');
  two(42, 2);
  four(8, 4);
  two(1, 8);
  two(0x0112, 10);
  two(3, 12);
  four(1, 14);
  two(orientation, 18);
  return block(0xe1, Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]));
}

/** The four fields, with a hole in the middle that can be seen through, or without. */
export function fieldsPng(hasHole: boolean): Uint8Array<ArrayBuffer> {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  header.set([8, hasHole ? 6 : 2], 8);
  const rows: number[] = [];
  for (let y = 0; y < HEIGHT; y++) {
    rows.push(0);
    for (let x = 0; x < WIDTH; x++) {
      rows.push(...colourAt((x + 0.5) / WIDTH, (y + 0.5) / HEIGHT));
      const isHole = Math.abs(x - WIDTH / 2) < 12 && Math.abs(y - HEIGHT / 2) < 12;
      if (hasHole) rows.push(isHole ? 0 : 255);
    }
  }
  return new Uint8Array(
    Buffer.concat([
      Buffer.from('89504E470D0A1A0A', 'hex'),
      pngChunk('IHDR', header),
      pngChunk('tEXt', Buffer.from('Author\0SECRET-AUTHOR', 'latin1')),
      pngChunk('IDAT', deflateSync(Uint8Array.from(rows))),
      pngChunk('IEND', new Uint8Array()),
    ]),
  );
}

/** The four fields as an uncompressed BMP. */
export function fieldsBmp(): Uint8Array<ArrayBuffer> {
  const bytes = Buffer.alloc(54 + WIDTH * HEIGHT * 3);
  bytes.write('BM', 0, 'latin1');
  bytes.writeUInt32LE(bytes.length, 2);
  bytes.writeUInt32LE(54, 10);
  bytes.writeUInt32LE(40, 14);
  bytes.writeInt32LE(WIDTH, 18);
  bytes.writeInt32LE(HEIGHT, 22);
  bytes.writeUInt16LE(1, 26);
  bytes.writeUInt16LE(24, 28);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [red, green, blue] = colourAt((x + 0.5) / WIDTH, (y + 0.5) / HEIGHT);
      // From the bottom row up, blue first.
      bytes.set([blue, green, red], 54 + ((HEIGHT - 1 - y) * WIDTH + x) * 3);
    }
  }
  return new Uint8Array(bytes);
}

/** Two frames: the four fields, then a grey one that must not be used. */
export function animatedGif(): Uint8Array<ArrayBuffer> {
  const palette = [...Object.values(FIELDS), [128, 128, 128], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const word = (value: number) => [value & 255, value >> 8];
  const frame = (indexAt: (x: number, y: number) => number) => {
    // Codes of 4 bits, with a clear code often enough that they never grow to 5.
    const codes = [8];
    for (let at = 0; at < WIDTH * HEIGHT; at++) {
      if (at > 0 && at % 6 === 0) codes.push(8);
      codes.push(indexAt(at % WIDTH, Math.floor(at / WIDTH)));
    }
    codes.push(9);
    if (codes.length % 2 === 1) codes.push(0);
    const data = Array.from(
      { length: codes.length / 2 },
      (_, at) => (codes[at * 2] ?? 0) | ((codes[at * 2 + 1] ?? 0) << 4),
    );
    const blocks: number[] = [];
    for (let at = 0; at < data.length; at += 255) {
      const part = data.slice(at, at + 255);
      blocks.push(part.length, ...part);
    }
    const control = [0x21, 0xf9, 4, 0, ...word(10), 0, 0];
    return [...control, 0x2c, 0, 0, 0, 0, ...word(WIDTH), ...word(HEIGHT), 0, 3, ...blocks, 0];
  };
  return Uint8Array.from([
    ...Buffer.from('GIF89a', 'latin1'),
    ...word(WIDTH),
    ...word(HEIGHT),
    0xf2,
    0,
    0,
    ...palette.flat(),
    ...frame((x, y) => (y < HEIGHT / 2 ? 0 : 2) + (x < WIDTH / 2 ? 0 : 1)),
    ...frame(() => 4),
    0x3b,
  ]);
}

/** The four fields as a lossless WebP: every channel is one bit, high or low. */
export function fieldsWebp(): Uint8Array<ArrayBuffer> {
  const bits: number[] = [];
  const put = (value: number, count: number) => {
    for (let at = 0; at < count; at++) bits.push((value >> at) & 1);
  };
  put(WIDTH - 1, 14);
  put(HEIGHT - 1, 14);
  // No transparency, version 0, no transforms, no colour cache, one set of codes.
  for (const count of [1, 3, 1, 1, 1]) put(0, count);
  // A simple code of two symbols of 8 bits: 0 stands for the first, 1 for the second.
  const twoValues = () => {
    put(1, 1);
    put(1, 1);
    put(1, 1);
    put(40, 8);
    put(220, 8);
  };
  // Green, red and blue; then opacity and distance, which have one symbol and take no bits.
  for (let channel = 0; channel < 3; channel++) twoValues();
  put(1, 1);
  put(0, 1);
  put(1, 1);
  put(255, 8);
  put(1, 1);
  put(0, 1);
  put(0, 1);
  put(0, 1);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [red, green, blue] = colourAt((x + 0.5) / WIDTH, (y + 0.5) / HEIGHT);
      for (const value of [green, red, blue]) put(value === 220 ? 1 : 0, 1);
    }
  }
  const data = Buffer.alloc(Math.ceil(bits.length / 8));
  bits.forEach((bit, at) => {
    data[at >> 3] = (data[at >> 3] ?? 0) | (bit << (at & 7));
  });
  const stream = Buffer.concat([Buffer.from([0x2f]), data]);
  const padded = stream.length % 2 === 0 ? stream : Buffer.concat([stream, Buffer.alloc(1)]);
  const head = Buffer.alloc(20);
  head.write('RIFF', 0, 'latin1');
  head.writeUInt32LE(12 + padded.length, 4);
  head.write('WEBPVP8L', 8, 'latin1');
  head.writeUInt32LE(stream.length, 16);
  return new Uint8Array(Buffer.concat([head, padded]));
}

/** Starts like a photograph of a recent phone, but holds none. */
export const heicStub = (): Uint8Array<ArrayBuffer> =>
  new Uint8Array(Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1'));

/**
 * The four fields as an AVIF. Its picture is one AV1 frame that Chromium's video encoder made of
 * them, in the smallest container that holds a picture. Nothing in Node can encode the format.
 */
export const fieldsAvif = (): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    Buffer.from(
      [
        'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADSbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAA',
        'AAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAD6AAAAYwAAACNpaW5mAAAA',
        'AAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAVmlwcnAAAAA4aXBjbwAAABRpc3BlAAAAAAAAAGAAAABAAAAAEHBp',
        'eGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABZpcG1hAAAAAAAAAAEAAQMBAoMAAABrbWRhdAoNAAAAAy3/wBogIaAw',
        'gDJSEEUABBBBCAAQtFrM25k82hmSobd/Y5nkjYBxAneg4yD6XqhqaRcL7yWqSvIYRzpZvr6wngfsWB4cB+qLe9Fv',
        'X/OuLv+m5yRnwiG1vIB0CNNO+A==',
      ].join(''),
      'base64',
    ),
  );
