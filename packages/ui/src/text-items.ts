import {
  directionOf,
  markContent,
  MARK_SIZE,
  type Mark,
  type RemoteContent,
} from '@pdf-tools/pdf-core';
import type { StampInput } from './model.ts';
import type { PageShape } from './pages.ts';
import { besideBox, type Box } from './placement.ts';
import { placeInFile, type OnPage } from './turned.ts';

/** For one file, and for one box of text. */
export const MAX_ITEMS = 500;
export const MAX_LETTERS = 1000;
/** Of letters, in points. */
export const SIZES = { min: 6, max: 72 } as const;
/** How many actions can be undone. */
const MAX_STEPS = 100;
/** A box of text always has at least this much room, in points. */
const LEAST_ROOM = 60;
/** Lines are this many times as high as their letters, as the engine lays them out. */
export const LINE_HEIGHT = 1.6;
/** Marks are a little larger than the letters beside them. */
const MARK_SHARE = 1.2;

/** Dark enough to be read on white paper. */
export const TEXT_COLOURS = {
  black: [0, 0, 0],
  blue: [0.05, 0.15, 0.6],
  red: [0.7, 0.05, 0.05],
  green: [0.05, 0.38, 0.15],
} as const;
export type TextColour = keyof typeof TEXT_COLOURS;
export const alignments = ['start', 'center', 'end'] as const;
export type Alignment = (typeof alignments)[number];

export interface Spot {
  readonly x: number;
  readonly y: number;
}

interface Item extends OnPage {
  readonly key: number;
  /** Counted from 0. */
  readonly page: number;
  /** In points. For a mark, the length of its sides. */
  readonly size: number;
  readonly colour: TextColour;
}

export interface TextBox extends Item {
  readonly kind: 'text';
  /** The top of the box, at the side that stays when the text grows. */
  readonly at: Spot;
  readonly text: string;
  readonly align: Alignment;
  /** The whole box. Marks have no bold. */
  readonly isBold: boolean;
  readonly hasPaper: boolean;
  /** Longer lines are broken, in points. */
  readonly wrap: number;
  /** Pulled to this width at a side, in points. Without it the box is as wide as its words. */
  readonly width?: number;
}

export interface MarkItem extends Item {
  readonly kind: Mark;
  /** Its top left corner. */
  readonly at: Spot;
}

export type TextItem = TextBox | MarkItem;
export type ItemStyle = Pick<TextBox, 'size' | 'colour' | 'align' | 'isBold' | 'hasPaper'>;
/** Of a drawn text, as multiples of the size of its letters. */
export type Extent = readonly [width: number, height: number];

export interface TextState {
  readonly items: readonly TextItem[];
  readonly past: readonly (readonly TextItem[])[];
  readonly future: readonly (readonly TextItem[])[];
  /** Changes of one group are one action, such as a drag or typing in a box. */
  readonly group: string | undefined;
  /** The page that is shown, counted from 0. */
  readonly page: number;
}

export const emptyText: TextState = {
  items: [],
  past: [],
  future: [],
  group: undefined,
  page: 0,
};

/** Something new where the page was clicked. Text has its first line there, a mark its middle. */
export function newItem(
  kind: TextItem['kind'],
  key: number,
  page: number,
  { x, y }: Spot,
  { size, colour, ...ofText }: ItemStyle,
  shape: PageShape,
): TextItem {
  if (kind === 'text') {
    const top = between(y - (size * LINE_HEIGHT) / 2, 0, shape.height - size * LINE_HEIGHT);
    const at = { x, y: top };
    const { align, isBold, hasPaper } = ofText;
    const style = { size, colour, align, isBold, hasPaper };
    return { key, page, kind, at, text: '', ...style, wrap: shape.width };
  }
  const side = Math.round(size * MARK_SHARE);
  const at = {
    x: between(x - side / 2, 0, shape.width - side),
    y: between(y - side / 2, 0, shape.height - side),
  };
  return { key, page, kind, at, size: side, colour };
}

/** Which side of a text stays where it is when the text grows: 0 for left, 1 for right. */
export function sideOf({ text, align }: Pick<TextBox, 'text' | 'align'>): 0 | 0.5 | 1 {
  if (align === 'center') return 0.5;
  return (directionOf(text) === 'rtl') === (align === 'start') ? 1 : 0;
}

/** Text with all the room there is up to the edge of the page, and never too little. */
export function fitted(item: TextBox, { width }: PageShape): TextBox {
  const side = sideOf(item);
  if (item.width !== undefined) {
    const own = Math.min(item.width, width);
    const x = between(item.at.x, own * side, width - own * (1 - side));
    return { ...item, at: { ...item.at, x }, width: own, wrap: own };
  }
  const least = Math.min(LEAST_ROOM, width);
  const x = between(item.at.x, least * side, width - least * (1 - side));
  const room = side === 0.5 ? 2 * Math.min(x, width - x) : side === 1 ? x : width - x;
  return { ...item, at: { ...item.at, x }, wrap: room };
}

export function boxOf(item: TextItem, extent: Extent | undefined): Box {
  const words = wordsOf(item, extent);
  if (item.kind !== 'text' || item.width === undefined) return words;
  return { ...words, x: item.at.x - sideOf(item) * item.width, width: item.width };
}

/** What is drawn. In a box with a width of its own, the words can take less of it. */
export function wordsOf(item: TextItem, extent: Extent | undefined): Box {
  const { at, size } = item;
  if (item.kind !== 'text') return { ...at, width: size, height: size };
  const [width, height] = (extent ?? [0, 0]).map((part) => part * size) as [number, number];
  return { x: at.x - sideOf(item) * width, y: at.y, width, height };
}

/** Pulled at a side: the letters stay as large as they are, and the lines break elsewhere. */
export function widened(item: TextBox, { x, y, width }: Box): TextBox {
  return { ...item, at: { x: x + sideOf(item) * width, y }, width, wrap: width };
}

/** Other words, which can begin at the other side. A box with a width of its own stays where it is. */
export function retyped(item: TextBox, text: string): TextBox {
  const after = { ...item, text };
  if (item.width === undefined) return after;
  const x = item.at.x + (sideOf(after) - sideOf(item)) * item.width;
  return { ...after, at: { ...item.at, x } };
}

/** Where a box was dragged to, or how large it was made. The letters grow with their box. */
export function resized<Kind extends TextItem>(
  item: Kind,
  box: Box,
  extent: Extent | undefined,
): Kind {
  const scale = box.width / boxOf(item, extent).width;
  const size = item.size * scale;
  if (item.kind !== 'text') return { ...item, size, at: { x: box.x, y: box.y } };
  const at = { x: box.x + sideOf(item) * box.width, y: box.y };
  const width = item.width === undefined ? {} : { width: item.width * scale };
  return { ...item, size, wrap: item.wrap * scale, ...width, at };
}

export function realigned(item: TextBox, align: Alignment, extent: Extent | undefined): TextBox {
  const { x, width } = boxOf(item, extent);
  const after = { ...item, align };
  return { ...after, at: { ...item.at, x: x + sideOf(after) * width } };
}

export function contentOf(item: TextItem): RemoteContent {
  const color = TEXT_COLOURS[item.colour];
  if (item.kind !== 'text') return markContent(item.kind, color);
  const { text, size, align, wrap: maxWidth, isBold, hasPaper } = item;
  const background = hasPaper ? ({ background: [1, 1, 1] } as const) : {};
  return {
    type: 'text',
    text,
    size,
    color,
    direction: 'auto',
    align,
    maxWidth,
    ...(isBold ? { bold: true } : {}),
    ...background,
  };
}

/**
 * The content at one size, and a name for it: a text that only became larger looks the same, so it
 * is drawn once.
 */
export function pictureOf(item: TextItem): {
  readonly name: string;
  readonly content: RemoteContent;
  readonly unit: number;
} {
  if (item.kind !== 'text') {
    return {
      name: `${item.kind} ${item.colour}`,
      content: contentOf(item),
      unit: MARK_SIZE,
    };
  }
  const unit = 20;
  const wrap = (item.wrap * unit) / item.size;
  const content = contentOf({ ...item, size: unit, wrap });
  const { text, colour, align, isBold, hasPaper } = item;
  const name = JSON.stringify([text, colour, align, isBold, hasPaper, wrap.toFixed(2)]);
  return { name, content, unit };
}

/** What the work needs: each thing once, and all its places. */
export function textInput({ items }: TextState): StampInput {
  const contents: RemoteContent[] = [];
  const known = new Map<string, number>();
  const places = items.map((item) => {
    const content = contentOf(item);
    const name = JSON.stringify(content);
    const at = known.get(name) ?? contents.push(content) - 1;
    known.set(name, at);
    const { page, size } = item;
    const place = { content: at, page, ...placeInFile(item, item.at), isContent: true };
    return item.kind === 'text'
      ? { ...place, anchor: [sideOf(item), 0] as const }
      : { ...place, size: [size, size] as const };
  });
  return { contents, places };
}

/** Puts an item in the place of the one with its key, or after all others. */
export function upsert(items: readonly TextItem[], item: TextItem): readonly TextItem[] {
  const isKnown = items.some(({ key }) => key === item.key);
  return isKnown ? items.map((one) => (one.key === item.key ? item : one)) : [...items, item];
}

export function change(state: TextState, items: readonly TextItem[], group?: string): TextState {
  const isSame = group !== undefined && group === state.group;
  const past = isSame ? state.past : [...state.past, state.items].slice(-MAX_STEPS);
  return { ...state, items, past, future: [], group };
}

/** Another one like it, beside it. The page is the one that it counts from. */
export function duplicateText(
  state: TextState,
  key: number,
  newKey: number,
  extent: Extent | undefined,
  page: PageShape,
): TextState {
  const item = state.items.find((one) => one.key === key);
  if (item === undefined || state.items.length >= MAX_ITEMS) return state;
  const box = boxOf(item, extent);
  const beside = besideBox(box, page);
  const at = { x: item.at.x + beside.x - box.x, y: item.at.y + beside.y - box.y };
  return change(state, [...state.items, { ...item, key: newKey, at }]);
}

/** A correction by the tool itself, which people cannot undo because they did not do it. */
export function amend(state: TextState, key: number, by: (item: TextItem) => TextItem): TextState {
  return { ...state, items: state.items.map((item) => (item.key === key ? by(item) : item)) };
}

export function undoText(state: TextState, way: 'undo' | 'redo'): TextState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const items = state[from].at(-1);
  if (items === undefined) return state;
  return {
    ...state,
    items,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], state.items],
    group: undefined,
    page: changedPage(state.items, items) ?? state.page,
  };
}

function changedPage(before: readonly TextItem[], after: readonly TextItem[]): number | undefined {
  const [old, now] = [new Set(before), new Set(after)];
  return (after.find((item) => !old.has(item)) ?? before.find((item) => !now.has(item)))?.page;
}

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, Math.max(least, most)));
