import type { Box } from '../letter.ts';
import { around, type PageParts, type Shape } from './parts.ts';

/** A place on the page that becomes a picture, since Word cannot draw what stands there. */
export interface Drawing {
  readonly box: Box;
  /** On a shade that Word paints itself, and which would hide what lies behind the text. */
  readonly isOnShade: boolean;
  /** How many of the pictures were drawn before it, and so lie under it. */
  readonly picturesBefore: number;
}
export interface Drawn {
  readonly drawings: readonly Drawing[];
  /** Which of the shapes are in them, by number. They are no lines and no shades of the page any more. */
  readonly taken: ReadonlySet<number>;
}

/** In points. */
const THIN = 2.5;
const THIN_LINE = 6;
/** A box to tick. */
const BOX = { least: 5, most: 20, off: 1.5 };
/** The dot of a list. */
const DOT = { least: 1.5, most: 8, off: 1 };
/** A low shade without a letter is a thick line, and so is a slim one. Word draws both. */
const BAR = { high: 14, long: 8, slim: 6 };
/** Parts of one drawing stand so near to each other. */
const NEAR = 3;
const TOUCH = 1.5;
/** A shade this high with a few words on it, or with a picture, is a panel. A text is shaded by itself. */
const PANEL = 80;
/** A share of the page: such a shade is its paper. */
const PAPER = 0.5;
/** Of the area of a drawing, what its letters take at most. With more it is a text with something behind it. */
const LETTERS = 0.08;
/** The parts that only a picture shows reach over so much of a drawing, or its lines are none of its own. */
const SHARE = 0.25;
/** Of a picture, what a shape over it covers at least. A shadow is a good deal larger than its button. */
const UNDER = 0.35;
/** With more parts a page is a map, and with more drawings its smaller ones become one. */
const MOST = { parts: 3000, drawings: 60 };
/** In points: with less in both directions nobody misses it. */
const SEEN = 3;

const isWhite = (colour: string) =>
  [0, 2, 4].every((at) => Number.parseInt(colour.slice(at, at + 2), 16) > 250);
const areaOf = ([left, top, right, bottom]: Box) =>
  Math.max(0, right - left) * Math.max(0, bottom - top);
const touches = (one: Box, other: Box, by: number) =>
  one[0] <= other[2] + by &&
  other[0] <= one[2] + by &&
  one[1] <= other[3] + by &&
  other[1] <= one[3] + by;
const isInside = (inner: Box, outer: Box, by = 0) =>
  inner[0] >= outer[0] - by &&
  inner[1] >= outer[1] - by &&
  inner[2] <= outer[2] + by &&
  inner[3] <= outer[3] + by;

/** The letters of a page by their height, to count those in a box. */
class Letters {
  readonly #all: readonly { readonly x: number; readonly y: number; readonly area: number }[];

  constructor(letters: PageParts['letters']) {
    this.#all = letters
      .filter(({ text }) => text.trim() !== '')
      .map(({ left, right, top, bottom, size }) => ({
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        area: Math.abs((right - left) * Math.min(bottom - top, size)),
      }))
      .sort((one, other) => one.y - other.y);
  }

  *#in([left, top, right, bottom]: Box) {
    let [low, high] = [0, this.#all.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((this.#all[middle]?.y ?? 0) < top) low = middle + 1;
      else high = middle;
    }
    for (let at = low; at < this.#all.length; at++) {
      const one = this.#all[at];
      if (one === undefined || one.y > bottom) return;
      if (one.x >= left && one.x <= right) yield one;
    }
  }
  hasAny = (box: Box): boolean => this.#in(box).next().done !== true;
  shareOf(box: Box): number {
    let sum = 0;
    for (const { area } of this.#in(box)) sum += area;
    return sum / Math.max(areaOf(box), 1);
  }
}

type Kind =
  /** Only a picture shows it. */
  | 'free'
  /** A box to tick, which stands by itself. */
  | 'box'
  /** A line, a frame or a shade that Word can draw. It goes into a drawing around it. */
  | 'plain'
  | 'none';

/**
 * What a page shows that is no text, no straight line and no shade of a text: marks, charts, boxes to tick. The
 * lines and shades that belong to a chart go with it, those of a table stay (docs/tools/pdf-to-blocks.md,
 * "Drawings").
 */
export function drawingsOn({
  shapes = [],
  letters,
  pictures,
  width,
  height,
}: Pick<PageParts, 'shapes' | 'letters' | 'pictures' | 'width' | 'height'>): Drawn {
  const text = new Letters(letters);
  const page: Box = [0, 0, width, height];
  const kinds = kindsOf(shapes, text, pictures, page);
  const boxesOf = (kind: Kind) =>
    shapes.flatMap(({ box }, at) => (kinds[at] === kind && touches(box, page, 0) ? [box] : []));
  const free = boxesOf('free');
  const plain = boxesOf('plain');
  const parts = free.length > MOST.parts ? [around(free)] : joined(free, NEAR);
  const figures = parts.map((part) => figureOf(part, free, plain, text));
  let all = joined([...figures.map(({ box }) => box), ...boxesOf('box')], 0);
  for (let near = NEAR; all.length > MOST.drawings; near *= 2) all = joined(all, near);

  const wholes = figures.filter(({ isWhole }) => isWhole);
  const taken = new Set<number>();
  for (const [at, { box }] of shapes.entries()) {
    const kind = kinds[at];
    const isPart = () => wholes.some((whole) => isInside(box, whole.box, 0.1));
    if (kind === 'free' || kind === 'box' || (kind === 'plain' && isPart())) taken.add(at);
  }
  const shades = shapes.flatMap(({ box, colour, isLine }, at) =>
    isLine || taken.has(at) || isWhite(colour) || Math.min(box[2] - box[0], box[3] - box[1]) <= THIN
      ? []
      : [box],
  );
  return {
    taken,
    drawings: all.flatMap(([left, top, right, bottom]): Drawing[] => {
      const box: Box = [
        Math.max(0, left),
        Math.max(0, top),
        Math.min(width, right),
        Math.min(height, bottom),
      ];
      if (box[2] - box[0] < SEEN && box[3] - box[1] < SEEN) return [];
      const isOnShade = !text.hasAny(box) && shades.some((shade) => isInside(box, shade, NEAR));
      const picturesBefore = Math.min(
        ...shapes.flatMap((own, at) =>
          taken.has(at) && isInside(own.box, [left, top, right, bottom], 0.1)
            ? [own.picturesBefore]
            : [],
        ),
      );
      return [
        { box, isOnShade, picturesBefore: overCovered(picturesBefore, box, shapes, pictures) },
      ];
    }),
  };
}

/**
 * A drawing is one picture, and its shapes can lie under and over the pictures of the page. It stands over those
 * at its beginning that a shape of it covers, such as the shadow of a button.
 */
function overCovered(
  first: number,
  drawing: Box,
  shapes: readonly Shape[],
  pictures: PageParts['pictures'],
): number {
  let before = first;
  for (let at = first; at < pictures.length; at++) {
    const own = pictures[at]?.box;
    if (own === undefined || !touches(own, drawing, 0)) continue;
    const [x, y] = [(own[0] + own[2]) / 2, (own[1] + own[3]) / 2];
    const isCovered = shapes.some(
      ({ box, isLine, picturesBefore }) =>
        !isLine &&
        picturesBefore > at &&
        isInside([x, y, x, y], box, 0) &&
        isInside(box, drawing, 0.1) &&
        areaOf(box) > areaOf(own) * UNDER,
    );
    if (!isCovered) break;
    before = at + 1;
  }
  return before;
}

function kindsOf(
  shapes: readonly Shape[],
  text: Letters,
  pictures: PageParts['pictures'],
  page: Box,
): readonly Kind[] {
  const isLettered = shapes.map(
    ({ box, isLine, isRectangle }) => !isLine && isRectangle && text.hasAny(box),
  );
  const lines = shapes.filter(isStraight).map(({ box }) => box);
  // Nobody makes a table of so many shades.
  const mayBeCell = shapes.length <= MOST.parts;
  // From a cell with a text to the empty ones beside it, and on to those below them.
  const lettered = shapes.filter((_, at) => isLettered[at]).map(({ box }) => box);
  const isEmptyOne = ({ colour, isLine, isRectangle }: Shape) =>
    !isLine && isRectangle && !isWhite(colour);
  let empty = shapes.filter((shape, at) => isLettered[at] !== true && isEmptyOne(shape));
  for (let next = mayBeCell ? lettered : []; next.length > 0 && empty.length > 0;) {
    const near = next;
    const found = new Set(empty.filter(({ box }) => isBesideCell(box, near)));
    empty = empty.filter((shape) => !found.has(shape));
    next = [...found].map(({ box }) => box);
    lettered.push(...next);
  }
  const isPanel = (box: Box) => {
    if (box[3] - box[1] < PANEL) return false;
    return (
      text.shareOf(box) < LETTERS || pictures.some((picture) => isInside(picture.box, box, TOUCH))
    );
  };
  return shapes.map((shape, at): Kind => {
    const { box, colour, isLine, isRectangle, picturesBefore } = shape;
    const [wide, high] = [box[2] - box[0], box[3] - box[1]];
    const isEven = Math.abs(wide - high) < BOX.off;
    if (pictures.slice(picturesBefore).some((picture) => isInside(box, picture.box, 1)))
      return 'none';
    if (isStraight(shape)) return 'plain';
    if (isLine && isRectangle)
      return isEven && wide >= BOX.least && wide <= BOX.most ? 'box' : 'plain';
    const isDot =
      wide > DOT.least &&
      wide < DOT.most &&
      Math.abs(wide - high) < DOT.off &&
      !(isLine && isRectangle);
    if (isDot) return 'plain';
    if (!isRectangle) return !isLine && isWhite(colour) ? 'plain' : 'free';
    if (isWhite(colour)) return 'plain';
    if (areaOf(box) > areaOf(page) * PAPER) return 'free';
    const isTable = () => mayBeCell && isCell(box, lettered, lines);
    if (isLettered[at] === true) return isPanel(box) && !isTable() ? 'free' : 'plain';
    if (wide <= BAR.slim || (high <= BAR.high && wide >= Math.max(high * BAR.long, 30)))
      return 'plain';
    return isTable() ? 'plain' : 'free';
  });
}

const isStraight = ({ box: [left, top, right, bottom], isLine }: Shape) =>
  Math.min(right - left, bottom - top) <= (isLine ? THIN_LINE : THIN);

/** As high as a cell at its side, or as wide as one that it touches from above or below. */
function isBesideCell(box: Box, cells: readonly Box[]): boolean {
  const isSame = (side: 0 | 1 | 2 | 3, other: Box) => Math.abs(box[side] - other[side]) < TOUCH;
  // The same shade can be drawn twice.
  const isApart = (side: 0 | 1, other: Box) =>
    other[side] > box[side === 0 ? 2 : 3] - TOUCH || other[side === 0 ? 2 : 3] < box[side] + TOUCH;
  return cells.some(
    (other) =>
      (isSame(1, other) && isSame(3, other) && isApart(0, other)) ||
      (isSame(0, other) && isSame(2, other) && isApart(1, other) && touches(box, other, NEAR)),
  );
}

/** An empty cell of a table: beside another one, or between lines. */
function isCell(box: Box, cells: readonly Box[], lines: readonly Box[]): boolean {
  if (isBesideCell(box, cells)) return true;
  const near = lines.filter((line) => touches(box, line, TOUCH));
  const sides = [0, 1, 2, 3].filter((side) => {
    const isAcross = side % 2 === 1;
    const place = box[side] ?? 0;
    return near.some((line) => {
      const [low, high] = isAcross ? [line[1], line[3]] : [line[0], line[2]];
      const [from, to] = isAcross ? [line[0], line[2]] : [line[1], line[3]];
      const [start, end] = isAcross ? [box[0], box[2]] : [box[1], box[3]];
      return (
        Math.abs((low + high) / 2 - place) < TOUCH + (high - low) / 2 &&
        from < start + TOUCH &&
        to > end - TOUCH
      );
    });
  });
  return sides.length >= 2;
}

interface Figure {
  readonly box: Box;
  /** Then the lines and shades in it are of the drawing. */
  readonly isWhole: boolean;
}

/**
 * The whole of a drawing: with the lines and shades that touch it, and those that touch them, unless that
 * leads into a table, into a text, or along a line far away from it.
 */
function figureOf(part: Box, free: readonly Box[], plain: readonly Box[], text: Letters): Figure {
  let whole = part;
  let rest = plain;
  for (;;) {
    const from = whole;
    const next: Box[] = [];
    for (const box of rest)
      if (touches(box, from, TOUCH)) whole = around([whole, box]);
      else next.push(box);
    if (next.length === rest.length) break;
    rest = next;
  }
  const own = around(free.filter((box) => isInside(box, whole)));
  if (areaOf(own) > areaOf(whole) * SHARE && isFigure(whole, plain, text))
    return { box: whole, isWhole: true };
  return { box: part, isWhole: isFigure(part, plain, text) };
}

/** Whether what is in the box is a drawing with a few words, and neither a text nor a table. */
function isFigure(box: Box, plain: readonly Box[], text: Letters): boolean {
  if (text.shareOf(box) > LETTERS) return false;
  const [wide, high] = [box[2] - box[0], box[3] - box[1]];
  const own = plain.filter((line) => isInside(line, box, 0.1));
  const count = (isAcross: boolean) => {
    const places = own.flatMap(([left, top, right, bottom]) =>
      isAcross
        ? right - left > wide * 0.6
          ? [top, bottom]
          : []
        : bottom - top > high * 0.6
          ? [left, right]
          : [],
    );
    places.sort((a, b) => a - b);
    return places.filter((place, at) => at === 0 || place - (places[at - 1] ?? 0) > NEAR).length;
  };
  return count(true) < 3 || count(false) < 3;
}

/** Boxes that stand so near to each other are one, until none do. */
function joined(boxes: readonly Box[], by: number): Box[] {
  const out: Box[] = [];
  for (const box of boxes) {
    let own = box;
    for (;;) {
      const at = out.findIndex((other) => touches(own, other, by));
      const other = out[at];
      if (other === undefined) break;
      out.splice(at, 1);
      own = around([own, other]);
    }
    out.push(own);
  }
  return out;
}
