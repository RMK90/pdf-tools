import type { Border, Borders, Cell, CellLook, Table } from '../blocks.ts';
import type { Direction } from '../direction.ts';
import type { Box } from '../letter.ts';
import { fittedTo, readFromItsSide, type PlacedCell as FitCell } from './fit-table.ts';
import { round, WHITE, type Edge, type Ground } from './ground.ts';
import { looseOf, textsIn, type Span } from './loose-text.ts';
import { around } from './parts.ts';
import { placedIn, type Align } from './place.ts';

/**
 * Where the columns and rows of a table end, and what is drawn in and around its cells. It asks for nothing
 * but the finished table and what stands on the page, however the table was found.
 */

interface PlacedCell extends FitCell {
  readonly spans: readonly Span[];
}
type Room = readonly [before: number, after: number];

export function withTableLook(given: Table, ground: Ground): Table {
  const turned = readFromItsSide(given, placesOf(given));
  const rough = placesOf(turned);
  if (rough.every(({ inside }) => inside === undefined)) return given;
  const table = fittedTo(
    turned,
    rough,
    sidesOf(turned, rough, ground).map(({ at }) => at),
  );
  const count = table.columns.length;
  const cells = table === turned ? rough : placesOf(table);
  const all = around(cells.flatMap(({ inside }) => (inside === undefined ? [] : [inside])));
  const xs = sidesOf(table, cells, ground);
  const ys = boundaries(
    table.rows.length,
    cells.flatMap(({ inside, row, cell }) =>
      inside === undefined
        ? []
        : [{ first: row, last: row + cell.rowSpan, from: inside[1], to: inside[3] }],
    ),
    ground.edges(true, all),
    {
      ...{ along: all[2] - all[0], room: 14, least: 1, isTight: false },
      outer: outerOf(ground, cells, all, true, table.rows.length),
    },
  );
  const at = (places: readonly Boundary[], nth: number) => places[nth]?.at ?? 0;
  const box: Box = [at(xs, 0), at(ys, 0), at(xs, count), at(ys, table.rows.length)];
  const isRtl = table.direction === 'rtl';
  const columns = Array.from({ length: count }, (_, nth) => at(xs, nth + 1) - at(xs, nth));
  const width = box[2] - box[0];
  const aligns = columns.map((_, nth) => alignOfColumn(cells, nth, table.headRows));

  const boxOf = ({ row, column, cell }: PlacedCell): Box => [
    at(xs, column),
    at(ys, row),
    at(xs, column + cell.columnSpan),
    at(ys, row + cell.rowSpan),
  ];
  const fills = new Map(cells.map((one) => [one, ground.fillAt(boxOf(one))]));
  // Room at the sides that all cells of a column keep, and above and below in a row.
  const sides = columns.map((_, nth): Room => {
    const own = cells.filter(
      ({ column, cell, inside }) => column === nth && cell.columnSpan === 1 && inside !== undefined,
    );
    const from = Math.min(...own.map(({ inside }) => (inside?.[0] ?? 0) - at(xs, nth)));
    const to = Math.min(...own.map(({ inside }) => at(xs, nth + 1) - (inside?.[2] ?? 0)));
    const room = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 2);
    return [room(from), room(to)];
  });
  const heights = table.rows.map((_, row): Room => {
    const own = cells.filter(
      (one) => one.row === row && one.cell.rowSpan === 1 && one.inside !== undefined,
    );
    const from = Math.min(...own.map(({ inside }) => (inside?.[1] ?? 0) - at(ys, row)));
    const to = Math.min(...own.map(({ inside }) => at(ys, row + 1) - (inside?.[3] ?? 0)));
    const room = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0);
    return [room(from), room(to)];
  });

  const looks = new Map<Cell, Cell>();
  for (const one of cells) {
    const { cell, row, column, inside } = one;
    const [left, top, right, bottom] = boxOf(one);
    const fill = fills.get(one);
    const gap = (boundary: Boundary | undefined): Border | undefined =>
      fill !== undefined && (boundary?.gap ?? 0) > 0.3
        ? { width: round(boundary?.gap ?? 0), colour: WHITE, style: 'solid' }
        : undefined;
    const drawn = {
      left: ground.borderAt(false, left, top, bottom) ?? gap(xs[column]),
      right: ground.borderAt(false, right, top, bottom) ?? gap(xs[column + cell.columnSpan]),
      top: ground.borderAt(true, top, left, right) ?? gap(ys[row]),
      bottom: ground.borderAt(true, bottom, left, right) ?? gap(ys[row + cell.rowSpan]),
    };
    const borders: Borders = {
      top: drawn.top,
      bottom: drawn.bottom,
      start: isRtl ? drawn.right : drawn.left,
      end: isRtl ? drawn.left : drawn.right,
    };
    const [padLeft, padRight] = [
      cell.columnSpan === 1 || inside === undefined
        ? (sides[column]?.[0] ?? 0)
        : Math.min(sides[column]?.[0] ?? 0, Math.max(0, inside[0] - left)),
      cell.columnSpan === 1 || inside === undefined
        ? (sides[column + cell.columnSpan - 1]?.[1] ?? 0)
        : Math.min(sides[column + cell.columnSpan - 1]?.[1] ?? 0, Math.max(0, right - inside[2])),
    ];
    const [above, below] = [
      Math.max(0, (inside?.[1] ?? top) - top),
      Math.max(0, bottom - (inside?.[3] ?? bottom)),
    ];
    const least: Room = (cell.rowSpan === 1 ? heights[row] : undefined) ?? [0, 0];
    const vertical: CellLook['vertical'] =
      above - least[0] < 1.5
        ? 'top'
        : Math.abs(above - below) < Math.max(2.5, (bottom - top) * 0.06)
          ? 'middle'
          : below - least[1] < 1.5
            ? 'bottom'
            : 'top';
    const padTop = vertical === 'top' ? above : least[0];
    const inner = { left: left + padLeft, right: right - padRight };
    const [turn, ...others] = new Set(
      textsIn(cell.blocks)
        .map((own) => looseOf(own)?.turn)
        .concat(cell.blocks.length > 0 ? [] : [undefined]),
    );
    const { blocks } = placedIn(cell.blocks, [
      {
        ...inner,
        top: inside?.[1] ?? top,
        alignOf: (spans, direction) =>
          alignInCell(spans, direction, {
            ...inner,
            middle: (left + right) / 2,
            likely: cell.columnSpan === 1 ? aligns[column] : undefined,
          }),
      },
    ]);
    looks.set(cell, {
      ...cell,
      blocks,
      look: {
        ...(fill === undefined ? {} : { fill }),
        borders,
        padding: {
          top: round(padTop),
          bottom: round(least[1]),
          start: round(isRtl ? padRight : padLeft),
          end: round(isRtl ? padLeft : padRight),
        },
        vertical,
        ...(turn === undefined || others.length > 0 ? {} : { turn }),
      },
    });
  }
  ground.addTable(box);
  const [tableLeft, tableTop, tableRight, tableBottom] = box;
  ground.use(({ isAcross, at: place, from, to }) => {
    const isIn = (value: number, one: number, other: number) =>
      value > one - 4 && value < other + 4;
    return isAcross
      ? isIn(place, tableTop, tableBottom) && from < tableRight && to > tableLeft
      : isIn(place, tableLeft, tableRight) && from < tableBottom && to > tableTop;
  });
  return {
    ...table,
    columns: (isRtl ? columns.toReversed() : columns).map((own) => own / width),
    rows: table.rows.map((row) => row.map((cell) => looks.get(cell) ?? cell)),
    layout: {
      box: box.map(round) as unknown as Box,
      rowHeights: table.rows.map((_, nth) => round(at(ys, nth + 1) - at(ys, nth))),
    },
  };
}

/** Where the columns end, from the left. */
function sidesOf(table: Table, cells: readonly PlacedCell[], ground: Ground): Boundary[] {
  const count = table.columns.length;
  const all = around(cells.flatMap(({ inside }) => (inside === undefined ? [] : [inside])));
  return boundaries(
    count,
    cells.flatMap(({ inside, column, cell }) =>
      inside === undefined
        ? []
        : [{ first: column, last: column + cell.columnSpan, from: inside[0], to: inside[2] }],
    ),
    ground.edges(false, all),
    {
      ...{ along: all[3] - all[1], room: 24, least: 2, isTight: true },
      outer: outerOf(ground, cells, all, false, count),
    },
  );
}

function placesOf({ columns, rows, direction }: Table): PlacedCell[] {
  const covered = columns.map(() => 0);
  return rows.flatMap((cells, row) => {
    const taken = covered.map((left) => left > 0);
    for (const [place, left] of covered.entries()) covered[place] = Math.max(0, left - 1);
    return cells.map((cell): PlacedCell => {
      const first = Math.max(0, taken.indexOf(false));
      for (let more = 0; more < cell.columnSpan; more++) {
        taken[first + more] = true;
        covered[first + more] = cell.rowSpan - 1;
      }
      const texts = textsIn(cell.blocks).flatMap((own) => looseOf(own) ?? []);
      const boxes = [
        ...texts.map(({ box }) => box),
        ...cell.blocks.flatMap((block) => (block.kind === 'picture' ? [block.box] : [])),
      ];
      return {
        cell,
        row,
        column: direction === 'rtl' ? columns.length - first - cell.columnSpan : first,
        spans: texts.flatMap(({ spans, turn }) => (turn === undefined ? spans : [])),
        inside: boxes.length === 0 ? undefined : around(boxes),
      };
    });
  });
}

interface Boundary {
  readonly at: number;
  /** Between two shades the page shows so far. */
  readonly gap?: number;
}
interface Taken {
  readonly first: number;
  readonly last: number;
  readonly from: number;
  readonly to: number;
}

/**
 * Where each row or column ends. Between the texts of two of them there is room, and in that room a line, the
 * side of a shade, or nothing.
 */
function boundaries(
  count: number,
  taken: readonly Taken[],
  edges: readonly Edge[],
  {
    along,
    room,
    least,
    isTight,
    outer: [first, last],
  }: {
    /** How long the table is in the other direction. */
    readonly along: number;
    /** How far outside of the texts the first and the last line can stand. */
    readonly room: number;
    readonly least: number;
    /** Without a line it stands close to the next text, instead of in the middle. */
    readonly isTight: boolean;
    /** Where what is drawn begins and ends, if that says it. */
    readonly outer: readonly [first: number | undefined, last: number | undefined];
  },
): Boundary[] {
  const out: Boundary[] = [];
  // Of those that no line shows: the room in which they stand.
  const rooms: (Room | undefined)[] = [];
  for (let nth = 0; nth <= count; nth++) {
    const before = taken.filter(({ last }) => last <= nth);
    const after = taken.filter(({ first }) => first >= nth);
    const [low, high] = roomBetween(before, after);
    const said = nth === 0 ? first : nth === count ? last : undefined;
    if (said !== undefined) {
      out.push({ at: said });
      continue;
    }
    const from = nth === 0 ? high - room : low;
    const to = nth === count ? low + room : high;
    const drawn = drawnIn(edges, Math.min(from, to) - 1.5, Math.max(from, to) + 1.5, along, {
      isFirst: nth === 0,
      isLast: nth === count,
    });
    const found: Boundary = drawn ?? {
      at:
        nth === 0
          ? high - 2
          : nth === count
            ? low + 4
            : !Number.isFinite(low + high)
              ? // Before the first text, or after the last, are columns that hold nothing.
                Number.isFinite(high)
                ? high - 2
                : NaN
              : isTight && high > low
                ? high - Math.min(4, (high - low) / 2)
                : (low + high) / 2,
    };
    out.push(found);
    if (drawn === undefined) rooms[nth] = [low, high];
  }
  spread(out, rooms, least);
  // A column without any text of its own takes a share of the room.
  for (const [nth, { at }] of out.entries()) {
    const last = out[nth - 1]?.at;
    if (Number.isFinite(at) && (last === undefined || at - last >= least)) continue;
    // Before the first text is no room to share: the line there is the side of the whole table.
    if (last !== undefined && !taken.some((own) => own.last <= nth)) {
      out[nth] = { at: last + least };
      continue;
    }
    const next = out.findIndex(
      (one, other) => other > nth && one.at >= (last ?? 0) + least * (other - nth + 1),
    );
    const to = next < 0 ? (last ?? 0) + least : (out[next]?.at ?? 0);
    const share = next < 0 ? 1 : 1 / (next - nth + 1);
    out[nth] = { at: (last ?? 0) + (to - (last ?? 0)) * share };
  }
  return out;
}

/** Columns that hold nothing share the room between their neighbours, and take none of theirs. */
function spread(out: Boundary[], rooms: readonly (Room | undefined)[], least: number): void {
  for (let from = 0; from < rooms.length;) {
    const [low, high] = rooms[from] ?? [];
    let to = from + 1;
    while (rooms[to]?.[0] === low && rooms[to]?.[1] === high && low !== undefined) to++;
    const end = out[to - 1]?.at ?? NaN;
    if (to - from > 1 && low !== undefined && Number.isFinite(end))
      for (let at = from; at < to - 1; at++) {
        const share = (at - from + 1) / (to - from);
        out[at] = {
          at: Number.isFinite(low) ? low + (end - low) * share : end - least * (to - 1 - at),
        };
      }
    from = to;
  }
}

/**
 * The room between the texts before a side and those after it. Tags can put a text from elsewhere into a cell,
 * and a long word can reach into the next one: the side stands where the fewest texts are on its wrong side.
 */
function roomBetween(before: readonly Taken[], after: readonly Taken[]): Room {
  const ends = before.map(({ to }) => to).toSorted((a, b) => a - b);
  const starts = after.map(({ from }) => from).toSorted((a, b) => a - b);
  const [low, high] = [ends.at(-1) ?? -Infinity, starts[0] ?? Infinity];
  // Texts can touch, or stand a little over each other.
  if (low <= high + 1 || ends.length === 0 || starts.length === 0) return [low, high];
  let best: { readonly wrong: number; readonly room: Room } | undefined;
  // From one text that ends before the side to the next that begins after it.
  for (let own = -1, next = 0; own < ends.length; own++) {
    const from = ends[own] ?? -Infinity;
    while (next < starts.length && (starts[next] ?? 0) < from - 1) next++;
    const room: Room = [from, starts[next] ?? Infinity];
    const wrong = ends.length - 1 - own + next;
    const width = (of: Room) => of[1] - of[0];
    if (
      best === undefined ||
      wrong < best.wrong ||
      (wrong === best.wrong && width(room) > width(best.room) && Number.isFinite(width(room)))
    )
      best = { wrong, room };
  }
  const [from, to] = best?.room ?? [low, high];
  // All texts on one side of it: then the nearest of the others says where it is.
  return [Number.isFinite(from) ? from : to, Number.isFinite(to) ? to : from];
}

/**
 * The first and the last side of a table: that of the shades under its outer texts, or the ends of the lines
 * that run through it.
 */
function outerOf(
  ground: Ground,
  cells: readonly PlacedCell[],
  all: Box,
  isAcross: boolean,
  count: number,
): readonly [first: number | undefined, last: number | undefined] {
  const endsOf = ([left, top, right, bottom]: Box): Room =>
    isAcross ? [top, bottom] : [left, right];
  const [low, high] = endsOf(all);
  const placeOf = ({ row, column, cell }: PlacedCell) =>
    isAcross ? [row, row + cell.rowSpan] : [column, column + cell.columnSpan];
  const lines = ground.lines.filter(
    ({ isAcross: own, at, from, to }) =>
      own !== isAcross &&
      at > (isAcross ? all[0] : all[1]) - 14 &&
      at < (isAcross ? all[2] : all[3]) + 14 &&
      Math.min(to, high) - Math.max(from, low) > (high - low) * 0.8,
  );
  const placeAt = (isFirst: boolean): number | undefined => {
    const shades = cells.flatMap((one) => {
      const { inside } = one;
      if (inside === undefined || placeOf(one)[isFirst ? 0 : 1] !== (isFirst ? 0 : count))
        return [];
      const box = ground.shadeUnder(inside)?.box;
      return box === undefined ? [] : [endsOf(box)[isFirst ? 0 : 1]];
    });
    const [middle] = shades
      .toSorted((a, b) => a - b)
      .slice(Math.floor((shades.length - 1) / 2), Math.floor((shades.length + 1) / 2));
    const ends = lines.map(({ from, to }) => (isFirst ? from : to));
    const drawn = [...(middle === undefined ? [] : [middle]), ...ends];
    if (drawn.length === 0) return undefined;
    const place = isFirst ? Math.min(...drawn) : Math.max(...drawn);
    // Text can stand a little out of its shade, and a shade can be that of the whole page.
    const isOut = isFirst ? low - place : place - high;
    return isOut > -2 && isOut < (high - low) * 0.5 + 24 ? place : undefined;
  };
  return [placeAt(true), placeAt(false)];
}

function drawnIn(
  edges: readonly Edge[],
  from: number,
  to: number,
  along: number,
  { isFirst, isLast }: { readonly isFirst: boolean; readonly isLast: boolean },
): Boundary | undefined {
  const inside = edges.filter(({ at }) => at >= from && at <= to);
  if (inside.length === 0) return undefined;
  /** Edges at one place, and how far they reach together. */
  const places: { at: number; long: number; isLine: boolean; shades: Set<string> }[] = [];
  for (const { at, from: start, to: end, shade } of inside.toSorted((a, b) => a.at - b.at)) {
    const last = places.at(-1);
    const own =
      last !== undefined && at - last.at < 0.4
        ? last
        : (places[
            places.push({ at, long: 0, isLine: false, shades: new Set() }) - 1
          ] as (typeof places)[number]);
    own.long += Math.min(end - start, along);
    if (shade === undefined) own.isLine = true;
    else own.shades.add(shade);
  }
  const long = Math.max(...places.map((one) => one.long));
  const main = places.filter((one) => one.long >= long * 0.6 && one.long >= along * 0.2);
  // The nearest to the text at the outside of the table, else the first.
  const own = isFirst ? main.at(-1) : main[0];
  if (own === undefined) return undefined;
  const next = isFirst ? main.at(-2) : main[1];
  if (next === undefined || isFirst || isLast || own.isLine || next.isLine) return { at: own.at };
  const gap = next.at - own.at;
  return own.shades.has('before') && next.shades.has('after') && gap < 6
    ? { at: (own.at + next.at) / 2, gap }
    : { at: own.at };
}

type Side = 'left' | 'center' | 'right';
interface Likely {
  readonly side: Side;
  readonly place: number;
}

/** How most texts of a column stand: they begin at one place, end at one, or have their middle there. */
function alignOfColumn(
  cells: readonly PlacedCell[],
  column: number,
  headRows: number,
): Likely | undefined {
  const spans = cells
    .filter((one) => one.column === column && one.cell.columnSpan === 1 && one.row >= headRows)
    .flatMap((one) => one.spans);
  if (spans.length < 2) return undefined;
  const places: readonly (readonly [Side, (span: Span) => number])[] = [
    ['left', ({ left }) => left],
    ['right', ({ right }) => right],
    ['center', ({ left, right }) => (left + right) / 2],
  ];
  const found = places.map(([side, of]) => {
    const own = spans.map(of).toSorted((a, b) => a - b);
    const place = own[Math.floor(own.length / 2)] ?? 0;
    const near = own.filter((value) => Math.abs(value - place) < 1.5).length;
    return { side, place, near };
  });
  const most = Math.max(...found.map(({ near }) => near));
  if (most < spans.length * 0.6) return undefined;
  const best = found.filter(({ near }) => near === most);
  // Texts that are all as wide say nothing.
  return best.length === 1 ? best[0] : undefined;
}

function alignInCell(
  spans: readonly Span[],
  direction: Direction,
  {
    left,
    right,
    middle,
    likely,
  }: {
    readonly left: number;
    readonly right: number;
    readonly middle: number;
    readonly likely: Likely | undefined;
  },
): Align {
  const isAt = (of: (span: Span) => number, place: number) =>
    spans.every((span) => Math.abs(of(span) - place) < 1.6);
  const placeOf: Record<Side, (span: Span) => number> = {
    left: (span) => span.left,
    right: (span) => span.right,
    center: (span) => (span.left + span.right) / 2,
  };
  const isLikely = likely !== undefined && isAt(placeOf[likely.side], likely.place);
  const size = spans[0]?.size ?? 0;
  const isShort = spans.some((span) => span.left > left + size || span.right < right - size);
  const isRtl = direction === 'rtl';
  const side: Side = isLikely
    ? likely.side
    : isShort &&
        isAt(placeOf.center, middle) &&
        !(spans.length > 1 && isAt(placeOf.left, spans[0]?.left ?? 0))
      ? 'center'
      : isAt(placeOf[isRtl ? 'right' : 'left'], isRtl ? right : left)
        ? isRtl
          ? 'right'
          : 'left'
        : isShort && isAt(placeOf[isRtl ? 'left' : 'right'], isRtl ? left : right)
          ? isRtl
            ? 'left'
            : 'right'
          : isRtl
            ? 'right'
            : 'left';
  return side === 'center' ? 'center' : (side === 'right') === isRtl ? 'start' : 'end';
}
