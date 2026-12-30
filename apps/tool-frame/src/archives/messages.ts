import type { ZipEntry, ZipProblem } from '@pdf-tools/pdf-core/zip/read';
import type { InsideReport } from '@pdf-tools/ui';
import type { ZipInput } from '@pdf-tools/pdf-core/zip/write';

/** What the page asks the worker for ZIP files. One question at a time, and one worker for each job. */
export type ZipRequest =
  | {
      readonly pack: readonly ZipInput[];
      readonly password: string | undefined;
      /**
       * Hides the names: the files go into a ZIP of this name, without a password, and that one alone into
       * the locked ZIP.
       */
      readonly inner?: string | undefined;
    }
  /** Opens the finished ZIP again, and compares every file in it with the one that was to be packed. */
  | {
      readonly check: Blob;
      readonly files: readonly ZipInput[];
      readonly password: string | undefined;
      readonly inner?: string | undefined;
    }
  | { readonly list: Blob; readonly password: string | undefined }
  | {
      readonly takeOut: Blob;
      readonly entries: readonly ZipEntry[];
      readonly password: string | undefined;
      /** Bytes that may come out in all. */
      readonly limit: number;
      /**
       * The one file is a ZIP in a locked ZIP, and is opened too: so many files come out of it at most.
       * What is in that one stays closed, or it could go on without end.
       */
      readonly mostInside?: number;
    };

/** What became of a ZIP inside a locked one. */
export interface Inside {
  readonly became: InsideReport['became'];
  /** The files in it, without its folders. */
  readonly count: number;
  /** Those that were to come out, and what came of each. */
  readonly entries: readonly ZipEntry[];
  readonly out: readonly TakenOut[];
}

export interface TakenOut {
  readonly index: number;
  readonly file?: Blob;
  readonly problem?: ZipProblem;
}

export type ZipAnswer =
  | { readonly share: number }
  /** The ZIP, and how many bytes each file takes in it. */
  | { readonly packed: Blob; readonly sizes: readonly number[] }
  | { readonly isRight: boolean }
  | { readonly entries: readonly ZipEntry[]; readonly isLocked: boolean; readonly opens: boolean }
  | { readonly out: readonly TakenOut[]; readonly inside?: Inside }
  | { readonly error: ZipProblem | 'too-large' | 'engine-failure' };
