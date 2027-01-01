import type { Stroke } from '../stamp/index.ts';

/** Shapes that are drawn on a page. The screen and the file draw them from here, so they look alike. */
export type Spot = readonly [x: number, y: number];
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
/** Points count from the top left corner of the page, or of the box around it. */
export interface Way extends Pick<Stroke, 'start' | 'curves'> {
  readonly isClosed?: boolean;
}

/**
 * How thick a line can be, in points. The small letters of a text of 9 points are higher than the thickest,
 * so that a line through a word leaves it readable, and nobody takes it for a way to cover something.
 */
export const LINES = { thin: 1, medium: 2, thick: 4 } as const;
export type LineName = keyof typeof LINES;
export const MAX_LINE = LINES.thick;

/**
 * What a box or an oval can be filled with. As light as a highlighter, and seen through, so that what lies
 * below stays readable. No other fill can be saved.
 */
export const FILLS = {
  yellow: [1, 0.85, 0],
  green: [0.55, 0.95, 0.5],
  blue: [0.5, 0.8, 1],
  pink: [1, 0.65, 0.8],
} as const;
export type Fill = keyof typeof FILLS;
export const FILL_OPACITY = 0.4;

/**
 * What words are highlighted with: the same colours, as light as on paper. They are seen through like ink, so
 * they need no opacity, and a program that draws one again from its colour gets the same.
 */
export const HIGHLIGHTS = {
  yellow: [1, 0.9, 0.3],
  green: [0.69, 0.96, 0.65],
  blue: [0.65, 0.86, 1],
  pink: [1, 0.76, 0.86],
} as const satisfies Record<Fill, readonly number[]>;

/** The sides of the sign for a note, in points. */
export const NOTE_SIZE = 20;

/** A line of words that is marked, and how it is turned: in degrees clockwise, in which direction it is read. */
export interface WordArea extends Area {
  readonly turn?: number;
}
/** What lies along words: colour behind them, a line under them, or one through them. */
export type WordMark = 'highlight' | 'underline' | 'strike';

/** How far down in its words a line lies, as a share of their height. */
const LINE_AT = { underline: 0.94, strike: 0.58 } as const;
/** As a share of the height of the words, in points at least, and at most: the word stays readable. */
const [WORD_LINE, LEAST_WORD_LINE, MOST_WORD_LINE] = [0.06, 0.5, 2];

const quarterOf = ({ turn = 0 }: WordArea) => ((Math.round(turn / 90) % 4) + 4) % 4;

/** The corners as the words are read: upper left, upper right, lower left, lower right. */
export function cornersOf(area: WordArea): readonly [Spot, Spot, Spot, Spot] {
  const [left, top, right, bottom] = [area.x, area.y, area.x + area.width, area.y + area.height];
  const [a, b, c, d] = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ] as const;
  switch (quarterOf(area)) {
    case 1:
      return [b, c, a, d];
    case 2:
      return [c, d, b, a];
    case 3:
      return [d, a, c, b];
    default:
      return [a, b, d, c];
  }
}

/** The line that belongs to words, and how thick it is. The screen and the file have it from here. */
export function wordLine(
  area: WordArea,
  mark: Exclude<WordMark, 'highlight'>,
): { readonly way: Way; readonly line: number } {
  const [upperLeft, upperRight, lowerLeft, lowerRight] = cornersOf(area);
  const down = (from: Spot, to: Spot): Spot => [
    from[0] + (to[0] - from[0]) * LINE_AT[mark],
    from[1] + (to[1] - from[1]) * LINE_AT[mark],
  ];
  const high = quarterOf(area) % 2 === 0 ? area.height : area.width;
  return {
    way: straight([down(upperLeft, lowerLeft), down(upperRight, lowerRight)]),
    line: Math.min(Math.max(high * WORD_LINE, LEAST_WORD_LINE), MOST_WORD_LINE),
  };
}

const straight = (points: readonly Spot[], isClosed = false): Way => {
  const [start = [0, 0], ...others] = points;
  return {
    start,
    curves: others.map((to, at) => [...(points[at] ?? start), ...to, ...to] as const),
    ...(isClosed ? { isClosed } : {}),
  };
};

export const boxWay = ({ x, y, width, height }: Area): Way =>
  straight(
    [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ],
    true,
  );

export function ovalWay({ x, y, width, height }: Area): Way {
  const [across, down] = [width / 2, height / 2];
  const at = (right: number, below: number) =>
    [x + across + across * right, y + down + down * below] as const;
  // How far the points that pull a quarter of a circle are from its ends.
  const pull = 0.5523;
  return {
    start: at(1, 0),
    curves: [
      [...at(1, pull), ...at(pull, 1), ...at(0, 1)],
      [...at(-pull, 1), ...at(-1, pull), ...at(-1, 0)],
      [...at(-1, -pull), ...at(-pull, -1), ...at(0, -1)],
      [...at(pull, -1), ...at(1, -pull), ...at(1, 0)],
    ],
    isClosed: true,
  };
}

/** Of the tip, from the end of the line back to the ends of its two sides. */
const tipLength = (line: number) => 6 + 3.5 * line;
const TIP_ANGLE = Math.PI / 7;
/** How far a tip reaches to each side of its line. */
export const tipReach = (line: number): number => tipLength(line) * Math.sin(TIP_ANGLE);

/** A line, and the tip at its end if it is an arrow. */
export function lineWays(from: Spot, to: Spot, line: number, isArrow: boolean): readonly Way[] {
  const shaft = straight([from, to]);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (!isArrow || length === 0) return [shaft];
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const side = (by: number): Spot => {
    const [along, back] = [angle + Math.PI + by, Math.min(tipLength(line), length)];
    return [to[0] + back * Math.cos(along), to[1] + back * Math.sin(along)];
  };
  return [shaft, straight([side(TIP_ANGLE), to, side(-TIP_ANGLE)])];
}

/** A speech bubble with lines of text, in a square with sides of NOTE_SIZE. The first one is filled. */
export const noteWays: readonly Way[] = [
  straight(
    [
      [2, 2.5],
      [18, 2.5],
      [18, 14],
      [9.5, 14],
      [5, 18],
      [5, 14],
      [2, 14],
    ],
    true,
  ),
  straight([
    [5, 6.5],
    [15, 6.5],
  ]),
  straight([
    [5, 10],
    [12, 10],
  ]),
];
export const NOTE_LINE = 1.4;

/** The box around ways, without the thickness of their lines. */
export function areaOf(ways: readonly Way[]): Area {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x: number, y: number) => {
    [left, top] = [Math.min(left, x), Math.min(top, y)];
    [right, bottom] = [Math.max(right, x), Math.max(bottom, y)];
  };
  for (const { start, curves } of ways) {
    add(...start);
    // A curve never leaves the shape between its four points.
    for (const [a, b, c, d, x, y] of curves) {
      add(a, b);
      add(c, d);
      add(x, y);
    }
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}
