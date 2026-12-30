/**
 * Why a ZIP, or a file in it, is not taken out.
 * "larger": more came out than the ZIP says, so it stopped there. "limit": more than this device should hold.
 */
export type ZipProblem =
  'not-a-zip' | 'damaged' | 'password' | 'unsupported' | 'overlaps' | 'larger' | 'limit';

export class ZipError extends Error {
  readonly problem: ZipProblem;

  constructor(problem: ZipProblem) {
    // Nothing of the file, which could end up in a report.
    super(problem);
    this.name = 'ZipError';
    this.problem = problem;
  }
}

export interface Locked {
  /** "zipcrypto" is the kind of 1990, which many programs still write. */
  readonly kind: 'aes' | 'zipcrypto';
  /** Of AES: 1 to 3, for 128 to 256 bits. */
  readonly strength: number;
  /** What the byte before the file must be. Only of ZipCrypto. */
  readonly check: number;
}

/** One file in a ZIP, as the list at its end describes it. Nothing of it was read yet. */
export interface ZipEntry {
  readonly index: number;
  /** As it is written there. What letters it stands for can be a guess, see "names.ts". */
  readonly name: Uint8Array;
  readonly isUtf8: boolean;
  /** Said by the ZIP, and not to be trusted. */
  readonly size: number;
  readonly packed: number;
  readonly isFolder: boolean;
  readonly locked?: Locked;
  /** It cannot be taken out. */
  readonly problem?: 'damaged' | 'unsupported' | 'overlaps';
  /** The name that stands before the file itself, when it is another one. */
  readonly otherName?: Uint8Array;
  /** For "takeOut". */
  readonly place: EntryPlace;
}

export interface EntryPlace {
  readonly start: number;
  readonly method: number;
  /** Undefined when the ZIP has none, as with the second form of AES. */
  readonly crc: number | undefined;
}
