import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import type { ZipInput, ZipPassword } from '@pdf-tools/pdf-core/zip/write';

/** What a password adds to the bytes of a file: salt, check and seal, or the 12 bytes of the weak kind. */
const LOCK = { strong: 28, weak: 12 } as const;
/** The end of a ZIP. */
const END = 22;

export interface Around {
  readonly password: ZipPassword['kind'] | undefined;
  /** The name of the ZIP inside, when the names are hidden. */
  readonly inner: string | undefined;
}

/** What the lock adds to each file, which is nothing inside of a locked ZIP. */
export const lockOf = ({ password, inner }: Around): number =>
  password === undefined || inner !== undefined ? 0 : LOCK[password];

type Named = Pick<ZipInput, 'name' | 'modified'>;

/** What a ZIP says about one file, twice: before it, and in the list at the end. */
function saidOf({ name, modified }: Named, password: Around['password']): number {
  const letters = new TextEncoder().encode(entryNames([name])[0] ?? '').length;
  const extra = (password === 'strong' ? 11 : 0) + (modified === undefined ? 0 : 9);
  return 30 + 46 + 2 * (letters + extra);
}

/** The most that a file takes in a ZIP: its bytes, the lock, and what is said about it. */
export function weightOf(file: Named, bytes: number, around: Around): number {
  const own = around.inner === undefined ? around.password : undefined;
  return bytes + lockOf(around) + saidOf(file, own);
}

/** What a ZIP takes besides its files. */
export function shellOf({ password, inner }: Around): number {
  return inner === undefined
    ? END
    : END + weightOf({ name: inner }, END, { password, inner: undefined });
}
