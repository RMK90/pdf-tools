import type { OptionValues } from '@pdf-tools/ui';

const MEGA = 1_000_000;
/**
 * Mail carries a file as text, which is larger. Google counts after that, and says 37%. The other makers
 * do not say what they count (docs/studies/zip-passwords.md), so this is right in either case.
 */
const GROWS = 1.37;

/** The size of the email that was chosen, and what a ZIP may weigh to fit in it, in bytes. */
export function emailOf({
  email,
  megabytes,
}: OptionValues): { readonly limit: number; readonly room: number } | undefined {
  if (email === undefined || email === 'off') return undefined;
  // Such as "mb25". Names of digits alone would come before all others in the list.
  const limit = Number(email === 'other' ? megabytes : String(email).slice(2)) * MEGA;
  if (!(limit > 0)) return undefined;
  return { limit, room: Math.floor(limit / GROWS) };
}

export interface Fitting {
  /** As it was chosen, or without its hidden data. */
  readonly size: number;
  /** The smallest it was made, once it did not get down to its share. */
  least?: number;
}

/**
 * How much room each file gets. All give up the same part of their size. What one of them cannot give, the
 * others do.
 */
export function shares(files: readonly Fitting[], room: number): number[] {
  const fixed = files.reduce((sum, { least = 0 }) => sum + least, 0);
  const free = files.reduce((sum, { size, least }) => sum + (least === undefined ? size : 0), 0);
  const part = free === 0 ? 0 : Math.min(1, Math.max(0, room - fixed) / free);
  return files.map(({ size, least }) => least ?? Math.floor(size * part));
}
