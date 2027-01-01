import { inflateSync } from 'node:zlib';
import * as mupdf from 'mupdf';
import { readSaved } from '../../../packages/pdf-core/src/look-again/file.ts';
import { isDict, type Value } from '../../../packages/pdf-core/src/look-again/values.ts';
import {
  areaIn,
  joined,
  type Area,
  type Six,
} from '../../../packages/pdf-core/src/redact/shapes.ts';

/** What is found when a finished file is opened again. Nothing here comes from the code that changed it. */

export const SCALE = 2;

export interface Look {
  readonly pixels: Uint8ClampedArray | Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly stride: number;
  readonly x: number;
  readonly y: number;
  /** From the units of the file to those of the picture. */
  readonly matrix: Six;
  readonly text: string;
  /** Where the engine paints pictures, and how many pixels they have. */
  readonly pictures: readonly {
    readonly matrix: Six;
    readonly wide: number;
    readonly high: number;
  }[];
}

export function lookAt(document: mupdf.PDFDocument, at: number, scale = SCALE): Look {
  const page = document.loadPage(at);
  const pixmap = page.toPixmap(
    mupdf.Matrix.scale(scale, scale),
    mupdf.ColorSpace.DeviceRGB,
    false,
    true,
  );
  const turned = page.getTransform();
  const back = mupdf.Matrix.invert(turned);
  const pictures: { matrix: Six; wide: number; high: number }[] = [];
  const add = (image: mupdf.Image, ctm: mupdf.Matrix) =>
    pictures.push({
      // The engine counts the rows of a picture from the top, a file from the bottom.
      matrix: joined([1, 0, 0, -1, 0, 1], mupdf.Matrix.concat(ctm, back)),
      wide: image.getWidth(),
      high: image.getHeight(),
    });
  const device = new mupdf.Device({ fillImage: add, fillImageMask: add, clipImageMask: add });
  page.runPageContents(device, mupdf.Matrix.identity);
  device.close();
  device.destroy();
  const structured = page.toStructuredText('preserve-whitespace');
  const look = {
    pixels: pixmap.getPixels().slice(),
    width: pixmap.getWidth(),
    height: pixmap.getHeight(),
    stride: pixmap.getStride(),
    x: pixmap.getX(),
    y: pixmap.getY(),
    matrix: mupdf.Matrix.concat(turned, mupdf.Matrix.scale(scale, scale)) as unknown as Six,
    text: structured.asText(),
    pictures,
  };
  structured.destroy();
  pixmap.destroy();
  page.destroy();
  return look;
}

/** In pixels of the look, with a little room, since edges are smoothed. */
export function boxOf(look: Look, area: Area, room = 2): Area {
  const [x0, y0, x1, y1] = areaIn(area, look.matrix);
  return [
    Math.floor(x0) - room - look.x,
    Math.floor(y0) - room - look.y,
    Math.ceil(x1) + room - look.x,
    Math.ceil(y1) + room - look.y,
  ];
}

const inBox = ([x0, y0, x1, y1]: Area, x: number, y: number) =>
  x >= x0 && x < x1 && y >= y0 && y < y1;

/** Pixels that differ, outside of the boxes and inside. */
export function differences(before: Look, after: Look, areas: readonly Area[]) {
  const boxes = areas.map((area) => boxOf(before, area));
  let [outside, inside] = [0, 0];
  if (before.width !== after.width || before.height !== after.height)
    return { outside: Infinity, inside };
  for (let y = 0; y < before.height; y++)
    for (let x = 0; x < before.width; x++) {
      const at = y * before.stride + x * 3;
      let differs = false;
      for (let by = 0; by < 3; by++)
        if (Math.abs((before.pixels[at + by] ?? 0) - (after.pixels[at + by] ?? 0)) > 8)
          differs = true;
      if (!differs) continue;
      if (boxes.some((box) => inBox(box, x, y))) inside++;
      else outside++;
    }
  return { outside, inside };
}

/** Whether a part has one colour alone. */
export function isPlain(look: Look, area: Area): boolean {
  const [x0, y0, x1, y1] = boxOf(look, area);
  if (x0 < 0 || y0 < 0 || x1 > look.width || y1 > look.height) return false;
  const first = y0 * look.stride + x0 * 3;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      for (let by = 0; by < 3; by++)
        if (
          Math.abs(
            (look.pixels[y * look.stride + x * 3 + by] ?? 0) - (look.pixels[first + by] ?? 0),
          ) > 4
        )
          return false;
  return true;
}

/** The share of the pixels of a part that are the same in the other look, so many pixels further. */
export function likeness(
  before: Look,
  after: Look,
  area: Area,
  [dx, dy]: readonly [number, number],
): number {
  const [x0, y0, x1, y1] = boxOf(before, area, -1);
  let [same, all] = [0, 0];
  for (let y = Math.max(0, y0); y < Math.min(y1, before.height); y++)
    for (let x = Math.max(0, x0); x < Math.min(x1, before.width); x++) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= after.width || ny >= after.height) continue;
      all++;
      const [one, two] = [y * before.stride + x * 3, ny * after.stride + nx * 3];
      if (
        [0, 1, 2].every(
          (by) => Math.abs((before.pixels[one + by] ?? 0) - (after.pixels[two + by] ?? 0)) <= 24,
        )
      )
        same++;
    }
  return all === 0 ? 1 : same / all;
}

export const isPaintedAt = (look: Look, matrix: Six, size?: readonly [number, number]) =>
  look.pictures.filter(
    (one) =>
      one.matrix.every((side, at) => Math.abs(side - (matrix[at] ?? 0)) < 0.05) &&
      (size === undefined || (one.wide === size[0] && one.high === size[1])),
  ).length;

export interface Kept {
  /** The very bytes of the picture stand in the file, packed or not. */
  readonly bytes: boolean;
  /** Pictures as wide and high as it. */
  readonly alike: number;
  /** What leads to the object that has its bytes: kinds of objects. */
  readonly holders: readonly string[];
}

/** Looks for a picture in the bytes of a file, without the engine and without going by what leads where. */
export async function lookFor(
  saved: Uint8Array,
  needle: Uint8Array,
  [wide, high]: readonly [number, number],
): Promise<Kept> {
  const whole = Buffer.from(saved.buffer, saved.byteOffset, saved.byteLength);
  const { objects } = await readSaved(saved);
  let bytes = whole.includes(needle);
  let alike = 0;
  let number = 0;
  for (const { value, data, number: own } of objects) {
    if (!isDict(value) || data === undefined) continue;
    if (value.get('Subtype') === 'Image') {
      if (value.get('Width') === wide && value.get('Height') === high) alike++;
      if (data.length === needle.length && Buffer.from(data).equals(needle)) number = own;
      continue;
    }
    if (bytes || value.get('Filter') !== 'FlateDecode' || value.get('DecodeParms') !== undefined)
      continue;
    try {
      if (inflateSync(data).includes(needle)) bytes = true;
    } catch {
      // Not packed as it says. The bytes themselves have been searched.
    }
  }
  const holders = new Set<string>();
  if (number !== 0)
    for (const { value } of objects) for (const way of waysTo(value, number)) holders.add(way);
  return { bytes, alike, holders: [...holders] };
}

const wordOf = (value: Value | undefined) => (typeof value === 'string' ? value : '');

function waysTo(value: Value, number: number, way = ''): string[] {
  if (isDict(value)) {
    const kind =
      wordOf(value.get('Type')) || wordOf(value.get('Subtype')) || wordOf(value.get('S'));
    return [...value].flatMap(([key, one]) =>
      waysTo(
        one,
        number,
        `${way}${kind && `(${kind})`}/${/^(?:Im|X|Fm|R|Image|Own|New|Meta)?\d+$/.test(key) ? '*' : key}`,
      ),
    );
  }
  if (Array.isArray(value)) return value.flatMap((one) => waysTo(one as Value, number, `${way}[]`));
  return value instanceof Object && 'number' in value && value.number === number ? [way] : [];
}
