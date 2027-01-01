import {
  areaOf,
  boxWay,
  LINES,
  lineWays,
  NOTE_SIZE,
  ovalWay,
  tipReach,
  type Fill,
  type LineName,
  type PageAnnotation,
  type RemoteContent,
  type StampName,
  type Way,
} from '@pdf-tools/pdf-core';
import { smoothStroke } from '../../ink.ts';
import type { DrawnInput, Thumbnail } from '../../model.ts';
import type { PageShape } from '../../pages.ts';
import { besideBox, newKey, type Box } from '../../placement.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';
import { placedOn, placeInFile, type OnPage, type TurnedPage } from '../../turned.ts';

/** What the tab "Draw" puts on pages (docs/tools/edit-pdf-draw.md). For one file. */
export const MAX_DRAWN = 500;
export const MAX_NOTE = 1000;
const MAX_STEPS = 100;

type Spot = readonly [x: number, y: number];

export interface LineStyle {
  readonly colour: TextColour;
  readonly line: LineName;
}

/** Something of a size of its own, which can go on any number of pages. */
export interface Made {
  readonly id: number;
  readonly name: StampName;
  readonly content: RemoteContent;
  readonly picture: Thumbnail;
  readonly size: readonly [width: number, height: number];
  /** For people who cannot see it on the screen. */
  readonly says?: string;
}

/** Points are shares of the box, so that they follow when it is moved or made larger. */
type Look =
  | (LineStyle & { readonly kind: 'pen'; readonly strokes: readonly Way[] })
  | (LineStyle & { readonly kind: 'line' | 'arrow'; readonly from: Spot; readonly to: Spot })
  | (LineStyle & { readonly kind: 'box' | 'oval'; readonly fill?: Fill })
  | { readonly kind: 'note'; readonly colour: TextColour; readonly text: string }
  | { readonly kind: 'stamp'; readonly made: number };

/** On the page as it is turned when it is put there. */
export type NewDrawing = Look & {
  /** Of the points themselves, without the thickness of the line. */
  readonly box: Box;
};
export type Drawing = NewDrawing &
  OnPage & {
    readonly key: number;
    /** Its number in the file, which it keeps when the page moves. */
    readonly page: number;
  };

export interface DrawState {
  /** Lives as long as the file is open, and is stored nowhere. */
  readonly made: readonly Made[];
  readonly items: readonly Drawing[];
  readonly past: readonly (readonly Drawing[])[];
  readonly future: readonly (readonly Drawing[])[];
  /** Changes of one group are one step, such as a drag. */
  readonly group: string | undefined;
  /** The page that is open. */
  readonly page: number;
}

export const emptyDrawn: DrawState = {
  ...{ made: [], items: [], past: [], future: [], group: undefined, page: 0 },
};

export function change(state: DrawState, items: readonly Drawing[], group?: string): DrawState {
  const isSame = group !== undefined && group === state.group;
  const past = isSame ? state.past : [...state.past, state.items].slice(-MAX_STEPS);
  return { ...state, items, past, future: [], group };
}

/** What was made stays at hand, to be placed again. */
export function undoDrawn(state: DrawState, way: 'undo' | 'redo'): DrawState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const items = state[from].at(-1);
  if (items === undefined) return state;
  const [old, now] = [new Set(state.items), new Set(items)];
  const changed = items.find((one) => !old.has(one)) ?? state.items.find((one) => !now.has(one));
  return {
    ...state,
    items,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.items],
    group: undefined,
    page: changed?.page ?? state.page,
  };
}

export const isFull = ({ items }: DrawState): boolean => items.length >= MAX_DRAWN;

export function addDrawing(
  state: DrawState,
  page: number,
  on: TurnedPage,
  shape: NewDrawing,
  key = newKey(),
): DrawState {
  if (isFull(state)) return state;
  return change(state, [...state.items, { ...shape, key, page, ...placedOn(on) }]);
}

/** Another one like it, beside it. The page is the one that it counts from. */
export function duplicateDrawing(
  state: DrawState,
  key: number,
  copy: number,
  page: PageShape,
): DrawState {
  const item = state.items.find((one) => one.key === key);
  if (item === undefined || isFull(state)) return state;
  return change(state, [...state.items, { ...item, key: copy, box: besideBox(item.box, page) }]);
}

/**
 * A stroke that begins this near to the drawing before it goes on with that one, in points. On a page that is shown
 * smaller than that, it is as many pixels: a hand writes as large on a phone.
 */
const NEAR = 24;
/** The curve is worked out in units this small, so that small letters keep their form. */
const FINE = 4;

/**
 * A stroke of the pen. Letters and signs are made of several, which belong together: they are moved as one.
 * Each is a step of its own for undo.
 */
export function addStroke(
  state: DrawState,
  page: number,
  on: TurnedPage,
  points: readonly Spot[],
  { colour, line }: LineStyle,
  /** How many points of the page a pixel of the screen shows. */
  pixel = 1,
): DrawState {
  const way = smoothWay(points);
  const last = state.items.at(-1);
  const goesOn =
    last?.kind === 'pen' &&
    last.page === page &&
    (last.on?.by ?? 0) === on.by &&
    last.colour === colour &&
    last.line === line &&
    distance(last.box, areaOf([way])) <= NEAR * Math.max(1, pixel);
  if (!goesOn) {
    return addDrawing(state, page, on, { kind: 'pen', colour, line, ...penOf([way]) });
  }
  const ways = [...last.strokes.map((stroke) => scaled(stroke, last.box)), way];
  return change(state, [...state.items.slice(0, -1), { ...last, ...penOf(ways) }]);
}

/** The line that is seen while it is drawn, and the one that is saved. */
export function smoothWay(points: readonly Spot[]): Way {
  const { start, curves } = smoothStroke(points.map(([x, y]) => [x * FINE, y * FINE] as const));
  const small = (value: number) => value / FINE;
  return {
    start: [small(start[0]), small(start[1])],
    curves: curves.map(
      ([a, b, c, d, x, y]) => [small(a), small(b), small(c), small(d), small(x), small(y)] as const,
    ),
  };
}

function penOf(ways: readonly Way[]): { readonly strokes: readonly Way[]; readonly box: Box } {
  const box = areaOf(ways);
  // Flat ones have no height to take a share of.
  const [across, down] = [box.width || 1, box.height || 1];
  const share = {
    x: (value: number) => (value - box.x) / across,
    y: (value: number) => (value - box.y) / down,
  };
  return { box, strokes: ways.map((way) => mapped(way, share)) };
}

const scaled = (way: Way, box: Box): Way =>
  mapped(way, {
    x: (value) => box.x + value * box.width,
    y: (value) => box.y + value * box.height,
  });

const mapped = (
  { start, curves, ...rest }: Way,
  { x, y }: Readonly<Record<'x' | 'y', (value: number) => number>>,
): Way => ({
  ...rest,
  start: [x(start[0]), y(start[1])],
  curves: curves.map(([a, b, c, d, e, f]) => [x(a), y(b), x(c), y(d), x(e), y(f)] as const),
});

/** Between the nearest sides of two boxes. */
const distance = (one: Box, other: Box) =>
  Math.hypot(
    Math.max(0, one.x - (other.x + other.width), other.x - (one.x + one.width)),
    Math.max(0, one.y - (other.y + other.height), other.y - (one.y + one.height)),
  );

/** A press that moves less than this, in points, draws nothing. */
const LEAST = 4;

/** What a drag from one place to another makes. */
export function shapeBetween(
  kind: 'line' | 'arrow' | 'box' | 'oval',
  from: Spot,
  end: Spot,
  { width, height }: PageShape,
  { colour, line, fill }: LineStyle & { readonly fill?: Fill | undefined },
): NewDrawing | undefined {
  const to = [between(end[0], width), between(end[1], height)] as const;
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < LEAST) return undefined;
  const box = {
    x: Math.min(from[0], to[0]),
    y: Math.min(from[1], to[1]),
    width: Math.abs(to[0] - from[0]),
    height: Math.abs(to[1] - from[1]),
  };
  const style = { colour, line };
  if (kind === 'line' || kind === 'arrow') {
    const share = ([x, y]: Spot): Spot => [x > box.x ? 1 : 0, y > box.y ? 1 : 0];
    return { kind, ...style, box, from: share(from), to: share(to) };
  }
  return { kind, ...style, box, ...(fill === undefined ? {} : { fill }) };
}
const between = (value: number, most: number) => Math.max(0, Math.min(value, most));

/** A thin line can still be taken hold of. */
const LEAST_ROOM = 5;

/** How far something reaches out of the box of its points. */
export function roomOf(item: NewDrawing): number {
  switch (item.kind) {
    case 'pen':
    case 'line':
      return Math.max(LINES[item.line] / 2, LEAST_ROOM);
    case 'arrow':
      return Math.max(LINES[item.line] / 2 + tipReach(LINES[item.line]), LEAST_ROOM);
    case 'box':
    case 'oval':
      return LINES[item.line] / 2;
    case 'note':
    case 'stamp':
      return 0;
  }
}

/** The box that is seen, and taken hold of. */
export function boxAround(item: NewDrawing): Box {
  const [{ x, y, width, height }, room] = [item.box, roomOf(item)];
  return { x: x - room, y: y - room, width: width + 2 * room, height: height + 2 * room };
}

/** The same thing in another box around it. Its line stays as thick as it is. */
export function placedAt<Kind extends NewDrawing>(item: Kind, around: Box): Kind {
  if (item.kind === 'note') return { ...item, box: { ...item.box, x: around.x, y: around.y } };
  const room = roomOf(item);
  // What is flat stays flat.
  const inner = (side: number, before: number) => (before === 0 ? 0 : Math.max(1, side - 2 * room));
  const box = {
    x: around.x + room,
    y: around.y + room,
    width: inner(around.width, item.box.width),
    height: inner(around.height, item.box.height),
  };
  return { ...item, box };
}

/** Without a fill there is no name of one, and only the line can be taken hold of. */
export function refilled(item: Extract<Drawing, { kind: 'box' | 'oval' }>, fill?: Fill): Drawing {
  const { fill: before, ...rest } = item;
  if (before === fill) return item;
  return fill === undefined ? rest : { ...rest, fill };
}

/** Of a square of a code, in points: about 0.4 mm, which a phone still tells apart on paper. */
const LEAST_SQUARE = 1.1;
const AROUND_CODE = 8;
/** No code is made smaller than a phone can read. */
export const leastWidth = (content: RemoteContent): number =>
  content.type === 'code' ? (content.rows.length + AROUND_CODE) * LEAST_SQUARE : 0;

/** The lines of something, on its page. The screen and the file have them from here. */
export function waysOf(item: NewDrawing): readonly Way[] {
  const { box } = item;
  switch (item.kind) {
    case 'pen':
      return item.strokes.map((stroke) => scaled(stroke, box));
    case 'line':
    case 'arrow':
      return lineWays(
        spotIn(item.from, box),
        spotIn(item.to, box),
        LINES[item.line],
        item.kind === 'arrow',
      );
    case 'box':
      return [boxWay(box)];
    case 'oval':
      return [ovalWay(box)];
    case 'note':
    case 'stamp':
      return [];
  }
}
const spotIn = ([x, y]: Spot, box: Box): Spot => [box.x + x * box.width, box.y + y * box.height];

/** A note without words would be a sign that says nothing. */
export const isSaved = (item: Drawing): boolean => item.kind !== 'note' || item.text.trim() !== '';

/** What the work needs: every stamp once, and all that is drawn, as it stands in the file. */
export function drawnInput({ made, items }: DrawState): DrawnInput {
  const used = made.filter(({ id }) =>
    items.some((item) => item.kind === 'stamp' && item.made === id),
  );
  return {
    contents: used.map(({ content }) => content),
    annotations: items.filter(isSaved).flatMap((item) => annotationOf(item, used)),
  };
}

function annotationOf(item: Drawing, used: readonly Made[]): PageAnnotation[] {
  const { page, box, kind } = item;
  const place = (x: number, y: number) => placeInFile(item, { x, y });
  const at = (x: number, y: number) => place(x, y).at;
  const { at: corner, rotation = 0 } = place(box.x, box.y);
  switch (kind) {
    case 'pen': {
      const strokes = waysOf(item).map(({ start, curves }) => ({
        start: at(...start),
        curves: curves.map(
          ([a, b, c, d, x, y]) => [...at(a, b), ...at(c, d), ...at(x, y)] as const,
        ),
      }));
      return [{ page, kind: 'ink', ...lookOf(item), strokes }];
    }
    case 'line':
    case 'arrow': {
      const [from, to] = [spotIn(item.from, box), spotIn(item.to, box)];
      return [{ page, kind, ...lookOf(item), from: at(...from), to: at(...to) }];
    }
    case 'box':
    case 'oval': {
      const other = at(box.x + box.width, box.y + box.height);
      const area = {
        x: Math.min(corner[0], other[0]),
        y: Math.min(corner[1], other[1]),
        width: Math.abs(corner[0] - other[0]),
        height: Math.abs(corner[1] - other[1]),
      };
      const fill = item.fill === undefined ? {} : { fill: item.fill };
      return [{ page, kind, ...lookOf(item), area, ...fill }];
    }
    case 'note': {
      const color = TEXT_COLOURS[item.colour];
      const turned = rotation === 0 ? {} : { rotation };
      return [{ page, kind, color, at: corner, ...turned, text: item.text }];
    }
    case 'stamp': {
      const content = used.findIndex(({ id }) => id === item.made);
      const own = used[content];
      if (own === undefined) return [];
      const { name } = own;
      return [
        {
          ...{ page, kind, content, at: corner, size: [box.width, box.height], name },
          ...(rotation === 0 ? {} : { rotation }),
        },
      ];
    }
  }
}

const lookOf = ({ colour, line }: LineStyle) => ({
  color: TEXT_COLOURS[colour],
  line: LINES[line],
});

/** For what is put in the middle of the page with a button. */
export function shapeAt(
  kind: 'line' | 'arrow' | 'box' | 'oval' | 'note',
  [x, y]: Spot,
  page: PageShape,
  style: LineStyle & { readonly fill?: Fill | undefined },
): NewDrawing | undefined {
  if (kind === 'note') {
    const half = NOTE_SIZE / 2;
    const box = {
      x: between(x - half, page.width - NOTE_SIZE),
      y: between(y - half, page.height - NOTE_SIZE),
      width: NOTE_SIZE,
      height: NOTE_SIZE,
    };
    return { kind, colour: style.colour, text: '', box };
  }
  const across = Math.min(60, page.width / 4);
  const down = kind === 'line' || kind === 'arrow' ? 0 : Math.min(30, page.height / 4);
  const from = [between(x - across, page.width), between(y - down, page.height)] as const;
  return shapeBetween(kind, from, [from[0] + 2 * across, from[1] + 2 * down], page, style);
}
