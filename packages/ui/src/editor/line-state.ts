import type { LineChange, LineFonts, LineTry } from '@pdf-tools/pdf-core';
import type { WorkInput } from '../model.ts';
import type { PartState } from './parts.ts';

/** A line of the file, and what it says now. No copy of the file is kept for it. */
export interface ChangedLine extends LineChange {
  /** What it says in the file. */
  readonly before: string;
}

/**
 * The line that somebody types in. There is one at a time. "inOurs" are the fonts of ours that were shown, for
 * this text or the one before.
 */
export interface OpenLine extends ChangedLine {
  /** What the engine says of the present text. Undefined until it has. */
  readonly answer?: LineTry;
  /** The line goes into a font of ours, and this was shown. It stays while the next letter is looked at. */
  readonly told?: Told;
  /** Somebody has gone on to something else. It closes by itself as soon as its text fits. */
  readonly isLeft: boolean;
}

type Told = NonNullable<Extract<LineTry, { outcome: 'fits' }>['ours']>;

interface LineStep {
  readonly page: number;
  readonly changes: readonly ChangedLine[];
}

/** Lines of the file with other words, as a part of the editor (docs/tools/edit-pdf-line.md). */
export interface LineState extends PartState {
  /** Only what differs from the file. */
  readonly changes: readonly ChangedLine[];
  readonly open: OpenLine | undefined;
  readonly past: readonly LineStep[];
  readonly future: readonly LineStep[];
}

export const emptyLines: LineState = {
  changes: [],
  open: undefined,
  past: [],
  future: [],
  group: undefined,
  page: 0,
};

const MAX_STEPS = 100;

export const isSameLine = (
  one: Pick<LineChange, 'page' | 'line'>,
  other: Pick<LineChange, 'page' | 'line'>,
): boolean => one.page === other.page && one.line === other.line;

const inFonts = (inOurs: LineFonts | undefined) => (inOurs === undefined ? {} : { inOurs });
const isSameFonts = (one: LineFonts | undefined, other: LineFonts | undefined) =>
  JSON.stringify(one) === JSON.stringify(other);

type Line = Pick<LineChange, 'page' | 'line' | 'text'>;

/** A line as it is now, on a page of the file. */
export const changeOf = ({ changes }: LineState, line: Line): LineChange =>
  changes.find((one) => isSameLine(one, line)) ?? line;

/** What it says now. */
export const textOfLine = (state: LineState, line: Line): string => changeOf(state, line).text;

/** Somebody wants to type in a line, whose text in the file is "text". */
export function openLine(
  state: LineState,
  line: { readonly page: number; readonly line: number; readonly text: string },
): LineState {
  const { page, line: number, text: before } = line;
  const inOurs = state.changes.find((one) => isSameLine(one, line))?.inOurs;
  const open: OpenLine = {
    ...{ page, line: number, before, isLeft: false },
    text: textOfLine(state, line),
    // One in a font of ours is looked at again, so that it is shown as it will be.
    ...(inOurs === undefined ? { answer: { outcome: 'fits' } } : { inOurs }),
  };
  return { ...state, open };
}

/** Somebody comes back to the line. */
export const resumeLine = (state: LineState): LineState =>
  state.open?.isLeft === true ? { ...state, open: { ...state.open, isLeft: false } } : state;

export function typeInLine(state: LineState, text: string): LineState {
  const { open } = state;
  if (open === undefined || open.text === text) return state;
  const { page, line, before, inOurs, told } = open;
  const shown = { ...inFonts(inOurs), ...(told === undefined ? {} : { told }) };
  return { ...state, open: { page, line, before, text, isLeft: false, ...shown } };
}

/**
 * What the engine says of a text. It can come after the next letter, and then says nothing any more. A line that
 * goes into another font does not close before that was shown, also if somebody has gone on already.
 */
export function answerLine(state: LineState, change: LineChange, answer: LineTry): LineState {
  const { open } = state;
  if (open === undefined || !isSameLine(open, change) || open.text !== change.text) return state;
  const { page, line, text, before } = open;
  const told = answer.outcome === 'fits' ? answer.ours : undefined;
  const isLeft =
    open.isLeft &&
    (told === undefined || (open.inOurs !== undefined && isSameFonts(told.fonts, open.inOurs)));
  const known = {
    ...state,
    open: {
      ...{ page, line, text, before, answer, isLeft },
      ...(told === undefined ? {} : { told, inOurs: told.fonts }),
    },
  };
  return isLeft ? closed(known) : known;
}

/** Somebody goes on to something else. A text that cannot stay as it is keeps its line open. */
export function leaveLine(state: LineState): LineState {
  const { open } = state;
  return open === undefined ? state : closed({ ...state, open: { ...open, isLeft: true } });
}

/** The line stays as it was. */
export const dropLine = (state: LineState): LineState =>
  state.open === undefined ? state : { ...state, open: undefined };

/** Whether the open line cannot stay as it is typed, so that nothing can be saved before something happens to it. */
export const isUnfinished = ({ open }: LineState): boolean =>
  open?.answer !== undefined && open.answer.outcome !== 'fits';

/** One line that was changed is one step, however many letters that took. */
function closed(state: LineState): LineState {
  const { open } = state;
  if (open?.answer?.outcome !== 'fits') return state;
  const changes = withLine(state.changes, open);
  if (changes === state.changes) return { ...state, open: undefined };
  const past = [...state.past, { page: open.page, changes: state.changes }].slice(-MAX_STEPS);
  return { ...state, changes, past, future: [], open: undefined };
}

function withLine(
  changes: readonly ChangedLine[],
  { page, line, text, before, inOurs }: OpenLine,
): readonly ChangedLine[] {
  const old = changes.find((one) => isSameLine(one, { page, line }));
  if ((old?.text ?? before) === text && isSameFonts(old?.inOurs, inOurs)) return changes;
  const others = changes.filter((one) => one !== old);
  return text === before ? others : [...others, { page, line, text, before, ...inFonts(inOurs) }];
}

export function undoLines(state: LineState, way: 'undo' | 'redo'): LineState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const step = state[from].at(-1);
  if (step === undefined) return state;
  const { page, changes } = step;
  return {
    ...state,
    changes,
    open: undefined,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { page, changes: state.changes }],
    page,
  };
}

/**
 * All lines with other words, also the one that is still typed in. One that the engine has not looked at yet is
 * among them: the save looks at it as well, and nobody loses a line without a word.
 */
const present = (state: LineState): readonly ChangedLine[] =>
  state.open === undefined || isUnfinished(state)
    ? state.changes
    : withLine(state.changes, state.open);

export const hasChangedLines = (state: LineState): boolean => present(state).length > 0;

export const linesInput = (state: LineState): Pick<WorkInput, 'lines'> => {
  const lines = present(state).map(({ page, line, text, inOurs }) => ({
    ...{ page, line, text },
    ...inFonts(inOurs),
  }));
  return lines.length === 0 ? {} : { lines };
};
