import type { FormInfo } from '@pdf-tools/pdf-core';
import type { ComponentType } from 'preact';
import type { EditorState } from './editor/steps.ts';
import type { Adding, ChangedLines, RefusedLines, ToolModel, WorkInput } from './model.ts';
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
  /** What there is to say of changed lines beside the finished file, or in place of it. */
  readonly Report: ComponentType<{ readonly report: ChangedLines | RefusedLines }>;
  /** What lies on the pages and in their fields. Their order is in the state of the tool. */
  readonly input: (state: EditorState) => WorkInput;
  /** What to do first, for as long as the result would be the file again. */
  readonly problem: (
    state: EditorState,
    pages: PagesState | undefined,
    adding: Adding | undefined,
  ) => string | undefined;
}
