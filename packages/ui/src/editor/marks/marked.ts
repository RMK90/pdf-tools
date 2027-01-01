import {
  HIGHLIGHTS,
  type Fill,
  type FileMarkChange,
  type FileMarkOnPage,
  type PageAnnotation,
  type WordArea,
  type WordMark,
} from '@pdf-tools/pdf-core';
import type { WorkInput } from '../../model.ts';
import { newKey } from '../../placement.ts';
import { TEXT_COLOURS, type TextColour } from '../../text-items.ts';

/** Marks along words, and what becomes of the marks that the file has (docs/tools/edit-pdf-marks.md). */
export const MAX_MARKS = 500;
const MAX_STEPS = 100;

export type MarkColour = Fill | TextColour;

/** How words are marked. */
export type WordStyle =
  | { readonly kind: 'highlight'; readonly colour: Fill }
  | { readonly kind: Exclude<WordMark, 'highlight'>; readonly colour: TextColour };

/** The selected words of one page. */
export interface WordsOnPage {
  /** Its number in the file, which it keeps when the page moves. */
  readonly page: number;
  /** One for each line, in points of the page as the file has it. */
  readonly areas: readonly WordArea[];
  readonly words: string;
}

export type AddedMark = WordStyle &
  WordsOnPage & {
    readonly key: number;
    /** The same for all that were made of one selection. */
    readonly together: number;
    /** A note on the words. */
    readonly text: string;
  };

/** A mark of the file, and its page. */
export interface MarkInFile {
  readonly page: number;
  readonly mark: FileMarkOnPage;
}
interface Spot {
  readonly x: number;
  readonly y: number;
}
/** What is different from the file. */
export interface ChangedMark extends MarkInFile {
  readonly key: number;
  readonly isRemoved?: boolean;
  readonly by?: Spot;
  readonly colour?: MarkColour;
  readonly text?: string;
}

interface Marks {
  readonly added: readonly AddedMark[];
  readonly changed: readonly ChangedMark[];
}
export interface MarkState extends Marks {
  readonly past: readonly Marks[];
  readonly future: readonly Marks[];
  /** Changes of one group are one step, such as a drag or typing. */
  readonly group: string | undefined;
  /** The page that is open. */
  readonly page: number;
}

export const emptyMarks: MarkState = {
  ...{ added: [], changed: [], past: [], future: [], group: undefined, page: 0 },
};

/** Below 0, where no new thing gets its key. The same each time that the page is read. */
export const fileKey = (page: number, id: number): number => -(page * 1_000_000 + id + 1);

function change(state: MarkState, now: Partial<Marks>, group?: string): MarkState {
  const isSame = group !== undefined && group === state.group;
  const { added, changed } = state;
  const past = isSame ? state.past : [...state.past, { added, changed }].slice(-MAX_STEPS);
  return { ...state, ...now, past, future: [], group };
}

export const settleMarks = (state: MarkState): MarkState =>
  state.group === undefined ? state : { ...state, group: undefined };

export function undoMarks(state: MarkState, way: 'undo' | 'redo'): MarkState {
  const [from, to] = way === 'undo' ? (['past', 'future'] as const) : (['future', 'past'] as const);
  const step = state[from].at(-1);
  if (step === undefined) return state;
  const { added, changed } = state;
  const other = differs(added, step.added) ?? differs(changed, step.changed);
  return {
    ...state,
    ...step,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { added, changed }],
    group: undefined,
    page: other?.page ?? state.page,
  };
}

function differs<One extends { readonly page: number }>(was: readonly One[], is: readonly One[]) {
  const [old, now] = [new Set(was), new Set(is)];
  return is.find((one) => !old.has(one)) ?? was.find((one) => !now.has(one));
}

export const isFullOfMarks = ({ added }: MarkState, more: number): boolean =>
  added.length + more > MAX_MARKS;

/** Marks selected words, on each of their pages. */
export function addOnWords(
  state: MarkState,
  style: WordStyle,
  on: readonly WordsOnPage[],
  key = newKey(),
): MarkState {
  if (on.length === 0 || isFullOfMarks(state, on.length)) return state;
  const added = on.map((words, at) => ({
    ...style,
    ...words,
    ...{ key: at === 0 ? key : newKey(), together: key, text: '' },
  }));
  return change(state, { added: [...state.added, ...added] });
}

export const changeOf = ({ changed }: MarkState, key: number): ChangedMark | undefined =>
  changed.find((one) => one.key === key);

/** Changes what somebody chose: a mark that was made here, or one of the file. */
export function recolourMark(
  state: MarkState,
  key: number,
  colour: MarkColour,
  inFile?: MarkInFile,
): MarkState {
  if (inFile !== undefined) return alter(state, inFile, { colour });
  const own = state.added.find((one) => one.key === key);
  if (own === undefined) return state;
  const added = state.added.map((one) =>
    // The colours of its own kind, which the types cannot say.
    one.together === own.together ? ({ ...one, colour } as AddedMark) : one,
  );
  return change(state, { added });
}

export function sayOnMark(
  state: MarkState,
  key: number,
  text: string,
  inFile?: MarkInFile,
): MarkState {
  const group = `say ${String(key)}`;
  if (inFile !== undefined) return alter(state, inFile, { text }, group);
  const added = state.added.map((one) => (one.key === key ? { ...one, text } : one));
  return change(state, { added }, group);
}

/** To the right and down from where the file has it, in points of its page there. */
export const moveMark = (state: MarkState, inFile: MarkInFile, by: Spot): MarkState =>
  alter(state, inFile, { by }, `move ${String(keyOf(inFile))}`);

export function removeMark(state: MarkState, key: number, inFile?: MarkInFile): MarkState {
  if (inFile !== undefined) return alter(state, inFile, { isRemoved: true });
  const own = state.added.find((one) => one.key === key);
  const added = state.added.filter((one) => one.together !== own?.together);
  return change(state, { added });
}

const keyOf = ({ page, mark }: MarkInFile) => fileKey(page, mark.id);

function alter(
  state: MarkState,
  inFile: MarkInFile,
  by: Pick<ChangedMark, 'isRemoved' | 'by' | 'colour' | 'text'>,
  group?: string,
): MarkState {
  const key = keyOf(inFile);
  const after = { ...inFile, ...changeOf(state, key), ...by, key };
  const others = state.changed.filter((one) => one.key !== key);
  return change(state, { changed: isAsItWas(after) ? others : [...others, after] }, group);
}

const isAsItWas = ({ mark, isRemoved = false, by, colour, text }: ChangedMark) =>
  !isRemoved &&
  (by === undefined || (by.x === 0 && by.y === 0)) &&
  colour === undefined &&
  (text === undefined || text === mark.text);

export const hasMarks = ({ added, changed }: MarkState): boolean =>
  added.length + changed.length > 0;

export const rgbOf = (kind: string, colour: MarkColour) =>
  kind === 'highlight' ? HIGHLIGHTS[colour as Fill] : TEXT_COLOURS[colour as TextColour];

/** What the work needs of both. */
export function marksInput({ added, changed }: MarkState): Pick<WorkInput, 'drawn' | 'fileMarks'> {
  return {
    ...(added.length === 0
      ? {}
      : { drawn: { contents: [], annotations: added.map(annotationOf) } }),
    ...(changed.length === 0 ? {} : { fileMarks: changed.map(toFile) }),
  };
}

function annotationOf({ page, areas, text, ...style }: AddedMark): PageAnnotation {
  const said = text.trim() === '' ? {} : { text };
  return style.kind === 'highlight'
    ? { page, kind: style.kind, fill: style.colour, areas, ...said }
    : { page, kind: style.kind, color: TEXT_COLOURS[style.colour], areas, ...said };
}

/** A change of a mark as the engine takes it. */
export function toFile({
  page,
  mark,
  isRemoved = false,
  by,
  colour,
  text,
}: ChangedMark): FileMarkChange {
  if (isRemoved) return { page, id: mark.id, isRemoved };
  return {
    ...{ page, id: mark.id },
    ...(by === undefined ? {} : { by: [by.x, by.y] }),
    ...(colour === undefined ? {} : { color: rgbOf(mark.kind, colour) }),
    ...(text === undefined || text === mark.text ? {} : { text }),
  };
}
