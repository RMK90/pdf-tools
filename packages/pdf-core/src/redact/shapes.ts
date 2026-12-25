import { edited, numberOf, readOperators, type Edit } from './content.ts';

/** Left, bottom, right and top, in the units of the page. */
export type Area = readonly [number, number, number, number];
export type Six = readonly [number, number, number, number, number, number];
export const IDENTITY: Six = [1, 0, 0, 1, 0, 0];

/** First "one", then "other", as the operator "cm" puts a new matrix before the current one. */
export const joined = (one: Six, other: Six): Six => [
  one[0] * other[0] + one[1] * other[2],
  one[0] * other[1] + one[1] * other[3],
  one[2] * other[0] + one[3] * other[2],
  one[2] * other[1] + one[3] * other[3],
  one[4] * other[0] + one[5] * other[2] + other[4],
  one[4] * other[1] + one[5] * other[3] + other[5],
];

const inverse = ([a, b, c, d, e, f]: Six): Six | undefined => {
  const size = a * d - b * c;
  if (Math.abs(size) < 1e-9) return undefined;
  return [d / size, -b / size, -c / size, a / size, (c * f - d * e) / size, (b * e - a * f) / size];
};

/** The upright rectangle around an area that was moved, turned or scaled. */
export function areaIn([x0, y0, x1, y1]: Area, [a, b, c, d, e, f]: Six): Area {
  const corners = [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    [x1, y1],
  ] as const;
  const xs = corners.map(([x, y]) => a * x + c * y + e);
  const ys = corners.map(([x, y]) => b * x + d * y + f);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export const meet = (one: Area, other: Area) =>
  Math.min(one[2], other[2]) >= Math.max(one[0], other[0]) &&
  Math.min(one[3], other[3]) >= Math.max(one[1], other[1]);

/** The engine takes out what touches a box. This much room keeps a piece. */
const ROOM = 0.1;
/** Pieces reach under one another by this much, so that no light shows between them. */
const OVERLAP = 0.3;
/** Shapes of more rectangles are drawings, which the engine takes out as a whole. */
const MOST_RECTANGLES = 200;

type Point = readonly [number, number];
interface Path {
  readonly start: number;
  /** One for each part, closed or not. */
  readonly parts: { points: Point[]; isClosed: boolean }[];
  isPlain: boolean;
}
interface State {
  readonly matrix: Six;
  readonly lineWidth: number;
  /** Whether shapes or lines are painted with a pattern, which can hold words. */
  readonly hasPattern: Readonly<Record<'fill' | 'stroke', boolean>>;
}

const FILLS = new Set(['f', 'F', 'f*', 'B', 'B*', 'b', 'b*']);
const STROKES = new Set(['S', 's', 'B', 'B*', 'b', 'b*']);
const CLOSES = new Set(['s', 'b', 'b*']);
const COLOURS: Readonly<Record<string, 'fill' | 'stroke'>> = Object.fromEntries([
  ...['g', 'rg', 'k', 'cs', 'sc', 'scn'].map((name) => [name, 'fill'] as const),
  ...['G', 'RG', 'K', 'CS', 'SC', 'SCN'].map((name) => [name, 'stroke'] as const),
]);

/**
 * Cuts upright rectangles and lines around the areas. The engine takes out whatever a box touches as a
 * whole, and with it the background of a page, the frame around it, or a dark bar under white words.
 * Everything else is left for the engine.
 */
export function cutShapes(content: Uint8Array, areas: readonly Area[]): Uint8Array {
  const edits: Edit[] = [];
  const saved: State[] = [];
  let state: State = {
    matrix: IDENTITY,
    lineWidth: 1,
    hasPattern: { fill: false, stroke: false },
  };
  let path: Path | undefined;
  let isLimit = false;
  readOperators(content, (operator, operands, start, end) => {
    const values = () => operands.map((token) => numberOf(content, token));
    const point = () => {
      const [x = 0, y = 0] = values();
      return [x, y] as const;
    };
    const last = path?.parts.at(-1);
    switch (operator) {
      case 'q':
        saved.push(state);
        return;
      case 'Q':
        state = saved.pop() ?? state;
        return;
      case 'cm': {
        const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = values();
        state = { ...state, matrix: joined([a, b, c, d, e, f], state.matrix) };
        return;
      }
      case 'w':
        state = { ...state, lineWidth: point()[0] };
        return;
      case 're': {
        const [x = 0, y = 0, width = 0, height = 0] = values();
        path ??= { start, parts: [], isPlain: true };
        const [right, top] = [x + width, y + height];
        const points: Point[] = [
          [x, y],
          [right, y],
          [right, top],
          [x, top],
        ];
        path.parts.push({ points, isClosed: true });
        return;
      }
      case 'm':
        path ??= { start, parts: [], isPlain: true };
        path.parts.push({ points: [point()], isClosed: false });
        return;
      case 'l':
        if (path === undefined) return;
        if (last === undefined || last.isClosed) path.isPlain = false;
        else last.points.push(point());
        return;
      case 'h':
        if (last !== undefined) last.isClosed = true;
        return;
      case 'c':
      case 'v':
      case 'y':
        if (path !== undefined) path.isPlain = false;
        return;
      case 'W':
      case 'W*':
        isLimit = true;
        return;
    }
    const colour = COLOURS[operator];
    if (colour !== undefined) {
      const isPattern = operands.at(-1)?.kind === 'name' && operator.toLowerCase() === 'scn';
      state = { ...state, hasPattern: { ...state.hasPattern, [colour]: isPattern } };
      return;
    }
    const isFill = FILLS.has(operator);
    const isStroke = STROKES.has(operator);
    if (!isFill && !isStroke && operator !== 'n') return;
    const { fill, stroke } = state.hasPattern;
    const isPattern = (isFill && fill) || (isStroke && stroke);
    if (path !== undefined && path.isPlain && !isLimit && !isPattern && operator !== 'n') {
      if (CLOSES.has(operator)) for (const part of path.parts) part.isClosed = true;
      const text = piecesOf(path, state, areas, {
        fill: isFill ? (operator.endsWith('*') ? 'even-odd' : 'winding') : undefined,
        isStroke,
      });
      if (text !== undefined) edits.push({ start: path.start, end, text });
    }
    path = undefined;
    isLimit = false;
  });
  return edits.length === 0 ? content : edited(content, edits);
}

interface Paint {
  readonly fill: 'winding' | 'even-odd' | undefined;
  readonly isStroke: boolean;
}

/** Undefined when the path is not touched, or not made of upright rectangles and lines. */
function piecesOf(
  { parts }: Path,
  { matrix, lineWidth }: State,
  areas: readonly Area[],
  { fill, isStroke }: Paint,
): string | undefined {
  const [a, b, c, d] = matrix;
  const isUpright = (b === 0 && c === 0) || (a === 0 && d === 0);
  const back = inverse(matrix);
  if (!isUpright || back === undefined || parts.length > MOST_RECTANGLES) return undefined;
  const all = parts.flatMap(({ points }) => points);
  if (all.length === 0) return undefined;
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  const half = isStroke ? lineWidth / 2 : 0;
  const around: Area = [
    Math.min(...xs) - half,
    Math.min(...ys) - half,
    Math.max(...xs) + half,
    Math.max(...ys) + half,
  ];
  // In the units of the path.
  const scale = Math.hypot(back[0], back[1]);
  const near = areas
    .map((area) => grown(areaIn(area, back), ROOM * scale))
    .filter((area) => meet(area, around));
  if (near.length === 0) return undefined;

  const pieces: string[] = [];
  if (fill !== undefined) {
    const rectangles = parts.map(({ points }) => rectangleOf(points));
    if (rectangles.some((one) => one === undefined)) return undefined;
    const filled = filledPieces(rectangles as Turned[], near, fill, OVERLAP * scale);
    pieces.push(...filled.map((sides) => `${sides.map(written).join(' ')} re f`));
  }
  if (isStroke) {
    const wide = near.map((area) => grown(area, half));
    for (const part of parts) {
      const lines = linesOf(part);
      if (lines === undefined) return undefined;
      const reach = part.isClosed ? half : 0;
      pieces.push(...lines.flatMap((line) => leftOf(line, wide, reach)));
    }
  }
  return `${pieces.join(' ')} `;
}

const grown = ([x0, y0, x1, y1]: Area, by: number): Area => [x0 - by, y0 - by, x1 + by, y1 + by];

/** Without an exponent, which a PDF does not know. */
const written = (value: number) => String(Number(value.toFixed(6)));

/** An area, and which way round it was drawn. */
interface Turned {
  readonly area: Area;
  readonly way: 1 | -1;
}

function rectangleOf(points: readonly Point[]): Turned | undefined {
  const [p, q, r, s, again] = points;
  if (p === undefined || q === undefined || r === undefined || s === undefined) return undefined;
  if (points.length > 5) return undefined;
  if (again !== undefined && (again[0] !== p[0] || again[1] !== p[1])) return undefined;
  const isFlatFirst = p[1] === q[1] && q[0] === r[0] && r[1] === s[1] && s[0] === p[0];
  const isSteepFirst = p[0] === q[0] && q[1] === r[1] && r[0] === s[0] && s[1] === p[1];
  if (!isFlatFirst && !isSteepFirst) return undefined;
  const turn = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]);
  const area: Area = [
    Math.min(p[0], r[0]),
    Math.min(p[1], r[1]),
    Math.max(p[0], r[0]),
    Math.max(p[1], r[1]),
  ];
  return { area, way: turn < 0 ? -1 : 1 };
}

/** What stays filled, as rectangles: x, y, width and height. */
function filledPieces(
  rectangles: readonly Turned[],
  holes: readonly Area[],
  rule: 'winding' | 'even-odd',
  overlap: number,
): (readonly [number, number, number, number])[] {
  const all = [...rectangles.map(({ area }) => area), ...holes];
  const steps = (at: 0 | 1) =>
    [...new Set(all.flatMap((area) => [area[at], area[at + 2] ?? 0]))].sort((x, y) => x - y);
  const [xs, ys] = [steps(0), steps(1)];
  const has = ([x0, y0, x1, y1]: Area, x: number, y: number) =>
    x > x0 && x < x1 && y > y0 && y < y1;
  const isFilled = (column: number, row: number) => {
    const x = ((xs[column] ?? 0) + (xs[column + 1] ?? 0)) / 2;
    const y = ((ys[row] ?? 0) + (ys[row + 1] ?? 0)) / 2;
    if (holes.some((hole) => has(hole, x, y))) return false;
    const over = rectangles.filter(({ area }) => has(area, x, y));
    if (rule === 'even-odd') return over.length % 2 === 1;
    return over.reduce((sum, { way }) => sum + way, 0) !== 0;
  };
  // Runs in each row, joined with the same run in the rows before.
  let open: { from: number; to: number; row: number }[] = [];
  const pieces: (readonly [number, number, number, number])[] = [];
  const close = ({ from, to, row }: (typeof open)[number], end: number, isOpenAbove: boolean) => {
    const [x, y] = [xs[from] ?? 0, ys[row] ?? 0];
    const top = (ys[end] ?? 0) + (isOpenAbove ? overlap : 0);
    pieces.push([x, y, (xs[to] ?? 0) - x, top - y]);
  };
  for (let row = 0; row < ys.length; row++) {
    const runs: typeof open = [];
    for (let column = 0; row < ys.length - 1 && column < xs.length - 1; column++) {
      if (!isFilled(column, row)) continue;
      const from = column;
      while (column + 1 < xs.length - 1 && isFilled(column + 1, row)) column++;
      runs.push({ from, to: column + 1, row });
    }
    open = [
      ...open.filter((run) => {
        if (runs.some(({ from, to }) => from === run.from && to === run.to)) return true;
        close(
          run,
          row,
          runs.some(({ from, to }) => from <= run.from && to >= run.to),
        );
        return false;
      }),
      ...runs.filter((run) => !open.some(({ from, to }) => from === run.from && to === run.to)),
    ];
  }
  return pieces;
}

type Line = readonly [Point, Point];

/** Undefined when one is askew. */
function linesOf({ points, isClosed }: Path['parts'][number]): Line[] | undefined {
  const lines = points.slice(1).map((point, at): Line => [points[at] ?? point, point]);
  const [first, last] = [points[0], points.at(-1)];
  if (isClosed && first !== undefined && last !== undefined) lines.push([last, first]);
  const isUpright = ([[x0, y0], [x1, y1]]: Line) => x0 === x1 || y0 === y1;
  const real = lines.filter(([[x0, y0], [x1, y1]]) => x0 !== x1 || y0 !== y1);
  return real.every(isUpright) ? real : undefined;
}

/** What the areas leave of a line. The corners of a frame reach out by half the width of the line. */
function leftOf([[x0, y0], [x1, y1]]: Line, areas: readonly Area[], reach: number): string[] {
  const isFlat = y0 === y1;
  const [from, to] = isFlat
    ? [Math.min(x0, x1), Math.max(x0, x1)]
    : [Math.min(y0, y1), Math.max(y0, y1)];
  const across = isFlat ? y0 : x0;
  let rest: (readonly [number, number])[] = [[from - reach, to + reach]];
  for (const [left, bottom, right, top] of areas) {
    const [low, high, start, end] = isFlat
      ? [bottom, top, left, right]
      : [left, right, bottom, top];
    if (across < low || across > high) continue;
    rest = rest
      .flatMap(([a, b]) => [[a, Math.min(b, start)] as const, [Math.max(a, end), b] as const])
      .filter(([a, b]) => b > a);
  }
  return rest.map(([a, b]) => {
    const [p, q]: Line = isFlat
      ? [
          [a, across],
          [b, across],
        ]
      : [
          [across, a],
          [across, b],
        ];
    return `${p.map(written).join(' ')} m ${q.map(written).join(' ')} l S`;
  });
}

/** Whether two areas share more than this, both ways. */
export const overlaps = (one: Area, other: Area, by: number): boolean =>
  Math.min(one[2], other[2]) - Math.max(one[0], other[0]) > by &&
  Math.min(one[3], other[3]) - Math.max(one[1], other[1]) > by;
