/** In pixels, from the upper left corner of the view of the pages. */
export interface Place {
  readonly left: number;
  readonly top: number;
}
interface Rect extends Place {
  readonly right: number;
  readonly bottom: number;
}
interface Size {
  readonly width: number;
  readonly height: number;
}

/** In pixels, between the bar and the words or the edge of the view. */
const GAP = 8;

/**
 * Where a bar stands that belongs to selected words: near their end, and over none of them. Gets the words that
 * are in view.
 */
export function placeBar(
  words: readonly Rect[],
  { width, height }: Size,
  room: Size,
  { space = 0, atEdge = false }: { readonly space?: number; readonly atEdge?: boolean } = {},
): Place | undefined {
  const [first, last] = [words[0], words.at(-1)];
  if (first === undefined || last === undefined) return undefined;
  const within = (at: number, length: number, whole: number) =>
    Math.max(GAP, Math.min(at, whole - length - GAP));
  const under = ({ left, right }: Rect) =>
    within((left + right) / 2 - width / 2, width, room.width);
  const middle = Math.max(0, (room.width - width) / 2);
  const [top, bottom] = [
    Math.min(...words.map((word) => word.top)),
    Math.max(...words.map((word) => word.bottom)),
  ];
  const low = { left: middle, top: room.height - height - GAP };
  const places = [
    ...(atEdge
      ? []
      : [
          { left: under(last), top: last.bottom + GAP },
          // Beside another column with selected words.
          { left: within(last.left, width, room.width), top: last.bottom + GAP },
          { left: under(first), top: first.top - height - GAP },
          { left: under(last), top: bottom + GAP },
          { left: under(first), top: top - height - GAP },
        ]),
    low,
    { left: middle, top: GAP },
  ];
  const isFree = (place: Place) =>
    place.top >= 0 &&
    place.top + height <= room.height &&
    !words.some(
      (word) =>
        place.left < word.right &&
        place.left + width > word.left &&
        place.top < word.bottom + space &&
        place.top + height > word.top - space,
    );
  return places.find(isFree) ?? low;
}
