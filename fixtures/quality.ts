import { deflateSync } from 'node:zlib';
import { pngChunk } from './images.ts';

/**
 * Pictures that show what is lost when one is written anew (docs/tools/images.md, "Writing a JPG").
 * Only pixels: each test writes them in the format it is about.
 */
export interface Drawing {
  readonly width: number;
  readonly height: number;
  /** RGBA. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

type Colour = readonly [number, number, number];

/** Letters of 5 by 7 dots, a row to a number. */
const LETTERS: readonly (readonly number[])[] = [
  [14, 17, 17, 31, 17, 17, 17],
  [30, 17, 17, 30, 17, 17, 30],
  [31, 16, 16, 30, 16, 16, 31],
  [17, 25, 21, 19, 17, 17, 17],
  [15, 16, 16, 14, 1, 1, 30],
  [31, 4, 4, 4, 4, 4, 4],
];
const INKS: readonly Colour[] = [
  [200, 0, 0],
  [0, 0, 200],
  [0, 130, 0],
  [180, 0, 180],
  [20, 20, 20],
];

function blank(width: number, height: number, colourAt: (x: number, y: number) => Colour): Drawing {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) pixels.set([...colourAt(x, y), 255], (y * width + x) * 4);
  return { width, height, pixels };
}

function dot({ width, height, pixels }: Drawing, x: number, y: number, colour: Colour): void {
  if (x >= 0 && y >= 0 && x < width && y < height) pixels.set(colour, (y * width + x) * 4);
}

/** Lines of small coloured letters. */
function write(on: Drawing, inks: readonly Colour[], size: number, from: number, to: number): void {
  let at = 0;
  for (let top = from; top + 7 * size < to; top += 11 * size)
    for (let left = 8; left + 5 * size < on.width - 8; left += 6 * size) {
      const letter = LETTERS[(at * 7 + (at >> 3)) % LETTERS.length] ?? [];
      const ink = inks[Math.floor(at++ / 9) % inks.length] ?? [0, 0, 0];
      if (at % 7 === 0) continue;
      for (const [row, dots] of letter.entries())
        for (let column = 0; column < 5; column++)
          if (((dots >> (4 - column)) & 1) === 1)
            for (let y = 0; y < size; y++)
              for (let x = 0; x < size; x++)
                dot(on, left + column * size + x, top + row * size + y, ink);
    }
}

/** What a screen shows: flat colours, small coloured letters, and lines one pixel wide. */
export function screenshot(width: number, height: number): Drawing {
  const picture = blank(width, height, (x, y) =>
    y < 24 ? [40, 60, 120] : x < width / 5 ? [238, 240, 246] : [255, 255, 255],
  );
  write(picture, INKS, 1, 32, height * 0.45);
  write(picture, INKS, 2, height * 0.45, height * 0.7);
  for (let y = Math.floor(height * 0.72); y < height; y += 5)
    for (let x = 8; x < width - 8; x++) dot(picture, x, y, INKS[y % INKS.length] ?? [0, 0, 0]);
  for (let x = 12; x < width; x += 7)
    for (let y = Math.floor(height * 0.85); y < height; y++)
      dot(picture, x, y, INKS[x % INKS.length] ?? [0, 0, 0]);
  return picture;
}

/** The same numbers on every computer. */
function randoms(): () => number {
  let state = 1;
  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
}

/** Soft shapes in many colours, with the grain of a camera. */
export function photograph(width: number, height: number): Drawing {
  const random = randoms();
  return blank(width, height, (x, y) => {
    const [u, v] = [x / width, y / height];
    const grain = (random() - 0.5) * 10;
    const leaf = 26 * Math.sin(x / 3.1 + 4 * Math.sin(y / 17)) * Math.sin(y / 4.3 + x / 29);
    const inTree = v > 0.45 ? leaf : 0;
    return [
      120 + 90 * Math.sin(3 * u + 2 * v) + inTree + grain,
      110 + 70 * Math.sin(5 * v - u) + inTree * 1.2 + grain,
      130 + 90 * Math.cos(4 * u * v + 1) + inTree * 0.4 + grain,
    ].map((value) => Math.min(255, Math.max(0, Math.round(value)))) as unknown as Colour;
  });
}

/** A page from a scanner: grey letters on paper with some grain, and one stamp in red. */
export function scan(width: number, height: number): Drawing {
  const random = randoms();
  const picture = blank(width, height, (x) => {
    const paper = 244 - 10 * (x / width) + (random() - 0.5) * 6;
    return [Math.round(paper), Math.round(paper - 2), Math.round(paper - 8)];
  });
  write(picture, [[52, 50, 48]], 2, 20, height * 0.75);
  write(picture, [[190, 40, 50]], 3, height * 0.78, height);
  return picture;
}

/** How near two pictures are, in decibels, over their three colours. Above 40 nobody sees it. */
export function nearness(
  one: ArrayLike<number>,
  other: ArrayLike<number>,
  /** How many numbers a pixel has in each. */
  [own, others]: readonly [number, number] = [4, 4],
): number {
  const count = one.length / own;
  if (count !== other.length / others) return 0;
  let sum = 0;
  for (let at = 0; at < count; at++)
    for (let colour = 0; colour < 3; colour++)
      sum += ((one[at * own + colour] ?? 0) - (other[at * others + colour] ?? 0)) ** 2;
  return sum === 0 ? Infinity : 10 * Math.log10((255 * 255 * 3 * count) / sum);
}

/** Every pixel, as a PNG. */
export function drawingPng({ width, height, pixels }: Drawing): Uint8Array<ArrayBuffer> {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8);
  const rows = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      rows.set(
        pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 3),
        y * (width * 3 + 1) + 1 + x * 3,
      );
  return new Uint8Array(
    Buffer.concat([
      Buffer.from('89504E470D0A1A0A', 'hex'),
      pngChunk('IHDR', header),
      pngChunk('IDAT', deflateSync(rows)),
      pngChunk('IEND', new Uint8Array()),
    ]),
  );
}
