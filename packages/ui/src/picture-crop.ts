import type { BoxRules } from './box-drag.ts';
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

type Ratio = CropTarget['ratio'];

/** A press that moves less than this share of the picture was not meant as a drawing. */
const LEAST_DRAWN = 0.005;

/** How the box behaves on a picture: in whole pixels, and in the shape that was chosen. */
export const pictureRules = (picture: PixelSize, ratio: Ratio): BoxRules => ({
  area: picture,
  ratio,
  least: Math.max(1, Math.max(picture.width, picture.height) * LEAST_DRAWN),
  isWhole: true,
});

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
