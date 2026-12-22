import type { SeenBox } from '@pdf-tools/pdf-core';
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

export type CropProblem = 'crop.needsSome' | 'crop.nothingLeft';

export function cropProblem(
  options: OptionValues,
  shapes: readonly PageShape[],
  pages: readonly number[],
): CropProblem | undefined {
  if (options['how'] === 'trim') return undefined;
  const margins = marginsOf(options);
  if (SIDES.every((side) => margins[side] === 0)) return 'crop.needsSome';
  const isGone = (page: number) => {
    const shape = shapes[page];
    return shape !== undefined && marginBox(shape, margins) === undefined;
  };
  return pages.some(isGone) ? 'crop.nothingLeft' : undefined;
}
