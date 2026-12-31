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
const STEP = 16;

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

/** Gives a box another width. Its proportions and its top left corner stay. */
export function scaleBox(box: Box, width: number, page: PageShape): Box {
  const ratio = box.height / box.width;
  const least = Math.max(MIN_LONG / Math.max(1, ratio), MIN_SHORT / Math.min(1, ratio));
  const most = Math.min(page.width - box.x, (page.height - box.y) / ratio);
  const wide = Math.min(Math.max(width, least), most);
  return { ...box, width: round(wide), height: round(wide * ratio) };
}

/**
 * In the middle of the page, large enough to see. Text that has a size of its own keeps it. Does
 * not cover another that went there before.
 */
export function firstPlace(
  [width, height]: readonly [number, number],
  page: PageShape,
  others: readonly Box[],
  keepsSize = false,
): Box {
  const [wide, high] = keepsSize ? [page.width, page.height] : [page.width / 3, page.height / 4];
  const scale = Math.min(wide / width, high / height, keepsSize ? 1 : Infinity);
  const size = { width: round(width * scale), height: round(height * scale) };
  let box: Box = {
    ...size,
    x: round((page.width - size.width) / 2),
    y: round((page.height - size.height) / 2),
  };
  const isTaken = () =>
    others.some((other) => Math.abs(other.x - box.x) < 4 && Math.abs(other.y - box.y) < 4);
  for (let tries = 0; tries < 20 && isTaken(); tries++) {
    box = moveBox(box, { x: STEP, y: STEP }, page);
  }
  return box;
}

const between = (value: number, least: number, most: number) =>
  round(Math.max(least, Math.min(value, most)));
const round = (value: number) => Math.round(value * 10) / 10;
