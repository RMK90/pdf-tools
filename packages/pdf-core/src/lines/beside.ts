import type * as mupdf from 'mupdf';
import { numberOf, type Edit, type Token } from '../redact/content.ts';
import type { Six } from '../redact/shapes.ts';
import { itemsOf } from '../redact/walk.ts';
import type { PageLine } from './page-lines.ts';
import type { Content, Shape } from './walk.ts';

/** A line that changes, and where its old places are now. */
export interface Moving {
  readonly line: PageLine;
  readonly newPlace: (place: number) => number;
}

type Point = readonly [x: number, y: number];
/** Shares of the size. A rule ends where its word ends, and a link reaches a little farther. */
const [RULE_NEAR, LINK_NEAR] = [0.15, 0.4];
/** How far below and above the line on which letters stand such a thing can be. */
const [BELOW, ABOVE] = [0.6, 1.4];
const NOTHING = 0.004;

/** Along the line, and across it. */
const project = ({ turn }: PageLine, [x, y]: Point): Point => {
  const angle = (turn * Math.PI) / 180;
  const [ux, uy] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  return [x * ux + y * uy, -x * uy + y * ux];
};

/**
 * How far the two ends of something go that belongs to words of the line: it stands at their height, begins
 * where a word begins and ends where one ends. Everything else stays, such as the rules of a table.
 */
function movesOf(
  { line, newPlace }: Moving,
  points: readonly Point[],
  near: number,
): readonly [left: number, right: number, from: number, to: number] | undefined {
  const own = points.map((point) => project(line, point));
  const [alongs, heights] = [own.map(([along]) => along), own.map(([, across]) => across)];
  const [from, to] = [Math.min(...alongs), Math.max(...alongs)];
  if (Math.min(...heights) < line.across - line.size * BELOW) return undefined;
  if (Math.max(...heights) > line.across + line.size * ABOVE) return undefined;
  const nearest = (place: number, edges: readonly number[]) => {
    const [first] = edges.toSorted((a, b) => Math.abs(a - place) - Math.abs(b - place));
    return first !== undefined && Math.abs(first - place) <= line.size * near ? first : undefined;
  };
  const start = nearest(
    from,
    line.words.map(({ first }) => line.letters[first]?.left ?? 0),
  );
  const end = nearest(
    to,
    line.words.map(({ last }) => line.letters[last]?.right ?? 0),
  );
  if (start === undefined || end === undefined || start >= end) return undefined;
  const moves = [newPlace(start) - start, newPlace(end) - end] as const;
  return Math.max(...moves.map(Math.abs)) < NOTHING ? undefined : [...moves, from, to];
}

/** Rules under words, and colour behind them, go where the words go. */
export function movedShapes(
  shapes: readonly Shape[],
  changes: readonly Moving[],
): { readonly content: Content; readonly edit: Edit }[] {
  return shapes.flatMap((shape) => {
    const { content, kind, matrix } = shape;
    const [a = 0, b = 0, c = 0, d = 0] = shape.numbers.map((one) => numberOf(content.bytes, one));
    const corners: readonly Point[] =
      kind === 'stroke'
        ? [
            [a, b],
            [c, d],
          ]
        : [
            [a, b],
            [a + c, b + d],
          ];
    for (const change of changes) {
      const moves = movesOf(
        change,
        corners.map((one) => applied(matrix, one)),
        RULE_NEAR,
      );
      if (moves === undefined) continue;
      const edits = numbersOf(shape, change.line, corners, moves);
      if (edits.length > 0) return edits.map((edit) => ({ content, edit }));
    }
    return [];
  });
}

const applied = ([a, b, c, d, e, f]: Six, [x, y]: Point): Point => [
  a * x + c * y + e,
  b * x + d * y + f,
];

/** The numbers of the shape are in its own units, of which one goes along the line. */
function numbersOf(
  { kind, matrix, numbers }: Shape,
  line: PageLine,
  [first, second]: readonly Point[],
  [left, right]: readonly number[],
): Edit[] {
  if (first === undefined || second === undefined) return [];
  const [zero] = project(line, applied(matrix, [0, 0]));
  const steps = [
    project(line, applied(matrix, [1, 0]))[0] - zero,
    project(line, applied(matrix, [0, 1]))[0] - zero,
  ];
  const axis = Math.abs(steps[0] ?? 0) > Math.abs(steps[1] ?? 0) ? 0 : 1;
  const step = steps[axis] ?? 0;
  if (step === 0 || Math.abs(steps[1 - axis] ?? 0) > Math.abs(step) * 1e-3) return [];
  const alongOf = (point: Point) => project(line, applied(matrix, point))[0];
  const isForward = alongOf(first) <= alongOf(second);
  const by = (isFirst: boolean) => ((isFirst === isForward ? left : right) ?? 0) / step;
  const [start, end] = [first[axis] + by(true), second[axis] + by(false)];
  const put = (token: Token | undefined, value: number): Edit[] =>
    token === undefined
      ? []
      : [{ start: token.start, end: token.end, text: String(Number(value.toFixed(4))) }];
  return [
    ...put(numbers[axis], start),
    ...put(numbers[axis + 2], kind === 'stroke' ? end : end - start),
  ];
}

/** The places that can be pressed. The page has them in a list of its own. */
export function moveLinks(page: mupdf.PDFObject, changes: readonly Moving[]): void {
  for (const note of itemsOf(page.get('Annots'))) {
    if (note.get('Subtype').toString() !== '/Link') continue;
    const area = numbersIn(note.get('Rect'));
    if (area.length !== 4) continue;
    const change = changes
      .map((one) => ({ one, moves: movesOf(one, pointsOf(area), LINK_NEAR) }))
      .find(({ moves }) => moves !== undefined);
    if (change?.moves === undefined) continue;
    const { one, moves } = change;
    const put = (key: string, values: readonly number[]) => {
      note.put(key, stretched(one.line, values, moves));
    };
    put('Rect', area);
    const parts = numbersIn(note.get('QuadPoints'));
    if (parts.length > 0) put('QuadPoints', parts);
  }
}

const numbersIn = (list: mupdf.PDFObject): number[] =>
  itemsOf(list).map((one) => (one.isNumber() ? one.asNumber() : 0));
const pointsOf = (values: readonly number[]): Point[] =>
  Array.from({ length: Math.floor(values.length / 2) }, (_, at) => [
    values[at * 2] ?? 0,
    values[at * 2 + 1] ?? 0,
  ]);

/** Points nearer to the left end go with it, and the others with the right end. */
function stretched(
  line: PageLine,
  values: readonly number[],
  [left, right, from, to]: readonly [number, number, number, number],
): number[] {
  const [ux] = project(line, [1, 0]);
  const [uy] = project(line, [0, 1]);
  return pointsOf(values).flatMap((point) => {
    const [along] = project(line, point);
    const by = along - from < to - along ? left : right;
    return [point[0] + by * ux, point[1] + by * uy];
  });
}
