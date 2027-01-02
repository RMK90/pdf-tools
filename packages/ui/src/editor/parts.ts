import type { FormValues } from '@pdf-tools/pdf-core';
import { emptyForm, formInput, isFormChanged, undoForm, type FormState } from '../form-state.ts';
import type { HistoryEdit } from '../history-tools.tsx';
import type { DrawnInput, StampInput, WorkInput } from '../model.ts';
import { emptySigning, signingInput, undoSigning, type SignState } from '../sign-tool.tsx';
import { cropsInput, noCrops, undoCrops, type CropPages } from './crop-state.ts';
import { drawnInput, emptyDrawn, isSaved, undoDrawn, type DrawState } from './draw/drawn.ts';
import {
  emptyLines,
  hasChangedLines,
  linesInput,
  undoLines,
  type LineState,
} from './line-state.ts';
import { emptyMarks, hasMarks, marksInput, undoMarks, type MarkState } from './marks/marked.ts';
import { emptyText, textInput, undoText, type TextState } from '../text-items.ts';

/**
 * What a tab adds to the editor, apart from what it shows (docs/tools/edit-pdf.md, "A new tool"). What it
 * shows is a `TabView`, in "view.ts".
 */

/** The state of a part. It keeps its own steps, at least 100 of them. */
export interface PartState {
  /** The page that is open, from 0. The editor tells every part, and follows the one that changes it. */
  readonly page: number;
  readonly past: readonly unknown[];
  readonly future: readonly unknown[];
  /** Changes of one group are one step, such as a drag. Another part's step ends the group. */
  readonly group: string | undefined;
}

export interface EditorPart<State extends PartState> {
  readonly begin: State;
  /** Goes back or forth by one step, and to the page where something changes. */
  undo(state: State, way: HistoryEdit['type']): State;
  /** Whether it has something to save. */
  hasWork(state: State): boolean;
  /** Its part of the save: lines of the file, answers of fields, things on pages, or what is drawn over them. "save.ts" of the tool frame has the order. */
  input(
    state: State,
  ): Pick<
    WorkInput,
    'stamps' | 'drawn' | 'formValues' | 'flattens' | 'lines' | 'fileMarks' | 'crops'
  >;
}

/** Each part that keeps its state here. The pages are the state of the tool itself. */
export interface PartStates {
  /** Changed lines of the file. They are part of the tab "Text". */
  readonly line: LineState;
  readonly text: TextState;
  /** Holds the signatures themselves, and goes with the file (docs/tools/signing.md). */
  readonly sign: SignState;
  readonly draw: DrawState;
  /** Marks along words, and changed marks of the file. They have no tab. */
  readonly mark: MarkState;
  readonly form: FormState;
  /** What stays of the pages. It is part of the tab "Pages". */
  readonly crop: CropPages;
}
export type PartName = keyof PartStates;
export type EditorParts = { readonly [Name in PartName]: EditorPart<PartStates[Name]> };
/** The same for code that treats all parts alike. Each gets only the state it made itself. */
export type AnyParts = Readonly<Record<PartName, EditorPart<PartState>>>;

export const editorParts: EditorParts = {
  line: {
    begin: emptyLines,
    undo: undoLines,
    hasWork: hasChangedLines,
    input: linesInput,
  },
  text: {
    begin: emptyText,
    undo: undoText,
    hasWork: ({ items }) => items.length > 0,
    input: (state) => ({ stamps: textInput(state) }),
  },
  sign: {
    begin: emptySigning,
    undo: undoSigning,
    hasWork: ({ placed }) => placed.length > 0,
    input: (state) => ({ stamps: signingInput(state) }),
  },
  mark: {
    begin: emptyMarks,
    undo: undoMarks,
    hasWork: hasMarks,
    input: marksInput,
  },
  draw: {
    begin: emptyDrawn,
    undo: undoDrawn,
    hasWork: ({ items }) => items.some(isSaved),
    input: (state) => ({ drawn: drawnInput(state) }),
  },
  form: {
    begin: emptyForm,
    undo: undoForm,
    hasWork: isFormChanged,
    input: formInput,
  },
  crop: {
    begin: noCrops,
    undo: undoCrops,
    hasWork: ({ crops }) => crops.size > 0,
    input: cropsInput,
  },
};

export const partNames = Object.keys(editorParts) as readonly PartName[];

/** One list of contents and places out of several. What comes later lies on top. */
export function joinStamps(all: readonly StampInput[]): StampInput {
  const contents: StampInput['contents'][number][] = [];
  const places: StampInput['places'][number][] = [];
  for (const one of all) {
    const first = contents.length;
    contents.push(...one.contents);
    places.push(...one.places.map((place) => ({ ...place, content: place.content + first })));
  }
  return { contents, places };
}

/** The same of what is drawn over the pages. What lies along words lies below the drawings. */
export function joinDrawn(all: readonly DrawnInput[]): DrawnInput | undefined {
  const drawn = all.filter(({ annotations }) => annotations.length > 0);
  if (drawn.length === 0) return undefined;
  const contents: DrawnInput['contents'][number][] = [];
  const annotations: DrawnInput['annotations'][number][] = [];
  for (const one of drawn) {
    const first = contents.length;
    contents.push(...one.contents);
    annotations.push(
      ...one.annotations.map((own) =>
        own.kind === 'stamp' ? { ...own, content: own.content + first } : own,
      ),
    );
  }
  return { contents, annotations };
}

/** What all parts together give to the save. */
export function inputOf(states: PartStates, parts: AnyParts = editorParts): WorkInput {
  const inputs = partNames.map((name) => parts[name].input(states[name]));
  const formValues: FormValues = Object.fromEntries(
    inputs.flatMap((one) => Object.entries(one.formValues ?? {})),
  );
  const lines = inputs.flatMap((one) => one.lines ?? []);
  const crops = inputs.flatMap((one) => one.crops ?? []);
  const marks = inputs.flatMap((one) => one.fileMarks ?? []);
  const drawn = joinDrawn(inputs.flatMap((one) => one.drawn ?? []));
  return {
    stamps: joinStamps(inputs.flatMap(({ stamps }) => stamps ?? [])),
    ...(drawn === undefined ? {} : { drawn }),
    ...(Object.keys(formValues).length === 0 ? {} : { formValues }),
    ...(lines.length === 0 ? {} : { lines }),
    ...(crops.length === 0 ? {} : { crops }),
    ...(marks.length === 0 ? {} : { fileMarks: marks }),
    ...(inputs.some(({ flattens }) => flattens === true) ? { flattens: true } : {}),
  };
}

export const hasWork = (states: PartStates, parts: AnyParts = editorParts): boolean =>
  partNames.some((name) => parts[name].hasWork(states[name]));
