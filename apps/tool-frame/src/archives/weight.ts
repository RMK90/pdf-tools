import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import type { ZipInput } from '@pdf-tools/pdf-core/zip/write';

/** What a password adds to the bytes of a file: salt, check and seal. And to what is said of it, once. */
const [LOCK, SAID] = [28, 11];
/** The end of a ZIP. */
const END = 22;

export interface Around {
  readonly isLocked: boolean;
  /** The name of the ZIP inside, when the names are hidden. */
  readonly inner: string | undefined;
}

/** What the lock adds to each file, which is nothing inside of a locked ZIP. */
export const lockOf = ({ isLocked, inner }: Around): number =>
  isLocked && inner === undefined ? LOCK : 0;

type Named = Pick<ZipInput, 'name' | 'modified'>;

/** What a ZIP says about one file, twice: before it, and in the list at the end. */
function saidOf({ name, modified }: Named, isLocked: boolean): number {
  const letters = new TextEncoder().encode(entryNames([name])[0] ?? '').length;
  const extra = (isLocked ? SAID : 0) + (modified === undefined ? 0 : 9);
  return 30 + 46 + 2 * (letters + extra);
}

/** The most that a file takes in a ZIP: its bytes, the lock, and what is said about it. */
export function weightOf(file: Named, bytes: number, around: Around): number {
  return bytes + lockOf(around) + saidOf(file, lockOf(around) > 0);
}

/** What a ZIP takes besides its files. */
export function shellOf({ isLocked, inner }: Around): number {
  return inner === undefined
    ? END
    : END + weightOf({ name: inner }, END, { isLocked, inner: undefined });
}
