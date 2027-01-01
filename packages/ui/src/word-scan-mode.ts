import type { ComponentChildren, ComponentType } from 'preact';
import type { ReadForWord } from './model.ts';
import type { ScanMode } from './scan-mode.ts';

/** One kind of thing, the pages that have it, and what can be done about it. */
export interface WordRow {
  readonly name: string;
  readonly text: string;
  readonly pages: readonly number[];
  readonly way?: ComponentChildren;
}

/** Whether pages without text are read. Chosen before there is a file, since a language is loaded. */
export interface ScanChoice {
  readonly isOn: boolean;
  /** On a page that is for scans there is nothing to choose. */
  readonly isFixed: boolean;
  turn(isOn: boolean): void;
  /** Returns a function that stops listening. */
  subscribe(listener: (isOn: boolean) => void): () => void;
}

/**
 * Reading scans on the way to a Word file (docs/tools/scan-to-word.md). Loaded apart, and not in a build
 * without text recognition, so the tool knows only its shape. Its sentences come with its texts.
 */
export interface WordScanMode extends Pick<ScanMode, 'Waiting' | 'Pages' | 'stop'> {
  readonly choice: ScanChoice;
  /** Above the file field: the choice, and with it the languages. */
  readonly Above: ScanMode['Languages'];
  /** Said about pages without text, once a file is open. */
  readonly willRead: string;
  readonly aboutImages: string;
  /** For a scan that came without the choice: what to do, and a button that begins again with it. */
  readonly Again: ComponentType<{ readonly onAgain: () => void }>;
  readonly noWords: string;
  readonly compared: string;
  readonly rowsOf: (reading: ReadForWord) => readonly WordRow[];
  /**
   * Where the words look like those of another language: which one, and the way back to the choice, since
   * nothing is loaded while a file is open. Only for a page with the sentences for it.
   */
  readonly Better: ComponentType<{ readonly reading: ReadForWord; readonly onAgain: () => void }>;
  /** Below the rows, for languages whose digits are read badly. */
  readonly Digits: ComponentType<{ readonly reading: ReadForWord }>;
}
