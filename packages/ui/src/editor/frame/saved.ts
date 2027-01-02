import type { PagesState } from '../../pages.ts';
import { linesInput } from '../line-state.ts';
import type { EditorState } from '../steps.ts';

/** What was there when the file was saved last. */
export interface SavedWork {
  readonly past: EditorState['past'];
  readonly items: PagesState['items'];
  /** The lines with other words, with the one that somebody was typing in, if there was one. */
  readonly lines: string;
  readonly isLineOpen: boolean;
}

const linesOf = ({ parts }: EditorState) => JSON.stringify(linesInput(parts.line));

export const savedNow = (state: EditorState, { items }: PagesState): SavedWork => ({
  ...{ past: state.past, items },
  lines: linesOf(state),
  isLineOpen: state.parts.line.open !== undefined,
});

/**
 * Whether the saved file holds what is there. Every step makes a new list of steps, so the list tells whether anything
 * was done since. One step is none: a press on "Save" straight from the field of a line closes that line a moment
 * later, and its words are in the file already.
 */
export const isSaved = (
  { past, items, lines, isLineOpen }: SavedWork,
  state: EditorState,
  now: PagesState | undefined,
): boolean => {
  if (items !== now?.items) return false;
  if (past === state.past) return true;
  const isLineClosed =
    isLineOpen &&
    state.parts.line.open === undefined &&
    state.future.length === 0 &&
    state.past.length === past.length + 1 &&
    state.past.at(-1) === 'line';
  return isLineClosed && lines === linesOf(state);
};

/** Whether closing the file would lose something. Undo after a save counts as well: it is not what was saved. */
export const isUnsaved = (
  state: EditorState,
  pages: PagesState | undefined,
  saved: SavedWork | undefined,
): boolean =>
  state.past.length + state.future.length > 0 &&
  (saved === undefined || !isSaved(saved, state, pages));
