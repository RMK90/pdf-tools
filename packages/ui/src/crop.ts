import type { PageCrop, SeenBox } from '@pdf-tools/pdf-core';
import type { OptionValues } from './model.ts';
import type { PageShape } from './pages.ts';
import type { Box } from './placement.ts';

const POINTS_PER_MM = 72 / 25.4;
/** The engine leaves pages alone that would get smaller than this, in points. */
const LEAST = 3;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;

/** What is taken off each side of a page as people see it, in millimetres. */
export type Margins = Readonly<Record<(typeof SIDES)[number], number>>;

export const marginsOf = (options: OptionValues): Margins => {
  const side = (name: string) => Number(options[name] ?? 0);
  return { top: side('top'), right: side('right'), bottom: side('bottom'), left: side('left') };
};

/** What is left of a page. Undefined if that is nothing. */
export function marginBox({ width, height }: PageShape, margins: Margins): SeenBox | undefined {
  const [x, y] = [margins.left * POINTS_PER_MM, margins.top * POINTS_PER_MM];
  const wide = width - x - margins.right * POINTS_PER_MM;
  const high = height - y - margins.bottom * POINTS_PER_MM;
  return wide < LEAST || high < LEAST ? undefined : [x, y, wide, high];
}

/** The margins around a box drawn on a page, in tenths of a millimetre. */
export function boxToMargins({ x, y, width, height }: Box, page: PageShape): Margins {
  const millimetres = (points: number) =>
    Math.max(0, Math.round((points / POINTS_PER_MM) * 10) / 10);
  return {
    top: millimetres(y),
    right: millimetres(page.width - x - width),
    bottom: millimetres(page.height - y - height),
    left: millimetres(x),
  };
}

/**
 * What stays of the pages. A drawn box is a share of a page, so that it fits pages of any size. All
 * pages have the same one, except those with a box of their own.
 */
export interface CropState {
  readonly how: 'box' | 'margins' | 'trim';
  /** Undefined until one is drawn: all of the page stays. */
  readonly shared: Box | undefined;
  /** By page, counted from 0. */
  readonly own: ReadonlyMap<number, Box>;
}
export const noCrop: CropState = { how: 'box', shared: undefined, own: new Map() };

const WHOLE: Box = { x: 0, y: 0, width: 1, height: 1 };

export const shareOf = ({ x, y, width, height }: Box, page: PageShape): Box => ({
  x: x / page.width,
  y: y / page.height,
  width: width / page.width,
  height: height / page.height,
});
export const boxOf = ({ x, y, width, height }: Box, page: PageShape): Box => ({
  x: x * page.width,
  y: y * page.height,
  width: width * page.width,
  height: height * page.height,
});

/** The share of a page that its box keeps. */
export const shownShare = (state: CropState, page: number): Box =>
  state.own.get(page) ?? state.shared ?? WHOLE;

/** A box drawn on a page counts for all of them, unless that page has its own. */
export function setCropBox(state: CropState, page: number, box: Box): CropState {
  if (!state.own.has(page)) return { ...state, how: 'box', shared: box };
  return { ...state, how: 'box', own: new Map(state.own).set(page, box) };
}

export function setCropScope(state: CropState, page: number, scope: 'all' | 'one'): CropState {
  const own = new Map(state.own);
  if (scope === 'one') own.set(page, shownShare(state, page));
  else own.delete(page);
  return { ...state, how: 'box', own };
}

/** The box of one page becomes that of every page. */
export const useCropOnAll = (state: CropState, page: number): CropState => ({
  how: 'box',
  shared: shownShare(state, page),
  own: new Map(),
});

export interface CropPlan {
  readonly crops: readonly PageCrop[];
  /** Pages that the margins leave nothing of. They stay as they are. */
  readonly nothingLeft: readonly number[];
}

/** What each of these pages will show. Not for trimming, where the content decides. */
export function cropPlan(
  state: CropState,
  margins: Margins,
  shapes: readonly PageShape[],
  pages: readonly number[],
): CropPlan {
  const crops: PageCrop[] = [];
  const nothingLeft: number[] = [];
  const isNone = SIDES.every((side) => margins[side] === 0);
  for (const page of pages) {
    const shape = shapes[page];
    if (shape === undefined) continue;
    if (state.how === 'margins') {
      const box = isNone ? undefined : marginBox(shape, margins);
      if (box !== undefined) crops.push({ page, box });
      else if (!isNone) nothingLeft.push(page);
      continue;
    }
    const share = shownShare(state, page);
    if (share.width >= 1 && share.height >= 1) continue;
    const { x, y, width, height } = boxOf(share, shape);
    crops.push({ page, box: [x, y, width, height] });
  }
  return { crops, nothingLeft };
}

export type CropProblem = 'crop.needsSome' | 'crop.nothingLeft';

export function cropProblem(
  state: CropState,
  margins: Margins,
  shapes: readonly PageShape[],
  pages: readonly number[],
): CropProblem | undefined {
  if (state.how === 'trim') return undefined;
  const { crops, nothingLeft } = cropPlan(state, margins, shapes, pages);
  if (crops.length > 0) return undefined;
  return nothingLeft.length > 0 ? 'crop.nothingLeft' : 'crop.needsSome';
}
