import { dragBox, type Point } from './box-drag.ts';
import type { PageShape } from './pages.ts';
import { moveBox, type Box } from './placement.ts';

/**
 * What a hand does to a thing on a page, worked out apart from the browser (docs/tools/signing.md, "Handling").
 * Places are in points of the page as it is seen, unless they are said to be pixels.
 */

/** Left is left in every language here, as on paper. */
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export const SIDES = ['left', 'right'] as const;
export type Corner = (typeof CORNERS)[number];
export type Handle = Corner | (typeof SIDES)[number];

/** How small a thing can be made: its longer side, and its shorter one. */
const [LEAST_LONG, LEAST_SHORT] = [16, 6];
/** No side of a shape gets shorter by its corner. */
const LEAST_SIDE = 12;
/** A box of text keeps room for a letter or two. */
const LEAST_WIDTH = 24;

export interface Limits {
  readonly page: PageShape;
  /** A corner changes the proportions as well. */
  readonly isFree?: boolean | undefined;
  /** For what cannot be used when it is smaller, such as a code. */
  readonly leastWidth?: number | undefined;
}

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, most));

/** The narrowest and the widest that a box can be with its proportions. */
function widths({ width, height }: Box, { page, leastWidth = 0 }: Limits) {
  const ratio = height / width;
  const least = Math.max(
    leastWidth,
    LEAST_LONG / Math.max(1, ratio),
    LEAST_SHORT / Math.min(1, ratio),
  );
  const most = Math.min(page.width, page.height / ratio);
  // What was smaller before stays as it is, and grows from there.
  return { ratio, least: Math.min(least, width, most), most, wanted: Math.min(least, most) };
}

/** Pulled at a corner or a side. What lies across from it stays where it is. */
export function pullBox(from: Box, handle: Handle, by: Point, limits: Limits): Box {
  const { page, isFree = false } = limits;
  const isSide = handle === 'left' || handle === 'right';
  const { ratio, wanted } = widths(from, limits);
  const keeps = !isFree && !isSide;
  // "dragBox" holds both sides to its smallest length, so that the shorter one decides.
  const least = keeps
    ? Math.min(wanted, wanted * ratio)
    : isSide
      ? Math.min(LEAST_WIDTH, from.width)
      : Math.min(LEAST_SIDE, from.width, from.height);
  const box = dragBox({
    ...{ hold: handle, start: from, from: { x: 0, y: 0 }, to: by, area: page, least },
    ratio: keeps ? 1 / ratio : undefined,
  });
  return rounded(box ?? from);
}

/** Two fingers: how far they went apart, and where the middle between them was and is. */
export interface Pinch {
  readonly scale: number;
  readonly from: Point;
  readonly to: Point;
}

/** The place of the thing that lay between the fingers stays between them, as far as the page goes. */
export function pinchBox(box: Box, { scale, from, to }: Pinch, limits: Limits): Box {
  const { ratio, most, wanted } = widths(box, limits);
  const width = between(box.width * scale, Math.min(wanted, box.width), most);
  const height = width * ratio;
  const share = { x: (from.x - box.x) / box.width, y: (from.y - box.y) / box.height };
  const next = { x: to.x - share.x * width, y: to.y - share.y * height, width, height };
  return rounded(moveBox(next, { x: 0, y: 0 }, limits.page));
}

/** Larger or smaller from the middle, as the keys plus and minus do it. */
export const growBox = (box: Box, scale: number, limits: Limits): Box => {
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  return pinchBox(box, { scale, from: middle, to: middle }, limits);
};

const round = (value: number) => Math.round(value * 100) / 100;
const rounded = ({ x, y, width, height }: Box): Box => ({
  ...{ x: round(x), y: round(y), width: round(width), height: round(height) },
});

/** In pixels: how near to the edge of the view it scrolls, how fast at most in a second, and from when on. */
const [EDGE, FASTEST, TOWARDS] = [56, 1100, 12];

/**
 * How fast the view scrolls while something is held at a place, in pixels for each second. The nearer to the edge,
 * the faster. Not at once where a thing was taken hold of near the edge: only on the way to it.
 */
export function edgeSpeed(at: number, began: number, from: number, to: number): number {
  const reach = Math.min(EDGE, (to - from) / 4);
  const speed = (depth: number) => FASTEST * between(depth / reach, 0, 1) ** 2;
  if (at < from + reach && at < began - TOWARDS) return -speed(from + reach - at);
  if (at > to - reach && at > began + TOWARDS) return speed(at - (to - reach));
  return 0;
}

/** Something that can be taken hold of, in pixels of the screen. */
export interface Reachable {
  readonly key: number;
  readonly box: Box;
  /** What lies between its lines stays free. */
  readonly isHollow?: boolean | undefined;
}

export const isInside = ({ x, y, width, height }: Box, at: Point, by = 0): boolean =>
  at.x >= x - by && at.x <= x + width + by && at.y >= y - by && at.y <= y + height + by;

const distanceTo = ({ x, y, width, height }: Box, at: Point) =>
  Math.hypot(Math.max(x - at.x, 0, at.x - x - width), Math.max(y - at.y, 0, at.y - y - height));

/** So near to a corner it is meant, also where the corner lies over another thing. */
const ON_CORNER = 12;

/** Small things reach out for a finger, and then over each other. What was really pressed counts first. */
export function pressed(
  things: readonly Reachable[],
  at: Point,
  found: { readonly key: number; readonly handle?: Handle | undefined },
): { readonly key: number; readonly handle?: Handle | undefined } {
  const own = things.find(({ key }) => key === found.key);
  if (own === undefined) return found;
  const { handle } = found;
  if (handle !== undefined && distanceTo(cornerOf(own.box, handle), at) <= ON_CORNER) return found;
  if (handle === undefined && isInside(own.box, at)) return found;
  const others = things.filter((one) => one.key !== found.key && one.isHollow !== true);
  // The last one lies on top.
  const under = others.findLast(({ box }) => isInside(box, at));
  if (under !== undefined) return { key: under.key };
  if (handle !== undefined) return found;
  const far = distanceTo(own.box, at);
  const nearer = others
    .map(({ key, box }) => ({ key, far: distanceTo(box, at) }))
    .filter((one) => one.far < far)
    .sort((one, other) => one.far - other.far)[0];
  return nearer === undefined ? found : { key: nearer.key };
}

function cornerOf({ x, y, width, height }: Box, handle: Handle): Box {
  if (handle === 'left') return { x, y, width: 0, height };
  if (handle === 'right') return { x: x + width, y, width: 0, height };
  return {
    x: handle.endsWith('left') ? x : x + width,
    y: handle.startsWith('top') ? y : y + height,
    ...{ width: 0, height: 0 },
  };
}

/** How near to the chosen thing the middle between two fingers still is on it. */
const AROUND = 12;
/** What covers more of the view than this has to be chosen first, or nobody could make the page larger there. */
const TOO_LARGE = 0.5;

/** Which thing two fingers are on, if any. Everything in pixels of the screen. */
export function heldByTwo(
  things: readonly Reachable[],
  [one, other]: readonly [Point, Point],
  selected: number | undefined,
  view: { readonly width: number; readonly height: number },
): number | undefined {
  const middle = { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
  const chosen = things.find(({ key }) => key === selected);
  if (
    chosen !== undefined &&
    (isInside(chosen.box, one) ||
      isInside(chosen.box, other) ||
      isInside(chosen.box, middle, AROUND))
  )
    return chosen.key;
  return things.findLast(
    ({ box, isHollow }) =>
      isHollow !== true &&
      isInside(box, one) &&
      isInside(box, other) &&
      box.width * box.height <= view.width * view.height * TOO_LARGE,
  )?.key;
}
