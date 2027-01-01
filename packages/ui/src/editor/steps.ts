import type { HistoryEdit } from '../history-tools.tsx';
import { beginFinish, type FinishState } from './finish-state.ts';
import type { AnyParts, EditorParts, PartName, PartState, PartStates } from './parts.ts';

/** What a step changed: something of a part, or the pages themselves. */
export type Turn = PartName | 'pages';

/**
 * What lies on the pages, and whose turn each step was. Every part keeps its own steps, as in its own
 * tool. The list here only says in which order they were made, so that one undo goes back through all.
 */
export interface EditorState {
  /** The page that is open, from 0, by its number in the file. */
  readonly page: number;
  readonly parts: PartStates;
  /** The latest last. */
  readonly past: readonly Turn[];
  /** The next one to do again last. */
  readonly future: readonly Turn[];
  /** What becomes of the file at the save. No step: undo is about the pages. */
  readonly finish: FinishState;
}

/** Never more than a part or the pages keep themselves. */
const MAX_STEPS = 100;

export const beginWith = (parts: EditorParts): EditorState => ({
  page: 0,
  parts: eachPart(parts, (name) => parts[name].begin),
  past: [],
  future: [],
  finish: beginFinish,
});

/** Something was done to a part. Turning to another page, or going on with a drag, is no new step. */
export function changePart<Name extends PartName>(
  state: EditorState,
  name: Name,
  by: (part: PartStates[Name]) => PartStates[Name],
): EditorState {
  const before = onPage(state.parts[name], state.page);
  const part = by(before);
  if (part === before) return state;
  const after = { ...state, page: part.page, parts: { ...state.parts, [name]: part } };
  return part.past === before.past ? after : withStep(after, name);
}

/** The pages were moved. What follows in a box that was typed in is a step after that. */
export const pagesChanged = (state: EditorState): EditorState => withStep(state, 'pages');

/** Shows another page. */
export const openPage = (state: EditorState, page: number): EditorState => ({
  ...state,
  page,
  parts: settled(state.parts),
});

/** What undo or redo changes next. */
export const turnOf = (state: EditorState, { type }: HistoryEdit): Turn | undefined =>
  state[type === 'undo' ? 'past' : 'future'].at(-1);

/** One step back or forth. The pages are not kept here, so the caller changes those. */
export function step(state: EditorState, parts: AnyParts, edit: HistoryEdit): EditorState {
  const turn = turnOf(state, edit);
  if (turn === undefined) return state;
  const isUndo = edit.type === 'undo';
  const left = (isUndo ? state.past : state.future).slice(0, -1);
  const gained = [...(isUndo ? state.future : state.past), turn];
  const before = { ...state, parts: settled(state.parts) };
  const after = turn === 'pages' ? before : travel(before, parts, turn, edit.type);
  return { ...after, past: isUndo ? left : gained, future: isUndo ? gained : left };
}

function travel(
  state: EditorState,
  parts: AnyParts,
  name: PartName,
  way: HistoryEdit['type'],
): EditorState {
  const part = parts[name].undo(onPage(state.parts[name], state.page), way);
  const all: Readonly<Record<PartName, PartState>> = { ...state.parts, [name]: part };
  return { ...state, page: part.page, parts: eachPart(all, (one) => all[one]) };
}

const withStep = (state: EditorState, turn: Turn): EditorState => ({
  ...state,
  parts: settled(state.parts, turn),
  past: [...state.past, turn].slice(-MAX_STEPS),
  future: [],
});

const onPage = <Part extends PartState>(part: Part, page: number): Part =>
  part.page === page ? part : { ...part, page };

/** Whatever these parts do next is a new step. */
const settled = (parts: PartStates, but?: Turn): PartStates =>
  eachPart(parts, (name) =>
    name === but || parts[name].group === undefined
      ? parts[name]
      : { ...parts[name], group: undefined },
  );

/** Every part gets back the state that it made itself, which the types cannot say. */
const eachPart = (
  of: Readonly<Record<PartName, unknown>>,
  make: (name: PartName) => PartState,
): PartStates =>
  Object.fromEntries(
    (Object.keys(of) as PartName[]).map((name) => [name, make(name)]),
  ) as unknown as PartStates;
