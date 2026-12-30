import type { Box } from '../letter.ts';
import { medianOf } from './figures.ts';

/** Where a cell stands in its table, counted from the left and from the top. */
export interface CellPlace {
  readonly row: number;
  readonly column: number;
  readonly rowSpan: number;
  readonly columnSpan: number;
}

/** Lines that are nearer to each other than this are one, in points. */
const NEAR = 3;
/** The lines around a head often stand a little beside those of the rows below. */
const BESIDE = 10;
const middleX = ([left, , right]: Box) => (left + right) / 2;
const middleY = ([, top, , bottom]: Box) => (top + bottom) / 2;

/**
 * Puts the cells of rows into the lines that are drawn around them, by the lines beside, above and below
 * each. Undefined where the lines do not part all of them. The order of the cells in a row says nothing:
 * some programs write it as they like.
 */
export function cellsByLines(
  rows: readonly (readonly Box[])[],
  rules: readonly Box[],
):
  | { readonly places: readonly (readonly CellPlace[])[]; readonly widths: readonly number[] }
  | undefined {
  const all = rows.flat();
  const edge = [0, 1, 2, 3].map((side) =>
    (side < 2 ? Math.min : Math.max)(...all.map((box) => box[side] ?? 0)),
  ) as unknown as Box;
  const own = rules.filter(
    ([left, top, right, bottom]) =>
      right > edge[0] - NEAR &&
      left < edge[2] + NEAR &&
      bottom > edge[1] - NEAR &&
      top < edge[3] + NEAR,
  );
  const upright = own.filter(([left, top, right, bottom]) => bottom - top > right - left);
  const level = own.filter(([left, top, right, bottom]) => bottom - top < right - left);
  const between = rows.map((boxes) =>
    boxes.map((box): Box => {
      const [x, y] = [middleX(box), middleY(box)];
      const xs = upright.filter((rule) => rule[1] <= y && rule[3] >= y).map(middleX);
      const ys = level.filter((rule) => rule[0] <= x && rule[2] >= x).map(middleY);
      return [
        Math.max(...xs.filter((at) => at <= x)),
        Math.max(...ys.filter((at) => at <= y)),
        Math.min(...xs.filter((at) => at > x)),
        Math.min(...ys.filter((at) => at > y)),
      ];
    }),
  );
  /** Without a line at its side, a table ends with its text. */
  const edges: number[] = [];
  for (const x of between
    .flat()
    .flatMap(([left, , right]) => [Math.max(left, edge[0] - NEAR), Math.min(right, edge[2] + NEAR)])
    .sort((a, b) => a - b))
    if (x - (edges.at(-1) ?? -Infinity) > NEAR) edges.push(x);
  const around = between.map((boxes, row) => parted(boxes, rows[row] ?? [], edges, all));
  const { columns, spans } = withoutSecond(
    edges,
    around.map((boxes) =>
      boxes.map(([left, , right]) => [nearestOf(left, edges), nearestOf(right, edges)] as const),
    ),
  );
  // A cell over several rows stands lower than the others of its first one.
  const heights = rows.map((boxes) => Math.min(...boxes.map(middleY)));
  if (heights.some((y, at) => at > 0 && y <= (heights[at - 1] ?? 0))) return undefined;

  const coveredBy = (row: number, nth: number) => {
    const [from, to] = spans[row]?.[nth] ?? [0, 0];
    return Array.from({ length: Math.max(0, to - from) }, (_, at) => from + at);
  };
  const taken = rows.map(() => new Set<number>());
  for (const [row, boxes] of around.entries())
    for (const nth of boxes.keys())
      for (const column of coveredBy(row, nth)) {
        // Two cells between the same lines.
        if (taken[row]?.has(column) === true) return undefined;
        taken[row]?.add(column);
      }
  const places: CellPlace[][] = [];
  for (const [row, boxes] of around.entries()) {
    const line: CellPlace[] = [];
    for (const [nth, box] of boxes.entries()) {
      const covered = coveredBy(row, nth);
      const place = rows[row]?.[nth];
      if (covered.length === 0 || place === undefined) return undefined;
      let rowSpan = 1;
      for (let next = row + 1; next < rows.length; next++) {
        const y = heights[next] ?? 0;
        // Rows that no line parts are told apart by the place of the text alone.
        const isParted = level.some(
          (rule) => middleY(rule) > (heights[next - 1] ?? 0) && middleY(rule) < y,
        );
        const reaches = isParted || middleY(place) > (heights[row + 1] ?? 0) || place[3] > y;
        if (y > box[3] || !reaches || covered.some((column) => taken[next]?.has(column))) break;
        for (const column of covered) taken[next]?.add(column);
        rowSpan++;
      }
      line.push({ row, column: covered[0] ?? 0, rowSpan, columnSpan: covered.length });
    }
    places.push(line);
  }
  return { places, widths: columns.map(([from, to]) => to - from) };
}

type Range = readonly [from: number, to: number];

const nearestOf = (x: number, edges: readonly number[]): number => {
  if (x === Infinity) return edges.length - 1;
  const away = edges.map((edge) => Math.abs(edge - x));
  return away.indexOf(Math.min(...away));
};

/** Two texts that no line parts, as below a table, stand in the columns that they are nearest to. */
function parted(
  around: readonly Box[],
  texts: readonly Box[],
  edges: readonly number[],
  all: readonly Box[],
): readonly Box[] {
  const out = around.map((box): [number, number, number, number] => [...box]);
  const shared = new Set<number>();
  const order = [...texts.keys()].sort(
    (a, b) => middleX(texts[a] ?? ZERO) - middleX(texts[b] ?? ZERO),
  );
  for (const [nth, at] of order.entries()) {
    const [one, other] = [out[at], out[order[nth + 1] ?? -1]];
    const [left, right] = [texts[at], texts[order[nth + 1] ?? -1]];
    if (one === undefined || other === undefined || left === undefined || right === undefined)
      break;
    if (one[2] <= other[0] + NEAR || one[1] >= other[3] || other[1] >= one[3]) continue;
    const gap = (left[2] + right[0]) / 2;
    const [nearest] = edges
      .filter((x) => x > middleX(left) && x < middleX(right))
      .sort((a, b) => Math.abs(a - gap) - Math.abs(b - gap));
    if (nearest !== undefined) [one[2], other[0]] = [nearest, nearest];
    shared.add(at).add(order[nth + 1] ?? at);
  }
  // Beside others, a text that is open to one side is a name over all of it only in its middle.
  const [first, last] = [edges[0] ?? 0, edges.at(-1) ?? 0];
  for (const [at, box] of around.entries()) {
    const [text, isOpen] = [texts[at], box[0] === -Infinity || box[2] === Infinity];
    if (text === undefined || !isOpen) continue;
    // Alone in its row it is a name over all, but not if it lines up with those of a column inside.
    if (around.length < 2) {
      if (isInside(text, edges, all)) shared.add(at);
      continue;
    }
    const [left, right] = [Math.max(box[0], first), Math.min(box[2], last)];
    if (Math.abs((left + right) / 2 - middleX(text)) > (right - left) * ASIDE) shared.add(at);
  }
  // Where no line says how wide a cell is, it is as wide as the columns that its text reaches into.
  for (const at of shared) {
    const [own, text] = [out[at], texts[at]];
    if (own === undefined || text === undefined) continue;
    const reached = edges.slice(1).flatMap((right, column): Range[] => {
      const left = edges[column] ?? right;
      const width = Math.min(right, text[2]) - Math.max(left, text[0]);
      const least = Math.min(right - left, text[2] - text[0]) * REACHES;
      return left >= own[0] - NEAR && right <= own[2] + NEAR && width > least
        ? [[left, right]]
        : [];
    });
    own[0] = reached[0]?.[0] ?? own[0];
    own[2] = reached.at(-1)?.[1] ?? own[2];
  }
  return out;
}
const ZERO: Box = [0, 0, 0, 0];

/** Whether a text is in one column, not the first or the last, and begins or ends where most others there do. */
function isInside(text: Box, edges: readonly number[], all: readonly Box[]): boolean {
  const column = edges.findLastIndex((edge) => edge <= text[0] + NEAR);
  const [from, to] = [edges[column], edges[column + 1]];
  if (from === undefined || to === undefined || column === 0 || column === edges.length - 2)
    return false;
  const isIn = ([left, , right]: Box) => left >= from - NEAR && right <= to + NEAR;
  const others = all.filter((one) => one !== text && isIn(one));
  const isLinedUp = (side: 0 | 2) =>
    others.filter((one) => Math.abs(one[side] - text[side]) < 1).length * 2 > others.length;
  return isIn(text) && others.length >= LEAST && (isLinedUp(0) || isLinedUp(2));
}
/** Texts of a column, before they say where it begins and ends. */
const LEAST = 3;
/** A share of the column, or of the text if that is narrower. */
const REACHES = 0.25;
const ASIDE = 0.1;

/**
 * A narrow column in which no cell stands alone is the room between two lines, so these are one. A wide one
 * is empty. "spans" are the edges at which each cell begins and ends.
 */
function withoutSecond(
  edges: readonly number[],
  spans: readonly (readonly Range[])[],
): { readonly columns: readonly Range[]; readonly spans: readonly (readonly Range[])[] } {
  const alone = new Set(spans.flat().flatMap(([from, to]) => (to - from === 1 ? [from] : [])));
  const columns = edges.slice(1).map((right, at) => [edges[at] ?? 0, right] as const);
  const widthOf = (at: number) => (columns[at]?.[1] ?? 0) - (columns[at]?.[0] ?? 0);
  // Most cells stand in one column.
  const usual =
    medianOf(spans.flat().map(([from, to]) => (edges[to] ?? 0) - (edges[from] ?? 0))) ?? 0;
  const [least] = [...columns.keys()]
    .filter((at) => !alone.has(at) && widthOf(at) < Math.max(BESIDE, usual / 2))
    .sort((a, b) => widthOf(a) - widthOf(b));
  if (least === undefined) {
    const line = lineInside(columns.length, alone, spans.flat());
    if (line === undefined) return { columns, spans };
    return withoutSecond(
      edges.toSpliced(line, 1),
      spans.map((own) =>
        own.map(([from, to]) => [from >= line ? from - 1 : from, to > line ? to - 1 : to] as const),
      ),
    );
  }
  const [from, to] = columns[least] ?? [0, 0];
  const moved = (edge: number) => (edge > least ? edge - 1 : edge);
  return withoutSecond(
    edges.toSpliced(least, 2, (from + to) / 2),
    spans.map((own) => own.map(([left, right]) => [moved(left), moved(right)] as const)),
  );
}

/**
 * A line beside which stands no cell alone on one side, while most cells of the other side go over it: that
 * of a shade behind a name, inside its cell.
 */
function lineInside(
  count: number,
  alone: ReadonlySet<number>,
  cells: readonly Range[],
): number | undefined {
  const holds = ([from, to]: Range, column: number) => from <= column && to > column;
  for (let column = 0; column < count; column++) {
    if (alone.has(column)) continue;
    for (const beside of [column - 1, column + 1]) {
      const own = cells.filter((cell) => holds(cell, beside));
      const both = own.filter((cell) => holds(cell, column));
      if (alone.has(beside) && both.length * 2 > own.length) return Math.max(column, beside);
    }
  }
  return undefined;
}
