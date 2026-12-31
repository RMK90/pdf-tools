import type { HistoryEdit } from '../history-tools.tsx';
import { emptyText, undoText, type TextState } from '../text-items.ts';

/** What a step changed: something on a page, or the order of the pages. */
export type Turn = 'text' | 'pages';

/**
 * What lies on the pages, and whose turn each step was. The texts and the pages keep their own steps, as
 * in their own tools. The list here only says in which order they were made, so that one undo goes
 * back through both.
 */
export interface EditorState {
  readonly texts: TextState;
  /** The latest last. */
  readonly past: readonly Turn[];
  /** The next one to do again last. */
  readonly future: readonly Turn[];
}

/** Never more than the texts or the pages keep themselves. */
const MAX_STEPS = 100;

export const emptyEditor: EditorState = { texts: emptyText, past: [], future: [] };

const withStep = (state: EditorState, turn: Turn): EditorState => ({
  ...state,
  past: [...state.past, turn].slice(-MAX_STEPS),
  future: [],
});

/** Something was done to the texts. Turning to another page, or typing on in a box, is no new step. */
export function changeTexts(state: EditorState, by: (texts: TextState) => TextState): EditorState {
  const texts = by(state.texts);
  if (texts === state.texts) return state;
  const after = { ...state, texts };
  return texts.past === state.texts.past ? after : withStep(after, 'text');
}

/** The pages were put in a new order. What is typed next is a step after that. */
export const pagesMoved = (state: EditorState): EditorState =>
  withStep({ ...state, texts: { ...state.texts, group: undefined } }, 'pages');

/** What undo or redo changes next. */
export const turnOf = (state: EditorState, { type }: HistoryEdit): Turn | undefined =>
  state[type === 'undo' ? 'past' : 'future'].at(-1);

/** One step back or forth. The order of the pages is not kept here, so the caller moves the pages. */
export function step(state: EditorState, edit: HistoryEdit): EditorState {
  const turn = turnOf(state, edit);
  if (turn === undefined) return state;
  const isUndo = edit.type === 'undo';
  const left = (isUndo ? state.past : state.future).slice(0, -1);
  const gained = [...(isUndo ? state.future : state.past), turn];
  return {
    texts:
      turn === 'text' ? undoText(state.texts, edit.type) : { ...state.texts, group: undefined },
    past: isUndo ? left : gained,
    future: isUndo ? gained : left,
  };
}
