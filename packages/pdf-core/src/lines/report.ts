import type { DocumentId, ShareBox } from '../engine.ts';

/** Why a line stays as it is. "scan": the page is a picture. */
export type LineRefusal = 'font' | 'script' | 'turned';

/** A line of a page, for the screen. Places are in shares of the page as it is seen. */
export interface TextLine {
  /** Its number on the page, which stays the same as long as the file is open. */
  readonly line: number;
  readonly text: string;
  readonly box: ShareBox;
  /** How far it is turned on the page as it is seen, clockwise. */
  readonly turn: 0 | 90 | 180 | 270;
  /** Of its letters, in points. */
  readonly size: number;
  /** How most of its letters look, for the field in which it is typed. */
  readonly isBold?: true;
  readonly isItalic?: true;
  readonly why?: LineRefusal;
}

export interface TextLines {
  readonly lines: readonly TextLine[];
  /** A picture fills the page, and there is no text that can be seen. */
  readonly isScan: boolean;
  /** The file has a signature, which holds for the file as it was signed. */
  readonly isSigned: boolean;
}

/** A font of ours as a line is set in it. */
export interface LineFont {
  readonly name: string;
  /** Of the size of the letters in the file. */
  readonly size: number;
  /** How wide the letters are set: 1 is as the font was made. */
  readonly stretch: number;
}
/** For each font that a line has in the file, in the order in which they come. Null: that one stays. */
export type LineFonts = readonly (LineFont | null)[];

export interface LineChange {
  readonly page: number;
  readonly line: number;
  readonly text: string;
  /**
   * The fonts of ours that were shown to whoever typed it. The line is set in these and in no others, also by an
   * engine that started anew and would choose otherwise. Without them, a letter that the font of the file lacks is
   * a reason to refuse.
   */
  readonly inOurs?: LineFonts;
}

/** A line as it will look in a font of ours, upright. Lengths are in points. */
export interface LinePreview {
  readonly png: Blob;
  /** From where the line of the file begins to where the picture does. */
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** Whether a line can say something else. */
export type LineTry =
  | {
      readonly outcome: 'fits';
      /** The font in the file lacks these letters, so the whole line is set in one of ours that looks like it. */
      readonly ours?: {
        readonly letters: readonly string[];
        readonly preview: LinePreview;
        /** For the change, if this is kept. */
        readonly fonts: LineFonts;
      };
    }
  /** The font in the file lacks these letters, and no font of ours with them looks like it. */
  | {
      readonly outcome: 'missing';
      readonly letters: readonly string[];
      /** Not all fonts of ours had arrived, and one of the others could have helped. */
      readonly isEarly?: boolean;
    }
  /** So many of its letters have room. */
  | { readonly outcome: 'too-long'; readonly fitting: number }
  /** The page would not pass the check: something beside the line would change, or it would be read otherwise. */
  | { readonly outcome: 'unsure' };

/** A changed line as the file will show it, and what it covers on the page. */
export interface LinePicture {
  readonly page: number;
  readonly line: number;
  readonly box: ShareBox;
  readonly png: Blob;
}

/** A page of a finished file, and the lines that were changed on it. Without any, it has to look as it did. */
export interface PromisedPage {
  /** Its place in the finished file, counted from 0. */
  readonly page: number;
  /** Its place in the file that was opened. */
  readonly from: number;
  readonly changes: readonly LineChange[];
}

/** The copy that a finished file was made of. */
export interface DrawnCopy {
  readonly document: DocumentId;
  /** Its pages stand in another order there, or are turned otherwise, so that pictures cannot be compared. */
  readonly isMoved: boolean;
  /** Text that nobody saw was taken out of it since, also where a changed line stands. */
  readonly mayLack?: boolean;
  /** An open file with the password that the finished one has, if that is not the one the lines are from. */
  readonly finishedLike?: DocumentId;
}

/** Where words that were taken out of a line still are. */
export interface WordsLeft {
  readonly words: readonly string[];
  /** Counted from 0. */
  readonly pages: readonly number[];
  /** Also in the title, the bookmarks, a comment or an answer. */
  readonly isUnseen: boolean;
}

export interface LooksAtLines {
  /** Every new line stands at its place, and no old one. */
  readonly isAsPromised: boolean;
  readonly left: WordsLeft;
}
