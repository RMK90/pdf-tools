import type { OutlineEntry } from '@pdf-tools/pdf-core';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import type { ToolModel } from '../model.ts';
import type { BarAction } from '../parts/index.ts';
import type { PageEdit, PagesState } from '../pages.ts';
import type { StageSetup, StageView } from '../stage-view.ts';
import type { CropPages } from './crop-state.ts';
import type { Comment } from './marks/all-marks.ts';

/**
 * What the frame of the editor and the parts in it agree on (docs/tools/edit-pdf.md, "The frame and its
 * parts"). The frame has the bars, the panels' places, the tool that is on, undo and the save. A part has what
 * lies on the pages and what can be done with it.
 */

/**
 * The tools, in the order of the tool bar. The frame holds which one is on.
 *
 * - `highlight` and `draw` stay on until another one is chosen or Escape is pressed.
 * - With every other one, `onPlaced` of the setup ends it: the tool is `select` then, and the new thing chosen.
 * - On a phone "Mark" is `highlight`, and its strip leads to `draw`.
 */
export const editorTools = [
  'select',
  'text',
  'line',
  'sign',
  'highlight',
  'draw',
  'shape',
  'note',
  'stamp',
  'image',
  'qr',
] as const;
export type EditorTool = (typeof editorTools)[number];

/** The page that is worked on, or all pages as a grid. */
export type EditorView = 'page' | 'organise';

export type Says = (name: string, values?: Readonly<Record<string, string | number>>) => string;

/**
 * What every hook that puts things on pages gets in the editor. In a tool of its own, such as "Sign PDF", there is
 * no `tool`, `onTool`, `onPlaced` or `hint`, and the hook does what it is there for.
 */
export interface EditorSetup extends StageSetup {
  readonly tool: EditorTool;
  readonly onTool: (tool: EditorTool) => void;
  /** Something new lies on the page. It gets chosen, and the tool goes back to `select` unless it stays on. */
  readonly onPlaced: (key: number) => void;
  /** Whether there are bars of a desktop: from 48 rem. */
  readonly isWide: boolean;
  /** Shows a dark pill for four seconds or until the next action, once per visit for each name. */
  readonly hint: (name: string, text: string) => void;
}

/**
 * Something to make before it is placed: a signature, the kind of a stamp, the address of a code. On a phone a sheet
 * from below, on a desktop a small panel at the button of its tool. It is open for as long as a part gives it, so the
 * part that opens it closes it as well.
 */
export interface EditorSheet {
  /** For styles and tests, such as "signature". */
  readonly name: string;
  readonly title: string;
  readonly content: ComponentChildren;
  /** Closed without an end: pulled down, Escape, the cross, or a press beside it. */
  readonly onClose: () => void;
}

/**
 * What can be done with one thing. As a list and not as elements, so that the floating bar can fold its end into
 * "More", and the menu of the right mouse button has the same actions.
 */
export interface ObjectBar {
  /** What it acts on, for people who cannot see it: "Signature 2". */
  readonly label: string;
  /** Stands first in the bar, and not in the menu: `ColourDots`, a size. */
  readonly lead?: ComponentChildren;
  /** In the order of the bar, "duplicate" and "delete" last. The keys for these two call them by these ids. */
  readonly actions: readonly BarAction[];
}

/**
 * What a part shows. `things`, `over`, `still`, `pulls`, `onBlank` and `problem` are as before. New, and all of them
 * left out when there is nothing:
 *
 * - `settings`: of the tool that is on, while nothing is chosen. One line, 44 px on a desktop (over the top of
 *   the pages) and 56 px on a phone (above the bottom bar). The frame adds "Done" on a phone.
 * - `bar`: for the chosen thing. The frame draws the floating bar beside the thing, which it finds by its
 *   `data-placed`, hides it while `onHold` says that the thing is held, and has the same in the menu of the right
 *   mouse button.
 * - `sheet`: see `EditorSheet`.
 * - `hint`: what the pill says when the tool is taken up.
 *
 * `options`, `chosen`, `tools`, `first` and `help` are for tools with a page of their own. While a part has no
 * `settings` or `sheet` yet, the frame shows its `options` in a panel, and `tools` in place of `bar`.
 */
export type EditorStageView = StageView;

/** The pages of the file as a grid. Lane E: "editor/organise/". */
export interface OrganisePagesProps {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  /** The page that was open, by its number. It is in view at first. */
  readonly page: number;
  readonly says: Says;
  /** Tells people who cannot see it. */
  readonly say: (text: string) => void;
  /**
   * On a desktop the part has the window below the app bar: its own bar, 68 px, and the grid. On a phone it has all
   * of the window, with a top bar (count, "Done") and a bottom bar of its own.
   */
  readonly isWide: boolean;
  readonly crop: {
    readonly state: CropPages;
    readonly onChange: (by: (before: CropPages) => CropPages) => void;
  };
  /** One step for undo. Duplicating is an edit as well. */
  readonly onEdit: (edit: PageEdit) => void;
  /** Pages from elsewhere are there, by their numbers. */
  readonly onAdded: (pages: readonly number[]) => void;
  /** Makes a file of these pages alone, by their numbers. */
  readonly onSave: (pages: readonly number[]) => void;
  /** Back to the page view, at this page if one is given. */
  readonly onDone: (page?: number) => void;
}

/** What the left panel shows. */
export type SideTab = 'pages' | 'contents' | 'comments';

/** The left panel, 168 px, on a desktop alone. Lane E: "editor/panels/". The frame mounts it only while it is open. */
export interface SidePanelProps {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  /** The open page, by its number. */
  readonly page: number;
  readonly says: Says;
  readonly tab: SideTab;
  readonly onTab: (tab: SideTab) => void;
  /** Folds it away. The frame keeps that for the visit, and has the button that brings it back. */
  readonly onFold: () => void;
  /** Undefined until it was read, and empty for a file without one. */
  readonly outline: readonly OutlineEntry[] | undefined;
  readonly comments: CommentsList;
  /** Shows a page, from its top or from a place in it, as a share of its height. */
  readonly onOpen: (page: number, share?: number) => void;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Every mark and note, as the left panel and the comments panel have them. */
export interface CommentsList {
  readonly comments: readonly Comment[];
  /** All pages were read. */
  readonly isDone: boolean;
  readonly selected: number | undefined;
  /** Goes to its place and chooses it. */
  readonly onGo: (to: Comment) => void;
}

/** 320 px at the right of a desktop, and all of the window on a phone. Lane E: "editor/panels/". */
export interface CommentsPanelProps extends CommentsList {
  readonly says: Says;
  readonly isWide: boolean;
  /** Where a page stands now, from 0. */
  readonly positionOf: (page: number) => number;
  readonly onClose: () => void;
}
