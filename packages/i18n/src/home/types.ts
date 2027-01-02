import type { Message } from '../format.ts';

/** The groups of tools by task. Six ids are those of the older home page, see "tasks" in packages/tools. */
type Group = 'sign' | 'convert' | 'organise' | 'protect' | 'edit' | 'optimise' | 'images' | 'files';

/** What the card "Open a file" says inside of the tool frame. */
export interface OpenWords {
  /** While a file is held over the window. */
  readonly drop: Message;
  readonly question: Message;
  /** The button that begins again. */
  readonly another: Message;
  readonly scan: Message;
  readonly image: Message;
  readonly archive: Message;
  /** Several files of one kind, or of several. With "{count}". */
  readonly files: Message;
  /** No tool but the one that makes a ZIP takes it. */
  readonly unknown: Message;
  readonly mixed: Message;
  readonly empty: Message;
  readonly folder: Message;
  readonly damaged: Message;
  /** With "{limit}". */
  readonly tooLarge: Message;
  /** The engine did not load. */
  readonly notLoaded: Message;
  /** For tools that load a language before they have a file. With "{tools}", two or more. */
  readonly again: Message;
}

/** Beside a tool on the home page: what was measured, in few words, and on what. */
interface Measured {
  readonly figure: string;
  readonly on: string;
}

/** The words of the home page with "Open a file" (S47), and of nothing else. */
export interface HomeWords {
  readonly groups: Readonly<Record<Group, string>>;
  readonly intro: string;
  readonly ticks: { readonly device: string; readonly tested: string; readonly source: string };
  readonly card: {
    readonly title: string;
    readonly text: string;
    readonly uploads: string;
    readonly all: string;
  };
  readonly open: OpenWords;
  readonly measured: {
    readonly title: string;
    readonly how: string;
    readonly word: Measured;
    readonly arabic: Measured;
    readonly hidden: Measured;
    readonly ocr: Measured;
  };
  /** The page for ID photos in a list. Its own heading is a sentence. */
  readonly idPhoto: string;
  readonly star: string;
  /** For a build with all seven. */
  readonly languages: { readonly title: string; readonly text: string };
  readonly source: { readonly title: string; readonly text: string };
  readonly search: {
    /** What a size that has no page of its own leads to, with "{size}". */
    readonly pdfTo: string;
    readonly imageTo: string;
    readonly none: string;
    readonly noneText: string;
    /** For screen readers. With "{count}". */
    readonly found: Message;
  };
}
