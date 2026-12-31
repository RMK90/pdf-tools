import { blocksOfColumns, linedAgain, placedApart, withLastLines } from './at-columns.ts';
import { asGrid } from './banded-grid.ts';
import { forLayout } from './for-layout.ts';
import { drawingsOn } from './drawn.ts';
import { drawnAgain, drawnAtEdges, edgesAndBody, furnitureHere, trueEdges } from './furniture.ts';
import { Ground } from './ground.ts';
import { isUnderLines, withLooks } from './looks.ts';
import { orderlyRead } from './orderly.ts';
import type { PlacedPicture, Shape } from './parts.ts';
import { withLayout } from './with-layout.ts';

/**
 * Everything that only the layout needs. The reader gets it from whoever wants the layout and names none of it
 * itself, so that a build without the layout does not hold its code.
 */
export const layoutReader = {
  groundOf: (shapes: readonly Shape[], pictures: readonly PlacedPicture[]): Ground =>
    new Ground(
      shapes,
      pictures.map(({ box }) => box),
    ),
  asGrid,
  blocksOfColumns,
  drawingsOn,
  drawnAgain,
  drawnAtEdges,
  edgesAndBody,
  forLayout,
  furnitureHere,
  isUnderLines,
  linedAgain,
  orderlyRead,
  placedApart,
  trueEdges,
  withLastLines,
  withLayout,
  withLooks,
};
export type LayoutReader = typeof layoutReader;
