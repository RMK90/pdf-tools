import type { HistoryEdit } from '../history-tools.tsx';
import type { PageEdit, PageItem } from '../pages.ts';

/**
 * The page to show after the pages have changed, by its number in the file. The open one stays open, wherever it went.
 * If it was deleted, the one that took its place is next. Undo and redo go to the page where something changes.
 */
export function pageAfter(
  before: readonly PageItem[],
  after: readonly PageItem[],
  open: number,
  { type }: PageEdit | HistoryEdit,
): number {
  const stood = new Map(before.map((item) => [item.page, item]));
  const stands = new Set(after.map(({ page }) => page));
  if (type === 'undo' || type === 'redo') {
    const changed = after.find(({ page, rotation }) => stood.get(page)?.rotation !== rotation);
    if (changed !== undefined) return changed.page;
  }
  if (stands.has(open)) return open;
  const at = before.findIndex(({ page }) => page === open);
  const next = before.slice(at + 1).find(({ page }) => stands.has(page));
  return next?.page ?? after.at(-1)?.page ?? open;
}
