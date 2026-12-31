import type { Cluster } from '../clusters.ts';
import type { Box } from '../letter.ts';
import { isInk } from './lines.ts';
import { rowsOf } from './spaces.ts';

/**
 * The lines of a table on paper hardly ever meet: they are broken, end a little before each other, or are not
 * there at all at the sides and below the last row. This says which of them belong together, and closes what is
 * open, so that the rules for tables with lines around every cell can read them.
 */
export interface LinedTable {
  readonly box: Box;
  /** Thin boxes that meet. */
  readonly rules: readonly Box[];
}

/** One place, and from where to where: an upright line stands at an x and goes along the page. */
interface Line {
  readonly at: number;
  readonly from: number;
  readonly to: number;
}

/** In points. */
const OFF = 2.5;
const BREAK = 14;
const DOUBLE = 5;
const MEET = 10;
/** Between a head and the rows below it, with the name of a group between them. */
const APART = 60;
const HALF = 0.5;
/** Shares of a line, and of the lines of one table that go on in the other. */
const SAME = 0.8;
const SHARED = 0.6;
/** Of the height of a table. A shorter line that meets no other is a scratch on the glass. */
const LEAST = 0.3;
/** Of the height of a table: so much of a line can be missing at each end. */
const REACH = 0.3;

export function linedTables(rules: readonly Box[], clusters: readonly Cluster[]): LinedTable[] {
  const isAcross = ([left, top, right, bottom]: Box) => right - left > bottom - top;
  const across = whole(
    rules.filter(isAcross).map((rule) => ({
      at: (rule[1] + rule[3]) / 2,
      from: rule[0],
      to: rule[2],
    })),
  );
  const upright = whole(
    rules
      .filter((rule) => !isAcross(rule))
      .map((rule) => ({ at: (rule[0] + rule[2]) / 2, from: rule[1], to: rule[3] })),
  );
  return joined(withLoose(groupsOf(upright, across))).flatMap(
    (group) => closed(group, clusters) ?? [],
  );
}

/** Pieces that go on from each other are one line, and so are two that are drawn close together. */
function whole(lines: readonly Line[]): Line[] {
  const out: Line[] = [];
  for (const line of lines.toSorted((a, b) => a.from - b.from)) {
    const at = out.findIndex(
      (other) =>
        (Math.abs(other.at - line.at) <= OFF && line.from <= other.to + BREAK) ||
        (Math.abs(other.at - line.at) <= DOUBLE &&
          Math.min(other.to, line.to) - Math.max(other.from, line.from) >=
            SAME * Math.min(other.to - other.from, line.to - line.from)),
    );
    const other = out[at];
    if (other === undefined) out.push(line);
    else {
      const longer = other.to - other.from >= line.to - line.from ? other : line;
      out[at] = {
        at: longer.at,
        from: Math.min(other.from, line.from),
        to: Math.max(other.to, line.to),
      };
    }
  }
  return out;
}

interface Group {
  readonly upright: readonly Line[];
  readonly across: readonly Line[];
}

/** Lines that meet, or that stand side by side from one height to another. */
function groupsOf(upright: readonly Line[], across: readonly Line[]): Group[] {
  const owner = upright.map((_, at) => at).concat(across.map((_, at) => upright.length + at));
  const ownerOf = (at: number): number => {
    let own = at;
    while (owner[own] !== own) own = owner[own] ?? own;
    return own;
  };
  const join = (one: number, other: number) => {
    owner[ownerOf(one)] = ownerOf(other);
  };
  const near = (value: number, { from, to }: Line) => value >= from - MEET && value <= to + MEET;
  for (const [at, line] of upright.entries()) {
    for (const [nth, other] of across.entries())
      if (near(line.at, other) && near(other.at, line)) join(at, upright.length + nth);
    for (const [nth, other] of upright.slice(0, at).entries())
      if (Math.abs(line.from - other.from) < MEET && Math.abs(line.to - other.to) < MEET)
        join(at, nth);
  }
  const groups = new Map<number, { upright: Line[]; across: Line[] }>();
  const groupAt = (at: number) => {
    const known = groups.get(ownerOf(at)) ?? { upright: [], across: [] };
    groups.set(ownerOf(at), known);
    return known;
  };
  for (const [at, line] of upright.entries()) groupAt(at).upright.push(line);
  for (const [at, line] of across.entries()) groupAt(upright.length + at).across.push(line);
  return [...groups.values()].filter((group) => group.upright.length > 0);
}

const topOf = ({ upright, across }: Group) =>
  Math.min(...upright.map(({ from }) => from), ...across.map(({ at }) => at));
const bottomOf = ({ upright, across }: Group) =>
  Math.max(...upright.map(({ to }) => to), ...across.map(({ at }) => at));

/** Upright lines that meet nothing go with the table that they stand in, or below the head of. */
function withLoose(groups: readonly Group[]): Group[] {
  const isLoose = ({ across }: Group) => across.length === 0;
  const out = groups.filter((group) => !isLoose(group));
  const loose = groups
    .filter(isLoose)
    .flatMap(({ upright }) => upright)
    .toSorted((a, b) => a.from - b.from);
  for (const line of loose) {
    const at = out.findIndex((group) => {
      const own = [...group.across.flatMap(({ from, to }) => [from, to])];
      return (
        own.length > 0 &&
        line.at > Math.min(...own) + MEET &&
        line.at < Math.max(...own) - MEET &&
        line.to > topOf(group) &&
        line.from < bottomOf(group) + APART
      );
    });
    const group = out[at];
    if (group === undefined) out.push({ upright: [line], across: [] });
    else out[at] = { ...group, upright: [...group.upright, line] };
  }
  return out;
}

/** Parts of a table below each other, whose columns stand at the same places. */
function joined(groups: readonly Group[]): Group[] {
  const out: Group[] = [];
  for (const group of groups.toSorted((a, b) => topOf(a) - topOf(b))) {
    const at = out.findIndex((other) => {
      const room = topOf(group) - bottomOf(other);
      if (room < -MEET || room > APART) return false;
      const shared = group.upright.filter((line) =>
        other.upright.some((one) => Math.abs(one.at - line.at) <= OFF * 1.5),
      ).length;
      const fewer = Math.min(group.upright.length, other.upright.length);
      return shared >= 2 && shared >= fewer * SHARED;
    });
    const other = out[at];
    if (other === undefined) out.push(group);
    else
      out[at] = {
        upright: [...other.upright, ...group.upright],
        across: [...other.across, ...group.across],
      };
  }
  return out;
}

function closed(group: Group, clusters: readonly Cluster[]): LinedTable | undefined {
  const [top, bottom] = [topOf(group), bottomOf(group)];
  const meets = ({ at, from, to }: Line) =>
    group.across.filter(
      (line) =>
        at >= line.from - MEET &&
        at <= line.to + MEET &&
        line.at >= from - MEET &&
        line.at <= to + MEET,
    ).length;
  const lengthAt = (x: number) =>
    group.upright
      .filter(({ at }) => Math.abs(at - x) <= OFF * 1.5)
      .reduce((sum, { from, to }) => sum + to - from, 0);
  const upright = group.upright.filter(
    (line) => lengthAt(line.at) >= (bottom - top) * LEAST || meets(line) >= 2,
  );
  if (upright.length === 0) return undefined;
  const lefts = [...upright.map(({ at }) => at), ...group.across.map(({ from }) => from)];
  const rights = [...upright.map(({ at }) => at), ...group.across.map(({ to }) => to)];
  const inner: Box = [Math.min(...lefts), top, Math.max(...rights), bottom];
  const [left, right] = withNames(inner, clusters);
  const hasLineAt = (y: number) =>
    group.across.some(
      ({ at, from, to }) => Math.abs(at - y) <= MEET && to - from >= (inner[2] - inner[0]) * SAME,
    );
  const [hasTop, hasBottom] = [hasLineAt(top), hasLineAt(bottom)];
  const ys = group.across.map(({ at }) => at);
  const edges: Line[] = [
    ...(hasTop && left === inner[0] && right === inner[2]
      ? []
      : [{ at: hasTop ? Math.min(...ys) : top, from: left, to: right }]),
    ...(hasBottom && left === inner[0] && right === inner[2]
      ? []
      : [{ at: hasBottom ? Math.max(...ys) : bottom, from: left, to: right }]),
  ];
  const names = namesAcross([left, top, right, bottom], upright, clusters);
  const lines = [
    ...group.across,
    ...edges,
    ...names.flatMap(([above, below]) => [
      { at: above, from: left, to: right },
      { at: below, from: left, to: right },
    ]),
  ];
  const own = onOnePlace(upright).map((line) => reaching(line, lines, (bottom - top) * REACH));
  // The names of groups go over all columns, and these two hold the parts together.
  const sides = [left, right].map((x): Box => [x - HALF, top, x + HALF, bottom]);
  const rules = [
    ...sides,
    ...lines.map(({ at, from, to }): Box => {
      const [start, end] = [snapped(from, own, at), snapped(to, own, at)];
      return [
        Math.abs(start - left) <= MEET ? left : start,
        at - HALF,
        Math.abs(end - right) <= MEET ? right : end,
        at + HALF,
      ];
    }),
    ...own
      .flatMap((line) => parted(line, names, lines))
      .map(({ at, from, to }): Box => [at - HALF, from, at + HALF, to]),
  ];
  return { box: [left, top, right, bottom], rules };
}

/** A line goes on to the next one across, above it and below it. */
function reaching(line: Line, across: readonly Line[], most: number): Line {
  const ys = across
    .filter(({ from, to }) => line.at >= from - MEET && line.at <= to + MEET)
    .map(({ at }) => at);
  const above = Math.max(...ys.filter((y) => y <= line.from + MEET));
  const below = Math.min(...ys.filter((y) => y >= line.to - MEET));
  return {
    ...line,
    from: line.from - above <= most ? above : line.from,
    to: below - line.to <= most ? below : line.to,
  };
}

/** Where a line meets another that stands there, or nearly does. */
function snapped(value: number, others: readonly Line[], along: number): number {
  const near = others
    .filter(
      ({ at, from, to }) =>
        Math.abs(at - value) <= MEET && along >= from - MEET && along <= to + MEET,
    )
    .sort((a, b) => Math.abs(a.at - value) - Math.abs(b.at - value));
  return near[0]?.at ?? value;
}

/** Pieces of one line stand at one place, and what is between them belongs to it. */
function onOnePlace(upright: readonly Line[]): Line[] {
  const out: Line[] = [];
  for (const line of upright.toSorted((a, b) => a.from - b.from)) {
    const at = out.findLastIndex(
      (other) => Math.abs(other.at - line.at) <= OFF * 1.5 && line.from - other.to <= APART,
    );
    const other = out[at];
    if (other === undefined) out.push(line);
    else out[at] = { ...other, to: Math.max(other.to, line.to) };
  }
  return out;
}

/** An upright line without its parts beside a name that goes over all columns, with its ends where it meets one. */
function parted(line: Line, names: readonly Range[], across: readonly Line[]): Line[] {
  let parts = [line];
  for (const [above, below] of names)
    parts = parts.flatMap((own) =>
      own.to <= above || own.from >= below
        ? [own]
        : [
            { ...own, to: above },
            { ...own, from: below },
          ].filter(({ from, to }) => to - from > OFF),
    );
  return parts.map(({ at, from, to }) => ({
    at,
    from: snapped(from, across, at),
    to: snapped(to, across, at),
  }));
}

type Range = readonly [from: number, to: number];

/**
 * The names of groups that stand over the columns: lines of text that go through places where an upright line
 * would be, while no such line is drawn there.
 */
function namesAcross(
  [left, top, right, bottom]: Box,
  upright: readonly Line[],
  clusters: readonly Cluster[],
): Range[] {
  const places = onOnePlace(upright);
  const inside = clusters.filter((one) => {
    const [x, y] = [(one.left + one.right) / 2, (one.top + one.bottom) / 2];
    return isInk(one) && x > left && x < right && y > top && y < bottom;
  });
  return rowsOf(inside).flatMap((parts): Range[] => {
    const ink = parts.flat().filter(isInk);
    const [above, below] = [
      Math.min(...ink.map((one) => one.top)),
      Math.max(...ink.map((one) => one.bottom)),
    ];
    const middle = (above + below) / 2;
    const isDrawn = (x: number) =>
      upright.some(
        ({ at, from, to }) => Math.abs(at - x) <= OFF * 1.5 && from < middle && to > middle,
      );
    const isCrossing = parts.some((part) => {
      const [from, to] = [
        Math.min(...part.map((one) => one.left)),
        Math.max(...part.map((one) => one.right)),
      ];
      return places.some(
        ({ at, from: start, to: end }) =>
          at > from + 1 && at < to - 1 && start < middle && end > middle && !isDrawn(at),
      );
    });
    return isCrossing && parts.length === 1 ? [[above - 1, below + 1]] : [];
  });
}

/**
 * Some tables have no line beside the names of their rows, and none above them. They stand beside the figures,
 * line by line, where no other column has names.
 */
function withNames(box: Box, clusters: readonly Cluster[]): Range {
  const [left, top, right, bottom] = box;
  const beside = rowsOf(
    clusters.filter(
      (one) => (one.top + one.bottom) / 2 > top && (one.top + one.bottom) / 2 < bottom,
    ),
  );
  const rows = beside.map((parts) => {
    const edges = parts.map((part) => ({
      from: Math.min(...part.map((one) => one.left)),
      to: Math.max(...part.map((one) => one.right)),
      hasLetters: /\p{L}{3}/u.test(part.map(({ text }) => text).join('')),
    }));
    return {
      inside: edges.filter(({ from, to }) => (from + to) / 2 > left && (from + to) / 2 < right),
      before: edges.filter(({ from, to }) => (from + to) / 2 <= left && to <= left + MEET),
      after: edges.filter(({ from, to }) => (from + to) / 2 >= right && from >= right - MEET),
    };
  });
  const filled = rows.filter(({ inside }) => inside.length > 0);
  // Names inside, and it has them already.
  if (
    filled.filter(({ inside }) => inside.some(({ hasLetters }) => hasLetters)).length >
    filled.length / 2
  )
    return [left, right];
  const hasNames = (side: 'before' | 'after') =>
    filled.length >= 3 &&
    filled.filter((row) => row[side].some(({ hasLetters }) => hasLetters)).length >=
      filled.length * SHARED;
  const outer = (side: 'before' | 'after') => rows.flatMap((row) => row[side]);
  if (hasNames('before')) return [Math.min(...outer('before').map(({ from }) => from)) - 2, right];
  if (hasNames('after')) return [left, Math.max(...outer('after').map(({ to }) => to)) + 2];
  return [left, right];
}
