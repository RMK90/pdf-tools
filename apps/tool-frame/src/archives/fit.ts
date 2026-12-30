import type { ZipInput } from '@pdf-tools/pdf-core/zip/write';
import type { Without } from './clean.ts';
import { shares, type Fitting } from './email.ts';
import type { Smaller } from './smaller.ts';

/** A file on its way into the ZIP. */
export interface Ready extends ZipInput {
  /** Its hidden data was taken out, and may not come back. */
  readonly without?: Without;
}

/** What one file cannot give is asked of the others, at most as often as this. */
const ROUNDS = 3;
/** For what the ZIP says about each file, which can change by a few bytes. */
const SPARE = 1000;

/**
 * Makes files smaller until all of them together fit in "room". What cannot get smaller stays as it is.
 * "sizes" is what each takes in the ZIP, and "around" what the ZIP itself takes.
 */
export async function fitTogether(
  files: readonly Ready[],
  { sizes, room }: { readonly sizes: readonly number[]; readonly room: number },
  smallerOf: (file: Ready) => Promise<Smaller | undefined>,
  onProgress: (share: number) => void,
): Promise<Ready[]> {
  const made = [...files];
  const able: (Fitting & { readonly at: number; readonly smaller: Smaller })[] = [];
  for (const [at, file] of files.entries()) {
    const smaller = await smallerOf(file);
    if (smaller !== undefined) able.push({ at, smaller, size: sizes[at] ?? file.file.size });
    onProgress((0.2 * (at + 1)) / files.length);
  }
  const stays =
    sizes.reduce((sum, size) => sum + size, 0) - able.reduce((sum, { size }) => sum + size, 0);
  const left = room - stays - SPARE;
  let done = 0;
  for (let round = 0; round < ROUNDS; round++) {
    const targets = shares(able, left);
    let isMissed = false;
    for (const [index, one] of able.entries()) {
      const target = targets[index] ?? 0;
      const file = files[one.at];
      if (file === undefined || one.least !== undefined) continue;
      const result = await one.smaller(target);
      made[one.at] = { ...file, file: result };
      if (result.size > target) {
        one.least = result.size;
        isMissed = true;
      }
      onProgress(1 - 0.8 * 0.9 ** ++done);
    }
    const now = able.reduce((sum, { at }) => sum + (made[at]?.file.size ?? 0), 0);
    if (!isMissed || now <= left) break;
  }
  return made;
}
