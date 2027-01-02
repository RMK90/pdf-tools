import type { ComponentChildren, ComponentType } from 'preact';
import type { EditorState } from './editor/steps.ts';
import type { NextTools } from './job.tsx';
import type { ToolModel, ToolState } from './model.ts';

export interface EditorFrameProps {
  readonly model: ToolModel;
  readonly state: ToolState;
  readonly edited: EditorState;
  readonly onState: (change: (state: EditorState) => EditorState) => void;
  /** Goes on with the saved file in another tool. */
  readonly next: NextTools;
  /** Of the files it opens, for the choice of another one. */
  readonly accepts: readonly string[];
  /** What everybody has to see of what just happened, such as a file of another kind. New whenever it happens. */
  readonly told: { readonly text: ComponentChildren } | undefined;
  /** Above this, people are told that it may take a while. */
  readonly comfortable: { readonly bytes: number; readonly pages: number };
}

/**
 * Several kinds of work on one file, with one undo and one save (docs/tools/edit-pdf.md). Loaded apart, by its own
 * page alone, so the tool knows only its shape. Its sentences come with its texts.
 */
export interface EditorMode {
  readonly begin: EditorState;
  /** All there is while a file is open. It has the whole window, and the tool draws nothing else then. */
  readonly Window: ComponentType<EditorFrameProps>;
  /** Said above the choice of a file: the page was loaded again, and the file that was open is gone. */
  readonly lost: string | undefined;
}
