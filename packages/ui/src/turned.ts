import type { PageItem, PagesState, PageShape, Rotation } from './pages.ts';
import type { Box } from './placement.ts';

/**
 * Something on a page keeps the places it had when it was put there, on the page as it was turned then. So all that
 * works on it stays as it is, and only what is shown and what is saved goes through here
 * (docs/tools/edit-pdf.md, "Turned pages").
 */
export interface TurnedPage extends PageShape {
  /** Clockwise, on top of the rotation that the page has in the file. */
  readonly by: Rotation;
}

/** What is put on a page. Without `on`, the page was not turned. */
export interface OnPage {
  readonly on?: TurnedPage;
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** From one turn of a page to another, clockwise. */
export const turnBetween = (from: Rotation, to: Rotation): Rotation =>
  ((to - from + 360) % 360) as Rotation;

/** The page as it is seen, turned further by so much. */
export const turnShape = ({ width, height }: PageShape, by: Rotation): PageShape =>
  by % 180 === 0 ? { width, height } : { width: height, height: width };

/** A place on a page of this shape, once that page is turned further. */
export function turnSpot({ x, y }: Spot, by: Rotation, { width, height }: PageShape): Spot {
  switch (by) {
    case 0:
      return { x, y };
    case 90:
      return { x: height - y, y: x };
    case 180:
      return { x: width - x, y: height - y };
    case 270:
      return { x: y, y: width - x };
  }
}

export function turnBox(box: Box, by: Rotation, page: PageShape): Box {
  const [one, other] = [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y + box.height },
  ].map((corner) => turnSpot(corner, by, page)) as [Spot, Spot];
  const at = { x: Math.min(one.x, other.x), y: Math.min(one.y, other.y) };
  return { ...at, ...turnShape(box, by) };
}

/** A page of the document as it is seen now. */
export function seenPage(
  { items, shapes }: Pick<PagesState, 'items' | 'shapes'>,
  page: number,
): TurnedPage | undefined {
  const shape = shapes[page];
  if (shape === undefined) return undefined;
  const by = items.find((item: PageItem) => item.page === page)?.rotation ?? 0;
  return { by, ...turnShape(shape, by) };
}

/** For something new: nothing at all for a page as it is in the file. */
export const placedOn = (page: TurnedPage): OnPage => (page.by === 0 ? {} : { on: page });

/** The page as it was when this was put there. */
export const pageOf = ({ on }: OnPage, seen: TurnedPage): TurnedPage =>
  on ?? { by: 0, ...turnShape(seen, turnBetween(seen.by, 0)) };

/**
 * The page as it was turned when something was put there that is seen turned by so much. For a thing that goes to
 * another page, and stands there as it stood before.
 */
export function turnedFor(seen: TurnedPage, turn: Rotation): TurnedPage {
  const by = turnBetween(turn, seen.by);
  return { by, ...turnShape(seen, turnBetween(seen.by, by)) };
}

/** The same thing on another page, where it stands as it stood before. Its box is still that of the old one. */
export function onPage<Thing extends OnPage & { readonly page: number }>(
  thing: Thing,
  page: number,
  there: TurnedPage,
  turn: Rotation,
): Thing {
  const moved: Thing & { on?: TurnedPage } = { ...thing };
  delete moved.on;
  return { ...moved, ...placedOn(turnedFor(there, turn)), page };
}

/** Where something is seen now, and how far it is turned there. */
export function seenBox(
  thing: OnPage,
  box: Box,
  seen: TurnedPage,
): { readonly box: Box; readonly turn: Rotation } {
  const own = pageOf(thing, seen);
  const turn = turnBetween(own.by, seen.by);
  return { box: turnBox(box, turn, own), turn };
}

/** A box as it is seen now, on the page that the thing itself counts from. */
export const ownBox = (thing: OnPage, box: Box, seen: TurnedPage): Box =>
  turnBox(box, turnBetween(seen.by, pageOf(thing, seen).by), seen);

/** Where it goes in the file, whose pages are not turned yet when things are written on them. */
export function placeInFile(
  { on }: OnPage,
  at: Spot,
): { readonly at: readonly [x: number, y: number]; readonly rotation?: number } {
  if (on === undefined) return { at: [at.x, at.y] };
  const back = turnBetween(on.by, 0);
  const { x, y } = turnSpot(at, back, on);
  return { at: [x, y], rotation: back };
}
