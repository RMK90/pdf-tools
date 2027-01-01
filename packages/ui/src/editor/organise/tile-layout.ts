import type { PageItem, PageShape } from '../../pages.ts';
import { turnShape } from '../../turned.ts';

/**
 * Where the small pages lie: worked out, not measured, so that a file of 2,000 pages needs no more than the pages
 * in view (docs/tools/edit-pdf-pages.md, "The grid"). "Across" counts along the line of text, from its start.
 */

export type TilesKind = 'wide' | 'phone' | 'panel';

export interface TileLayout {
  readonly columns: number;
  /** The room for the picture of a page. */
  readonly box: PageShape;
  /** Between two pages, and between the number of a page and the page below it. */
  readonly gap: { readonly across: number; readonly down: number };
  /** Around all pages. */
  readonly edge: { readonly across: number; readonly down: number };
  /** From the top of one row to that of the next. */
  readonly row: number;
}

/** Of what the box of the grid shows now. */
export interface Seen {
  readonly top: number;
  readonly height: number;
}

interface Rows {
  readonly first: number;
  readonly last: number;
}

/** Below the picture: the number of the page. */
export const NUMBER_HEIGHT = 22;
/** Times its width that a picture gets in height at most. Longer pages are drawn narrower. */
const MAX_RATIO = 1.45;
/** Less, and the numbers of pages that are very wide would stand too close. */
const MIN_RATIO = 0.4;
/** Rows drawn above and below the visible ones, so that scrolling shows no gaps. */
const SPARE_ROWS = 2;

const KINDS: Record<
  TilesKind,
  Pick<TileLayout, 'gap' | 'edge'> & { readonly tile: number; readonly columns?: number }
> = {
  wide: { tile: 150, gap: { across: 36, down: 32 }, edge: { across: 48, down: 36 } },
  phone: {
    ...{ tile: 240, columns: 2 },
    ...{ gap: { across: 32, down: 18 }, edge: { across: 24, down: 20 } },
  },
  panel: {
    ...{ tile: 106, columns: 1 },
    ...{ gap: { across: 0, down: 14 }, edge: { across: 31, down: 18 } },
  },
};

export function layoutOf(kind: TilesKind, width: number, ratio: number): TileLayout {
  const { tile, columns: fixed, gap, edge } = KINDS[kind];
  const room = Math.max(width - 2 * edge.across, 0);
  const columns =
    fixed ?? Math.max(1, Math.floor((room + gap.across) / (tile + gap.across)));
  const across = Math.floor((room - (columns - 1) * gap.across) / columns);
  const box = { width: Math.max(Math.min(tile, across), 1), height: 0 };
  box.height = Math.round(box.width * ratio);
  return { columns, box, gap, edge, row: box.height + NUMBER_HEIGHT + gap.down };
}

/** How much higher than wide the room for a page is, for all pages alike. */
export function ratioOf(items: readonly PageItem[], shapes: readonly PageShape[]): number {
  let most = 0;
  for (const { page, rotation } of items) {
    const shape = shapes[page];
    if (shape === undefined) continue;
    const { width, height } = turnShape(shape, rotation);
    most = Math.max(most, height / width);
  }
  return most === 0 ? Math.SQRT2 : Math.min(Math.max(most, MIN_RATIO), MAX_RATIO);
}

export const rowCountOf = ({ columns }: TileLayout, count: number): number =>
  Math.ceil(count / columns);

/** The height of all rows together. */
export const heightOf = (layout: TileLayout, count: number): number =>
  2 * layout.edge.down + rowCountOf(layout, count) * layout.row - layout.gap.down;

/** From the start and the top of the grid to the picture at a position. */
export function placeOf({ columns, box, gap, edge, row }: TileLayout, position: number) {
  return {
    across: edge.across + (position % columns) * (box.width + gap.across),
    down: edge.down + Math.floor(position / columns) * row,
  };
}

/** The rows in view, with spare ones around them. */
export function rowsIn(
  layout: TileLayout,
  count: number,
  { top, height }: Seen,
  spare = SPARE_ROWS,
): Rows {
  const end = Math.max(rowCountOf(layout, count) - 1, 0);
  const rowAt = (down: number) => Math.floor((down - layout.edge.down) / layout.row);
  const clamp = (row: number) => Math.min(Math.max(row, 0), end);
  return {
    first: clamp(Math.min(rowAt(top), end) - spare),
    last: clamp(rowAt(top + height) + spare),
  };
}

export function tilesIn({ columns }: TileLayout, count: number, { first, last }: Rows): number[] {
  const from = first * columns;
  const length = Math.max(Math.min((last + 1) * columns, count) - from, 0);
  return Array.from({ length }, (_, at) => from + at);
}

/** A gap between two pages, or at an end. */
export interface Gap {
  /** Before the page at this position. */
  readonly gap: number;
  /** Where it is shown: the gap at the end of a row is also the one at the start of the next. */
  readonly row: number;
  readonly column: number;
}

/** The gap that is closest to a place in the grid. */
export function gapAt(
  layout: TileLayout,
  count: number,
  { across, down }: { readonly across: number; readonly down: number },
): Gap {
  const { columns, box, gap, edge, row: height } = layout;
  const lastRow = Math.max(rowCountOf(layout, count) - 1, 0);
  const clamp = (value: number, most: number) => Math.min(Math.max(value, 0), most);
  if (columns === 1) {
    const at = clamp(Math.round((down - edge.down + (height - box.height) / 2) / height), count);
    return { gap: at, row: at, column: 0 };
  }
  const row = clamp(Math.floor((down - edge.down + gap.down / 2) / height), lastRow);
  const inRow = Math.min(count - row * columns, columns);
  // Below the last row is after the last page.
  const isBelow = down > edge.down + (lastRow + 1) * height;
  const column = isBelow
    ? inRow
    : clamp(Math.round((across - edge.across + gap.across / 2) / (box.width + gap.across)), inRow);
  return { gap: row * columns + column, row, column };
}
