import type { Color } from '../../stamp/index.ts';
import type { Area, Spot } from '../shapes.ts';

/**
 * Marks that a file has already, whichever program made them (docs/tools/edit-pdf-marks.md). Places are in points
 * from the top left corner of the page, as the file shows it.
 */

/** What people call it. Those from "shape" on are kinds that the editor does not make itself. */
export type FileMarkKind =
  | 'highlight'
  | 'underline'
  | 'strike'
  | 'ink'
  | 'line'
  | 'arrow'
  | 'box'
  | 'oval'
  | 'note'
  | 'stamp'
  | 'shape'
  | 'squiggle'
  | 'text'
  | 'caret'
  | 'file'
  | 'other';

/** Something that somebody wrote. All of it is as the file says it, which nobody has checked. */
export interface FileWords {
  readonly text: string;
  readonly author?: string;
  /** As "2024-05-17T09:30:00Z", or without what the file leaves out. */
  readonly date?: string;
}

export interface FileMark extends FileWords {
  /** Which of the marks of its page, from 0, in the file as it was opened. */
  readonly id: number;
  readonly kind: FileMarkKind;
  readonly box: Area;
  /** The file says that the page does not show it. */
  readonly isHidden: boolean;
  /** In the order of the file. */
  readonly replies: readonly FileWords[];
}

/** With what it takes to choose and change it. */
export interface FileMarkOnPage extends FileMark {
  readonly color?: Color;
  /** Where it can be taken hold of: along words, or near its lines. All of its box otherwise. */
  readonly areas?: readonly Area[];
  readonly lines?: readonly (readonly Spot[])[];
  /** It is seen through, like a highlighter. */
  readonly isInk: boolean;
  /** Only a line around what lies in it. */
  readonly isHollow: boolean;
  /** What can be changed without changing anything else of how it looks. Every mark can be removed. */
  readonly can: { readonly move: boolean; readonly recolour: boolean; readonly note: boolean };
}

export interface FileMarksFrom {
  /** Of the pages that have any. */
  readonly pages: readonly { readonly page: number; readonly marks: readonly FileMark[] }[];
  /** The page to go on with. */
  readonly next: number;
}

/** What is to become of one. Its page counts from 0. */
export interface FileMarkChange {
  readonly page: number;
  readonly id: number;
  readonly isRemoved?: boolean;
  /** To the right and down, in points. */
  readonly by?: Spot;
  readonly color?: Color;
  readonly text?: string;
}

/** A mark alone, see-through around it, as the saved file will show it. */
export interface FileMarkPicture {
  readonly id: number;
  readonly box: Area;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** By what a mark is found again in a finished file: where it lies, or what it says. */
export interface MarkTrace {
  readonly type: string;
  /** In the coordinates of the page, as the file has it. */
  readonly rect?: readonly number[];
  readonly text?: string;
}
