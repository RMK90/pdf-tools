import type { Locale } from '@pdf-tools/i18n/words';
import type { ComponentType } from 'preact';
import type { PagesDone, ScanAnswer, ScanReport } from './model.ts';

export interface ScanLanguageState {
  /** That of the page. */
  readonly own: Locale;
  readonly second: Locale | undefined;
  /** "waiting" until it is worth loading anything, see "warm-up.ts" in the tool frame. */
  readonly status: 'waiting' | 'loading' | 'ready' | 'failed';
}

/** The languages that are read, for as long as there is no file. */
export interface ScanLanguageChoice {
  readonly state: ScanLanguageState;
  /** Returns a function that stops listening. */
  subscribe(listener: (state: ScanLanguageState) => void): () => void;
  /** The size of the language of the page, or of another one. The same on every page. */
  bytesOf(second?: Locale): number;
  /** A language that is loaded without having been chosen: French reads the numbers beside Arabic. */
  readonly helper: Locale | undefined;
  choose(second: Locale | undefined): void;
  retry(): void;
}

/**
 * Reading scans (docs/tools/ocr.md). Loaded apart, by its own page alone, so the tool knows only its
 * shape. Its sentences come with its texts.
 */
export interface ScanMode {
  /**
   * Above the file field: which languages are read, and whether they are there. The tool has a button
   * of its own to try again when more than a language is lost, and it asks for the languages as well.
   */
  readonly Languages: ComponentType<{ readonly isToolLost: boolean }>;
  /** In place of the tool while a file waits for a language. Shows nothing once it is there. */
  readonly Waiting: ComponentType;
  /** Beside the button that ends the work, and what that button says. */
  readonly Pages: ComponentType<{ readonly pages: PagesDone }>;
  readonly stop: string;
  readonly Text: ComponentType<{ readonly report: ScanReport }>;
  readonly Words: ComponentType<{ readonly report: ScanReport }>;
  /** "onRestart" leads back to where a file is chosen, and with it the language. */
  readonly Answer: ComponentType<{
    readonly report: ScanAnswer;
    readonly onRestart: () => void;
  }>;
  readonly titleOf: (report: ScanAnswer) => string;
  readonly nameOf: (language: Locale) => string;
  /** The next time that the choice of a language is there, it has the focus. */
  readonly askForLanguage: () => void;
  /** Said when several files were chosen that do not go together. */
  readonly firstOnly: string;
}
