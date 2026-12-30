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
