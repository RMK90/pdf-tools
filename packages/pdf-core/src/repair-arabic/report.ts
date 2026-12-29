/** A few words of a page as they come out of the file, and as they come out of the repaired copy. */
export interface ArabicExample {
  readonly before: string;
  readonly after: string;
  /** Counted from 0. */
  readonly page: number;
}

/** What a repair would do to a file, and what it cannot do (docs/tools/repair-arabic.md). */
export interface ArabicReport {
  /** All that the pages write, in any language. None where the pages are only pictures. */
  readonly letters: number;
  readonly hasPictures: boolean;
  /** Letters whose entry in a table is missing, wrong, or two letters for one sign. */
  readonly repairs: number;
  /** In so many fonts. */
  readonly fonts: number;
  /** Letters whose font does not say what they are. */
  readonly unreadable: number;
  readonly examples: readonly ArabicExample[];
  readonly isSigned: boolean;
}

export type RepairedArabic =
  | { readonly outcome: 'nothing' }
  | {
      readonly outcome: 'done';
      readonly file: Blob;
      readonly repairs: number;
      readonly fonts: number;
      readonly unreadable: number;
      readonly wasSigned: boolean;
    }
  | {
      /** The finished copy did not pass its check. There is no file. */
      readonly outcome: 'refused';
      /** "look": a page looks different. "other": something else changed. "source": a letter without one. */
      readonly reason: 'look' | 'other' | 'source';
    };
