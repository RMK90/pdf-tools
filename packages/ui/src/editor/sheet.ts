import type { PageShape } from '../pages.ts';

/**
 * Where the pages stand, one under the other. Worked out from their sizes alone, so that none has to be
 * drawn or measured to know the place of another (docs/tools/edit-pdf-reader.md).
 */

/** Between two pages, in pixels, at every size. */
export const GAP = 12;
/** What is easy to read, in pixels: 52rem. */
const READING_WIDTH = 832;
/** Firefox can make nothing higher than about 17.9 million pixels, and the others little more. */
const MAX_HEIGHT = 15_000_000;

/** A page as it is turned now. */
export interface SeenPage extends PageShape {
  /** Its number, which is not where it stands. */
  readonly page: number;
}

/** "reading" is as wide as is easy to read, "width" as wide as the room, and "page" has all of it in view. */
export type Fit = 'reading' | 'width' | 'page';

export interface Size {
  readonly fit: Fit;
  /** Times the size that fits. */
  readonly zoom: number;
}

export interface Place {
  readonly page: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface Sheet {
  /** In their present order. */
  readonly places: readonly Place[];
  /** Of the widest page. */
  readonly width: number;
  readonly height: number;
}

/** Each page fits by itself, so that a wide one between tall ones is as easy to read. */
export function layPages(pages: readonly SeenPage[], room: PageShape, { fit, zoom }: Size): Sheet {
  const sizes = pages.map((shape) => {
    const width = widthIn(room, shape.width / shape.height, fit) * zoom;
    return { width, height: (width * shape.height) / shape.width };
  });
  const gaps = Math.max(pages.length - 1, 0) * GAP;
  const sum = sizes.reduce((all, { height }) => all + height, 0);
  const scale = Math.min(1, (MAX_HEIGHT - gaps) / sum);
  const height = sum * scale + gaps;
  let top = Math.max(0, (room.height - height) / 2);
  let widest = 0;
  const places = sizes.map((size, at): Place => {
    const place = {
      page: pages[at]?.page ?? 0,
      top,
      width: size.width * scale,
      height: size.height * scale,
    };
    top += place.height + GAP;
    widest = Math.max(widest, place.width);
    return place;
  });
  return { places, width: widest, height: Math.max(height, room.height) };
}

function widthIn(room: PageShape, ratio: number, fit: Fit): number {
  const whole = Math.min(room.width, room.height * ratio);
  if (fit === 'page') return whole;
  return fit === 'width' ? room.width : Math.max(whole, Math.min(room.width, READING_WIDTH));
}

/** The position of the first page that reaches below this height. */
function firstBelow({ places }: Sheet, y: number): number {
  let [from, to] = [0, places.length];
  while (from < to) {
    const middle = (from + to) >> 1;
    const place = places[middle];
    if (place !== undefined && place.top + place.height <= y) from = middle + 1;
    else to = middle;
  }
  return from;
}

/** The positions in view: from the first, up to the one after the last. */
export function rangeIn(sheet: Sheet, top: number, height: number): readonly [number, number] {
  const from = firstBelow(sheet, top);
  let to = from;
  while ((sheet.places[to]?.top ?? Infinity) < top + height) to++;
  return [from, to];
}

/** How much of a page is in view, in pixels. */
const seenOf = (place: Place, top: number, height: number) =>
  Math.min(place.top + place.height, top + height) - Math.max(place.top, top);

/** The page that fills most of the view. Undefined only without pages. */
export function mostSeen(
  sheet: Sheet,
  top: number,
  height: number,
  open: number,
): number | undefined {
  const [from, to] = rangeIn(sheet, top, height);
  let best: Place | undefined;
  for (const place of sheet.places.slice(from, to)) {
    const more = seenOf(place, top, height) - (best ? seenOf(best, top, height) : -Infinity);
    // Places are shares of others, which is no reason to change.
    if (more > 0.5 || (place.page === open && more > -0.5)) best = place;
  }
  return best?.page;
}

/** A height in a page, as a share of it. */
export interface PageSpot {
  readonly page: number;
  readonly share: number;
}

export function spotAt(sheet: Sheet, y: number): PageSpot | undefined {
  const place = sheet.places[firstBelow(sheet, y)] ?? sheet.places.at(-1);
  if (place === undefined) return undefined;
  const share = Math.min(1, Math.max(0, (y - place.top) / place.height));
  return { page: place.page, share };
}

/** Where that is now. Undefined for a page that is gone. */
export function topOf({ places }: Sheet, { page, share }: PageSpot): number | undefined {
  const place = places.find((one) => one.page === page);
  return place && place.top + place.height * share;
}

/** The longest side of a page picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;
/** Of all pictures together. Until S45 one page at that size took as many, once drawn and once kept. */
const ALL_PIXELS = 8_200_000;

/** The longest side that each of these pages may be drawn with, when all of them are in view. */
export function pictureSize(shapes: readonly PageShape[]): number {
  const share = shapes.reduce(
    (sum, { width, height }) => sum + Math.min(width, height) / Math.max(width, height),
    0,
  );
  return Math.floor(Math.min(MAX_PIXELS, Math.sqrt(ALL_PIXELS / Math.max(share, 0.01))));
}
