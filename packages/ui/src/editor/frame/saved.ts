import type { PagesState } from '../../pages.ts';
import type { EditorState } from '../steps.ts';

/** What was there when the file was saved last. */
export interface SavedWork {
  readonly past: EditorState['past'];
  readonly items: PagesState['items'];
}

export const savedNow = ({ past }: EditorState, { items }: PagesState): SavedWork => ({
  past,
  items,
});

/**
 * Whether closing the file would lose something. Every step makes a new list of steps, so after a save the list tells
 * whether anything was done since. Undo after a save counts as well: what is there is no longer what was saved.
 */
export const isUnsaved = (
  state: EditorState,
  pages: PagesState | undefined,
  saved: SavedWork | undefined,
): boolean =>
  state.past.length + state.future.length > 0 &&
  (saved === undefined || saved.past !== state.past || saved.items !== pages?.items);
