import type { Box } from '../letter.ts';
import {
  around,
  isPicture,
  isTag,
  mostCommon,
  type LetterLook,
  type PageParts,
  type PlacedDrawing,
  type PlacedPicture,
  type Shape,
  type StyledLetter,
  type Tag,
  type TagChild,
} from './parts.ts';

/**
 * A page made ready for its layout: every letter says how it looks, also whether a line is drawn under it, and
 * a page whose text runs up or down is turned, so that it is a page like any other from here on.
 */
export function forLayout(parts: PageParts): PageParts {
  const level = levelled(parts);
  return { ...level, ...withUnderlines(level) };
}

/** Text that runs up or down on most of a page makes a page that lies on its side. */
function levelled(parts: PageParts): PageParts {
  const turn = mostCommon(parts.letters.map((letter) => letter.turn)) ?? 0;
  const quarters = (((turn / 90) % 4) + 4) % 4;
  if (quarters === 0 || !Number.isInteger(quarters)) return parts;
  const { width, height } = parts;
  const [cos, sin] = [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ][quarters] as [number, number];
  // The same turn as that of the letters, whose places are given on the page turned back.
  const corners = around(
    [0, width].flatMap((x) =>
      [0, height].map((y): Box => {
        const [a, b] = [x * cos - y * sin, x * sin + y * cos];
        return [a, b, a, b];
      }),
    ),
  );
  const [left, top] = corners;
  const turned = (box: Box): Box => {
    const [one, other] = [
      [box[0], box[1]],
      [box[2], box[3]],
    ].map(([x = 0, y = 0]) => [x * cos - y * sin - left, x * sin + y * cos - top] as const);
    if (one === undefined || other === undefined) return box;
    return around([
      [one[0], one[1], one[0], one[1]],
      [other[0], other[1], other[0], other[1]],
    ]);
  };
  // The picture itself stands as it did: against the letters it is turned back.
  const back = (360 - quarters * 90) as 90 | 180 | 270;
  const picture = (own: PlacedPicture): PlacedPicture => ({
    ...own,
    box: turned(own.box),
    turn: back,
  });
  const tag = (own: Tag): Tag => ({
    ...own,
    children: own.children.map((child): TagChild =>
      isTag(child) ? tag(child) : isPicture(child) ? picture(child) : turned(child),
    ),
  });
  return {
    ...parts,
    width: corners[2] - corners[0],
    height: corners[3] - corners[1],
    letters: parts.letters.map((letter): StyledLetter => {
      if (letter.turn !== turn) return { ...letter, turn: letter.turn - turn };
      return {
        ...letter,
        turn: 0,
        left: letter.left - left,
        right: letter.right - left,
        top: letter.top - top,
        bottom: letter.bottom - top,
        baseline: letter.baseline - top,
      };
    }),
    rules: parts.rules.map(turned),
    dots: parts.dots.map(turned),
    pictures: parts.pictures.map(picture),
    ...(parts.drawings === undefined
      ? {}
      : {
          drawings: parts.drawings.map((own): PlacedDrawing => ({ ...own, ...picture(own) })),
        }),
    ...(parts.tags === undefined ? {} : { tags: tag(parts.tags) }),
    ...(parts.shapes === undefined
      ? {}
      : { shapes: parts.shapes.map((shape): Shape => ({ ...shape, box: turned(shape.box) })) }),
  };
}

/** Shares of the size of the letters: how far below them a line stands, and how far it can reach out. */
const UNDER = [-0.05, 0.3] as const;
const OUT = 0.5;
/** In points. */
const THIN = 2.5;

/** The lines under words become a look of their letters, and are no lines of the page any more. */
function withUnderlines({ letters, shapes = [] }: PageParts): {
  readonly letters: StyledLetter[];
  readonly shapes: readonly Shape[];
} {
  const upright = shapes.filter(
    ({ box: [left, top, right, bottom] }) => right - left <= THIN * 2 && bottom - top > THIN * 2,
  );
  const isPartOfNet = ([left, top, right, bottom]: Box) =>
    upright.some(
      ({ box }) =>
        box[0] < right + 1 && box[2] > left - 1 && box[1] < bottom + 1 && box[3] > top - 1,
    );
  const gone = new Set<Shape>();
  const byLine = new Map<number, number[]>();
  for (const [at, { baseline, turn }] of letters.entries()) {
    if (turn !== 0) continue;
    const key = Math.round(baseline);
    const same = byLine.get(key);
    if (same === undefined) byLine.set(key, [at]);
    else same.push(at);
  }
  const under = new Set<number>();
  for (const shape of shapes) {
    const { box } = shape;
    const [left, top, right, bottom] = box;
    const y = (top + bottom) / 2;
    if (bottom - top > THIN * 2 || right - left < 3) continue;
    const own: number[] = [];
    // The largest letters worth a line stand no further above it than this.
    for (let key = Math.floor(y) - 12; key <= Math.ceil(y) + 1; key++)
      for (const at of byLine.get(key) ?? []) {
        const { baseline, size, left: from, right: to } = letters[at] as StyledLetter;
        const far = (y - baseline) / size;
        const middle = (from + to) / 2;
        if (far > UNDER[0] && far < UNDER[1] && middle > left && middle < right) own.push(at);
      }
    const inked = own
      .map((at) => letters[at] as StyledLetter)
      .filter(({ text }) => text.trim() !== '');
    if (inked.length === 0) continue;
    const size = Math.max(...inked.map((one) => one.size));
    const [from, to] = [
      Math.min(...inked.map((one) => one.left)),
      Math.max(...inked.map((one) => one.right)),
    ];
    // The line of a table is longer than its words.
    if (from - left >= size * OUT || right - to >= size * OUT || isPartOfNet(box)) continue;
    gone.add(shape);
    for (const at of own) under.add(at);
  }
  const underlined = new Map<number | undefined, LetterLook>();
  const looked = letters.map((letter, at) => {
    const look = letter.look ?? PLAIN;
    if (!under.has(at)) return letter.look === undefined ? { ...letter, look } : letter;
    const own = underlined.get(look.font) ?? { ...look, isUnderlined: true };
    underlined.set(look.font, own);
    return { ...letter, look: own };
  });
  return { letters: looked, shapes: shapes.filter((shape) => !gone.has(shape)) };
}
const PLAIN: LetterLook = {};
