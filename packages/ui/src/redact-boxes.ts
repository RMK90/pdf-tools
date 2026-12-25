import type { Elsewhere, RedactMark } from '@pdf-tools/pdf-core';
import type { PageShape } from './pages.ts';
import type { Box } from './placement.ts';

/** The boxes that were drawn. What is under them goes. */
export interface RedactBoxes {
  readonly boxes: readonly RedactBox[];
  readonly selected: number | undefined;
  readonly lastKey: number;
}
export interface RedactBox {
  readonly key: number;
  readonly page: number;
  /** In points of the page as it is seen. */
  readonly box: Box;
}
type NewBox = Omit<RedactBox, 'key'>;
interface Point {
  readonly x: number;
  readonly y: number;
}

export const noBoxes: RedactBoxes = { boxes: [], selected: undefined, lastKey: 0 };

/** In points. A press that moves less was a click, and no box gets thinner. */
const SMALLEST = 4;

/** Undefined while it is too small to be meant. */
export function boxBetween(from: Point, to: Point, page: PageShape): Box | undefined {
  const [x, right] = [from.x, to.x].map((value) => within(value, page.width)).toSorted(up);
  const [y, bottom] = [from.y, to.y].map((value) => within(value, page.height)).toSorted(up);
  if (x === undefined || right === undefined || y === undefined || bottom === undefined) return;
  const box = { x, y, width: right - x, height: bottom - y };
  return box.width < SMALLEST || box.height < SMALLEST ? undefined : box;
}

/** Moves the lower right corner. The upper left one stays. */
export function resizeBox(box: Box, by: Point, page: PageShape): Box {
  const grown = (size: number, more: number, room: number) =>
    Math.min(Math.max(size + more, SMALLEST), room);
  return {
    ...box,
    width: grown(box.width, by.x, page.width - box.x),
    height: grown(box.height, by.y, page.height - box.y),
  };
}

export function addBoxes(state: RedactBoxes, added: readonly NewBox[]): RedactBoxes {
  const lastKey = state.lastKey + added.length;
  const boxes = added.map((one, index) => ({ ...one, key: state.lastKey + index + 1 }));
  return { boxes: [...state.boxes, ...boxes], selected: lastKey, lastKey };
}

export const changeBox = (state: RedactBoxes, key: number, box: Box): RedactBoxes => ({
  ...state,
  boxes: state.boxes.map((one) => (one.key === key ? { ...one, box } : one)),
  selected: key,
});

export const removeBox = (state: RedactBoxes, key: number): RedactBoxes => ({
  ...state,
  boxes: state.boxes.filter((one) => one.key !== key),
  selected: undefined,
});

/** For the engine: in shares of each page. */
export function redactMarks(state: RedactBoxes, shapes: readonly PageShape[]): RedactMark[] {
  return state.boxes.flatMap(({ page, box }) => {
    const shape = shapes[page];
    if (shape === undefined) return [];
    const { width, height } = shape;
    return {
      page,
      box: {
        x: box.x / width,
        y: box.y / height,
        width: box.width / width,
        height: box.height / height,
      },
    };
  });
}

export interface PlaceGroup {
  readonly text: string;
  readonly places: readonly Elsewhere[];
}

/** One entry for all places with the same words, in the order they came. */
export function groupPlaces(places: readonly Elsewhere[]): PlaceGroup[] {
  const groups = Map.groupBy(places, ({ text }) => text.toLocaleLowerCase('en'));
  return [...groups.values()].map((own) => ({ text: own[0]?.text ?? '', places: own }));
}

const within = (value: number, most: number) => Math.min(Math.max(value, 0), most);
const up = (one: number, other: number) => one - other;
