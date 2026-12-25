import type { OptionValues, PixelSize } from './model.ts';
import type { Box } from './placement.ts';

/** What "crop-image" is asked to make (docs/tools/images.md). */
export interface CropTarget {
  /** Width by height. Undefined if any shape will do. */
  readonly ratio: number | undefined;
  readonly isRound: boolean;
  /** Of the result, in pixels, whatever the size of the box. */
  readonly size?: PixelSize;
  /** Written into the file, so that it prints in the size asked for. */
  readonly dpi?: number;
}

/** What photo printers use. */
const PRINT_DPI = 300;
const CM_PER_INCH = 2.54;

const inCentimetres = (width: number, height: number): CropTarget => {
  const pixels = (cm: number) => Math.max(1, Math.round((cm / CM_PER_INCH) * PRINT_DPI));
  return { ...inPixels(pixels(width), pixels(height)), dpi: PRINT_DPI };
};
const inPixels = (width: number, height: number): CropTarget => ({
  ratio: width / height,
  isRound: false,
  size: { width, height },
});

export function cropTarget(options: OptionValues): CropTarget {
  const shape = String(options['shape']);
  const number = (name: string) => Number(options[name]);
  if (shape === 'pixels') return inPixels(number('width'), number('height'));
  if (shape === 'cm') return inCentimetres(number('widthCm'), number('heightCm'));
  const [, width, height, unit] = /^(\d+)x(\d+)(cm)?$/.exec(shape) ?? [];
  if (width === undefined) {
    const isRound = shape === 'round';
    return { ratio: isRound ? 1 : undefined, isRound };
  }
  if (unit === 'cm') return inCentimetres(Number(width), Number(height));
  return { ratio: Number(width) / Number(height), isRound: false };
}

type Point = Readonly<Record<'x' | 'y', number>>;
type Ratio = CropTarget['ratio'];

/** A press that moves less than this share of the picture was not meant as a drawing. */
const LEAST_DRAWN = 0.005;

const between = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** The largest box of a shape, in the middle. */
export function startCrop(picture: PixelSize, ratio: Ratio): Box {
  const [width, height] = largest(picture, ratio);
  return {
    x: Math.round((picture.width - width) / 2),
    y: Math.round((picture.height - height) / 2),
    width,
    height,
  };
}

function largest({ width, height }: PixelSize, ratio: Ratio): [number, number] {
  if (ratio === undefined) return [Math.floor(width), Math.floor(height)];
  const wide = Math.min(width, height * ratio);
  return [Math.max(1, Math.round(wide)), Math.max(1, Math.round(wide / ratio))];
}

/** From the corner that stays to the pointer. Undefined if that is hardly anything. */
export function boxFrom(from: Point, to: Point, picture: PixelSize, ratio: Ratio): Box | undefined {
  const [isLeft, isUp] = [to.x < from.x, to.y < from.y];
  const room = {
    width: isLeft ? from.x : picture.width - from.x,
    height: isUp ? from.y : picture.height - from.y,
  };
  let width = Math.min(Math.abs(to.x - from.x), room.width);
  let height = Math.min(Math.abs(to.y - from.y), room.height);
  if (ratio !== undefined) {
    // The side that was drawn further decides, as far as there is room.
    const [mostWide] = largest(room, ratio);
    width = Math.min(Math.max(width, height * ratio), mostWide);
    height = width / ratio;
  }
  const least = Math.max(1, Math.max(picture.width, picture.height) * LEAST_DRAWN);
  if (width < least || height < least) return undefined;
  [width, height] = [Math.round(width), Math.round(height)];
  return {
    x: Math.round(isLeft ? Math.max(0, from.x - width) : from.x),
    y: Math.round(isUp ? Math.max(0, from.y - height) : from.y),
    width,
    height,
  };
}

export const moveCrop = (box: Box, by: Point, picture: PixelSize): Box => ({
  ...box,
  x: between(box.x + by.x, 0, picture.width - box.width),
  y: between(box.y + by.y, 0, picture.height - box.height),
});

/** Another size with the same top left corner. */
export function resizeCrop(box: Box, by: Point, picture: PixelSize, ratio: Ratio): Box {
  const room = { width: picture.width - box.x, height: picture.height - box.y };
  if (ratio === undefined) {
    return {
      ...box,
      width: between(box.width + by.x, 1, room.width),
      height: between(box.height + by.y, 1, room.height),
    };
  }
  const [most] = largest(room, ratio);
  const width = between(box.width + by.x + by.y * ratio, 1, most);
  return { ...box, width: Math.round(width), height: Math.max(1, Math.round(width / ratio)) };
}
