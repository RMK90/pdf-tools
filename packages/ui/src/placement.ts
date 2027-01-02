import type { PageShape } from './pages.ts';

/** In points, from the top left corner of a page as it is seen. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The longer side is never shorter, and the shorter one never thinner. */
const [MIN_LONG, MIN_SHORT] = [16, 6];

let lastKey = 0;
/** For something new on a page. Never the same twice, whichever part of a tool it belongs to. */
export const newKey = (): number => ++lastKey;

/** Inside the page, whatever is asked. */
export function moveBox(
  box: Box,
  by: { readonly x: number; readonly y: number },
  page: PageShape,
): Box {
  return {
    ...box,
    x: between(box.x + by.x, 0, page.width - box.width),
    y: between(box.y + by.y, 0, page.height - box.height),
  };
}

/** How far another one like it lies from the first, so that both are seen. */
const COPY = 12;

/** For another one like it: a little further on, and the other way where the page ends. */
export function besideBox(box: Box, page: PageShape): Box {
  const go = (at: number, size: number, whole: number) =>
    at + size + COPY <= whole ? COPY : at >= COPY ? -COPY : 0;
  const by = { x: go(box.x, box.width, page.width), y: go(box.y, box.height, page.height) };
  return moveBox(box, by, page);
}

/** Gives a box another width. Its proportions and its top left corner stay. */
export function scaleBox(box: Box, width: number, page: PageShape): Box {
  const ratio = box.height / box.width;
  const least = Math.max(MIN_LONG / Math.max(1, ratio), MIN_SHORT / Math.min(1, ratio));
  const most = Math.min(page.width - box.x, (page.height - box.y) / ratio);
  const wide = Math.min(Math.max(width, least), most);
  return { ...box, width: round(wide), height: round(wide * ratio) };
}

/** What a new thing has to leave alone, in the order in which it was put there. */
export interface Surroundings {
  readonly taken: readonly Box[];
  /** Frames and lines, which another thing can lie between, but not exactly over. */
  readonly around?: readonly Box[] | undefined;
  /** The part of the page that is seen. */
  readonly view?: Box | undefined;
}

/**
 * For what is put on a page without a place of its own: large enough to see, and free. Text that has a size of its
 * own keeps it.
 */
export function firstPlace(
  [width, height]: readonly [number, number],
  page: PageShape,
  around: Surroundings,
  keepsSize = false,
): Box {
  const [wide, high] = keepsSize ? [page.width, page.height] : [page.width / 3, page.height / 4];
  const scale = Math.min(wide / width, high / height, keepsSize ? 1 : Infinity);
  const size = { width: round(width * scale), height: round(height * scale) };
  const middle = middleOf(around.view ?? { x: 0, y: 0, ...page });
  const box = {
    ...size,
    x: round(middle.x - size.width / 2),
    y: round(middle.y - size.height / 2),
  };
  return freePlace(box, page, around);
}

export const middleOf = ({ x, y, width, height }: Box) => ({
  x: x + width / 2,
  y: y + height / 2,
});

/** Points between two things, and between two places that are tried. */
const [GAP, STEP] = [4, 12];
/** How far a thing goes beside the last one, when nothing is free. */
const BESIDE = 16;

/** The free place in view that is nearest to the one wanted. On a full page, beside what was put there last. */
export function freePlace(
  wanted: Box,
  page: PageShape,
  { taken, around = [], view = { x: 0, y: 0, ...page } }: Surroundings,
): Box {
  const across = placesIn(view.x, view.width, wanted.width, page.width);
  const down = placesIn(view.y, view.height, wanted.height, page.height);
  const nearest = (from: Box, isFree: (box: Box) => boolean): Box | undefined => {
    const [x, y] = [between(from.x, ...across), between(from.y, ...down)];
    return stepsFrom(x, ...across)
      .flatMap((right) => stepsFrom(y, ...down).map((below) => [right, below] as const))
      .sort((one, other) => Math.hypot(...one) - Math.hypot(...other))
      .map(([right, below]) => ({ ...wanted, x: round(x + right), y: round(y + below) }))
      .find(isFree);
  };
  const all = [...taken, ...around];
  const isFreeOf = (boxes: readonly Box[]) => (box: Box) =>
    !boxes.some((one) => overlap(one, box, GAP)) && !all.some((one) => isSamePlace(one, box));
  const last = taken.at(-1) ?? around.at(-1) ?? wanted;
  const beside = { ...wanted, x: last.x + BESIDE, y: last.y + BESIDE };
  return (
    nearest(wanted, isFreeOf(all)) ??
    nearest(wanted, isFreeOf(taken)) ??
    nearest(beside, isFreeOf([])) ??
    moveBox(wanted, { x: 0, y: 0 }, page)
  );
}

export const overlap = (one: Box, other: Box, gap = 0): boolean =>
  one.x < other.x + other.width + gap &&
  other.x < one.x + one.width + gap &&
  one.y < other.y + other.height + gap &&
  other.y < one.y + one.height + gap;

const isSamePlace = (one: Box, other: Box) =>
  Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y)) <= GAP;

/** From where to where the beginning of a thing can be. What is larger than the view stands in its middle. */
function placesIn(
  from: number,
  length: number,
  size: number,
  whole: number,
): readonly [least: number, most: number] {
  const [least, most] = [Math.max(0, from), Math.min(whole, from + length) - size];
  if (least <= most) return [least, most];
  const middle = Math.max(0, Math.min((least + most) / 2, whole - size));
  return [middle, middle];
}

/** Ways to go from a place, forwards first. */
function stepsFrom(at: number, least: number, most: number): number[] {
  // A page can be metres wide.
  const step = Math.max(STEP, (most - least) / 60);
  const ways: number[] = [0];
  for (let way = step; way <= most - least; way += step) {
    if (at + way <= most) ways.push(way);
    if (at - way >= least) ways.push(-way);
  }
  return ways;
}

const between = (value: number, least: number, most: number) =>
  round(Math.max(least, Math.min(value, most)));
const round = (value: number) => Math.round(value * 10) / 10;
