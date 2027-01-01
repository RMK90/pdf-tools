import type { FormInfo, Thing } from '@pdf-tools/pdf-core';
import type { ComponentType } from 'preact';
import type { EditorState } from './editor/steps.ts';
import type {
  Adding,
  ChangedLines,
  FinishedFile,
  RefusedFinish,
  RefusedLines,
  ToolModel,
  WorkInput,
} from './model.ts';
import type { PagesState } from './pages.ts';

export interface EditorProps {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly form: FormInfo | undefined;
  readonly state: EditorState;
  readonly onState: (change: (state: EditorState) => EditorState) => void;
  /** Makes a file of these pages alone, by their numbers. */
  readonly onSave: (only: readonly number[]) => void;
}

/**
 * Several kinds of work on one file, with one undo and one save (docs/tools/edit-pdf.md). Loaded apart, by
 * its own page alone, so the tool knows only its shape. Its sentences come with its texts.
 */
export interface EditorMode {
  readonly begin: EditorState;
  readonly Tool: ComponentType<EditorProps>;
  /** What there is to choose at the save, beside the main button. */
  readonly AtSave: ComponentType<Pick<EditorProps, 'form' | 'state' | 'onState'>>;
  /** What becomes of the finished file, folded away below the main button. */
  readonly Finish: ComponentType<Pick<EditorProps, 'state' | 'onState'>>;
  /** What there is to say of the work beside the finished file, or in place of it. */
  readonly Report: ComponentType<{
    readonly report: ChangedLines | RefusedLines | FinishedFile | RefusedFinish;
    readonly onKeep?: ((kinds: readonly Thing[]) => void) | undefined;
  }>;
  /**
   * What lies on the pages and in their fields, and what becomes of the file. Their order is in the state of the
   * tool. Undefined while a password is missing, which the editor then asks for.
   */
  readonly input: (state: EditorState) => WorkInput | undefined;
  /** The same work, but these kinds of hidden data stay. */
  readonly keeping: (state: EditorState, kinds: readonly Thing[]) => EditorState;
  /** What to do first, for as long as the result would be the file again. */
  readonly problem: (
    state: EditorState,
    pages: PagesState | undefined,
    adding: Adding | undefined,
  ) => string | undefined;
}
