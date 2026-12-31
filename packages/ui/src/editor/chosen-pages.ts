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
  return { pages: chosen };
}

/** Those that are there, in the order in which they stand. */
export const chosenOf = ({ pages }: ChosenPages, items: readonly PageItem[]): number[] =>
  items.flatMap(({ page }) => (pages.has(page) ? [page] : []));

/** For the field. */
export function rangeOf({ pages, typed }: ChosenPages, items: readonly PageItem[]): RangeState {
  if (typed?.items === items) return typed;
  const positions = items.flatMap(({ page }, position) => (pages.has(page) ? [position] : []));
  return { rangeText: formatRanges(positions), rangeError: undefined };
}
