import type * as mupdf from 'mupdf';
import { areaIn, type Area } from './shapes.ts';

/** A letter that can be taken out by touching it, in points of the page. */
export interface Touchable {
  /** The core of it, which is touched first. */
  readonly middle: Area;
  /** All that the engine takes for its place, up to the lines above and below. */
  readonly place: Area;
  readonly size: number;
}

/** Shares of the size of a letter, below and above the line that it stands on. */
const [BELOW, ABOVE] = [0.3, 1.1];
/** In points. */
export const THINNEST = 0.1;

export const placeOf = (width: number, toPage: mupdf.Matrix): Area =>
  areaIn([0, -BELOW, width, ABOVE], toPage);

export const isOn = (ink: Area, page: Area) =>
  ink[2] > page[0] && ink[0] < page[2] && ink[3] > page[1] && ink[1] < page[3];

/** Shares of the width and of the size of a letter where to touch it, the best first. */
const SPOTS = [0.25, 0.1, 0.5, 0.7, 0].flatMap((up) =>
  [0.5, 0.3, 0.7, 0.15, 0.85].map((across) => [across, up] as const),
);

/**
 * Where to touch the letters that go. The engine takes every letter whose place is touched, so where
 * one that stays reaches over the core of one that goes, another spot is looked for.
 */
export function spotsOf(going: readonly Touchable[], stays: readonly Touchable[]): Area[] {
  return going.map(({ middle, place, size }) => {
    // First with room beside the letters: the spaces between them would go too, and the engine moves
    // the rest of the line then.
    for (const room of [size, 0]) {
      const near = stays
        .map(({ place: [x0, y0, x1, y1] }): Area => [x0 - room, y0, x1 + room, y1])
        .filter((other) => isOn(other, place));
      const isFree = (spot: Area) => !near.some((other) => isOn(spot, other));
      if (isFree(middle)) return middle;
      const [x0, y0, x1, y1] = place;
      for (const [across, up] of SPOTS) {
        const x = x0 + (x1 - x0) * across;
        const y = y1 - ((up + BELOW) / (BELOW + ABOVE)) * (y1 - y0);
        const spot = thick([x, y, x, y]);
        if (isFree(spot)) return spot;
      }
    }
    return middle;
  });
}

/** Wide and high enough to touch. */
export function thick([x0, y0, x1, y1]: Area): Area {
  const [wide, high] = [
    Math.max(0, THINNEST - (x1 - x0)) / 2,
    Math.max(0, THINNEST - (y1 - y0)) / 2,
  ];
  return [x0 - wide, y0 - high, x1 + wide, y1 + high];
}
