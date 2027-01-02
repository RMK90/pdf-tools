/** Where something stands that belongs to something else. All in pixels from the corner of the window. */
export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
export interface Size {
  readonly width: number;
  readonly height: number;
}
export interface Spot {
  readonly left: number;
  readonly top: number;
  readonly side: 'above' | 'below' | 'over';
}

export interface Wish {
  /** Between the two. */
  readonly gap: number;
  /** Kept free at every edge of the room. */
  readonly edge: number;
  readonly side: 'above' | 'below';
  /** Which edges meet, along the line of text. */
  readonly align: 'start' | 'middle' | 'end';
  readonly isRtl: boolean;
}

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, most));

/**
 * Beside something: on the side that is wished for, on the other one where there is no room, and never out of the
 * room. Where neither side has room, over the lower part of what is seen of it.
 */
export function placeBeside(
  box: Rect,
  { width, height }: Size,
  room: Rect,
  { gap, edge, side, align, isRtl }: Wish,
): Spot {
  const atLeft = align === 'middle' ? undefined : (align === 'start') !== isRtl;
  const wished =
    atLeft === undefined
      ? (box.left + box.right - width) / 2
      : atLeft
        ? box.left
        : box.right - width;
  const left = between(
    wished,
    room.left + edge,
    Math.max(room.left + edge, room.right - edge - width),
  );
  const tops = { above: box.top - gap - height, below: box.bottom + gap };
  const fits = (top: number) => top >= room.top + edge && top + height <= room.bottom - edge;
  for (const one of [side, side === 'above' ? 'below' : 'above'] as const)
    if (fits(tops[one])) return { left, top: tops[one], side: one };
  return { left, top: Math.max(room.top + edge, room.bottom - edge - height), side: 'over' };
}

/** Whether anything of a box is in the room. */
export const isInRoom = (box: Rect, room: Rect): boolean =>
  box.right > room.left && box.left < room.right && box.bottom > room.top && box.top < room.bottom;

/**
 * Which of several things in a row are shown where the row is narrower than they are. The last ones go first, and
 * those that are kept never go. What goes makes room for the button that holds it.
 */
export function shownIn(
  widths: readonly number[],
  kept: readonly boolean[],
  { room, gap, more }: { readonly room: number; readonly gap: number; readonly more: number },
): readonly boolean[] {
  const shown = widths.map(() => true);
  const taken = () =>
    widths.reduce((sum, width, at) => (shown[at] === true ? sum + width + gap : sum), 0) - gap;
  if (taken() <= room) return shown;
  for (let at = widths.length - 1; at >= 0; at--) {
    if (taken() + gap + more <= room) break;
    if (kept[at] !== true) shown[at] = false;
  }
  return shown;
}

/** Of a window whose lower part a phone's keyboard covers, how much that is. */
export function keyboardHeight(
  windowHeight: number,
  seen: { readonly height: number; readonly offsetTop: number; readonly scale: number } | undefined,
): number {
  // A page that is zoomed with two fingers shows less of itself too, and there is no keyboard.
  if (seen === undefined || Math.abs(seen.scale - 1) > 0.01) return 0;
  const covered = windowHeight - seen.height - seen.offsetTop;
  // The bar of a browser comes and goes, and is no keyboard.
  return covered > 100 ? Math.round(covered) : 0;
}
