import type { PageItem, PagesState } from '../pages.ts';
import { formatRanges, pagesIn, parseRanges } from '../ranges.ts';

type RangeState = Pick<PagesState, 'rangeText' | 'rangeError'>;

/**
 * Pages that are to become a file of their own, by their numbers in the document, so that they stay chosen
 * wherever they move. What people type and read are the places of the pages as they stand now. Choosing is no
 * step to undo.
 */
export interface ChosenPages {
  readonly pages: ReadonlySet<number>;
  /** From here, Shift chooses all pages up to another. */
  readonly anchor?: number | undefined;
  /** As it was typed, for as long as the pages stand as they did then. */
  readonly typed?: (RangeState & { readonly items: readonly PageItem[] }) | undefined;
}

export const nonePages: ChosenPages = { pages: new Set() };

/** Ranges of places. A wrong one says why, and leaves the choice as it was. */
export function typePages(
  { pages }: ChosenPages,
  items: readonly PageItem[],
  text: string,
): ChosenPages {
  const result = parseRanges(text, items.length);
  const typed = { items, rangeText: text, rangeError: undefined };
  if (result.ok) {
    const chosen = pagesIn(result.ranges).flatMap((position) => items[position]?.page ?? []);
    return { pages: new Set(chosen), typed };
  }
  const { error, part } = result;
  if (error === 'empty') return { ...nonePages, typed };
  return { pages, typed: { ...typed, rangeError: { error, part } } };
}

export function togglePage({ pages }: ChosenPages, page: number): ChosenPages {
  const chosen = new Set(pages);
  if (!chosen.delete(page)) chosen.add(page);
  return { pages: chosen, anchor: page };
}

export const onlyPage = (page: number): ChosenPages => ({ pages: new Set([page]), anchor: page });

/** All pages from the anchor up to this one. They come to the others, or take their place. */
export function extendTo(
  { pages, anchor }: ChosenPages,
  items: readonly PageItem[],
  page: number,
  adds = false,
): ChosenPages {
  const placeOf = (one: number) => items.findIndex((item) => item.page === one);
  // Without one, or if it is gone, from the beginning.
  const ends = [Math.max(anchor === undefined ? 0 : placeOf(anchor), 0), placeOf(page)];
  const run = items.slice(Math.min(...ends), Math.max(...ends) + 1).map((item) => item.page);
  return {
    pages: new Set(adds ? [...pages, ...run] : run),
    anchor: items[ends[0] ?? 0]?.page,
  };
}

export const allPages = (items: readonly PageItem[]): ChosenPages => ({
  pages: new Set(items.map(({ page }) => page)),
  anchor: items[0]?.page,
});

/** Those that are there, in the order in which they stand. */
export const chosenOf = ({ pages }: ChosenPages, items: readonly PageItem[]): number[] =>
  items.flatMap(({ page }) => (pages.has(page) ? [page] : []));

/** For the field. */
export function rangeOf({ pages, typed }: ChosenPages, items: readonly PageItem[]): RangeState {
  if (typed?.items === items) return typed;
  const positions = items.flatMap(({ page }, position) => (pages.has(page) ? [position] : []));
  return { rangeText: formatRanges(positions), rangeError: undefined };
}
