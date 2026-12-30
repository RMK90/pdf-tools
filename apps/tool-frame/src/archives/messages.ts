import type { ZipEntry, ZipProblem } from '@pdf-tools/pdf-core/zip/read';
import type { ZipInput, ZipPassword } from '@pdf-tools/pdf-core/zip/write';

/** What the page asks the worker for ZIP files. One question at a time, and one worker for each job. */
export type ZipRequest =
  | {
      readonly pack: readonly ZipInput[];
      readonly password: ZipPassword | undefined;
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
    };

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
  | { readonly out: readonly TakenOut[] }
  | { readonly error: ZipProblem | 'too-large' | 'engine-failure' };
