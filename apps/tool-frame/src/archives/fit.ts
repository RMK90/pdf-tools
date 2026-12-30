import { entryNames } from '@pdf-tools/pdf-core/zip/entry-names';
import type { ZipInput } from '@pdf-tools/pdf-core/zip/write';
import type { Without } from './clean.ts';
import type { MakeSmaller, Smaller } from './smaller.ts';
import { spread } from './spread.ts';
import { shellOf, weightOf, type Around } from './weight.ts';

/** A file on its way into the ZIP. */
export interface Ready extends ZipInput {
  /** Its hidden data was taken out, and may not come back. */
  readonly without?: Without;
}

/** A file, and what is known of how small it gets. */
export interface Weighed {
  readonly file: Ready;
  /** Its bytes in a ZIP as it is, which can be fewer than it has. */
  readonly size: number;
  /** The smallest it gets. Made once and kept. Undefined for what cannot get smaller. */
  readonly least?: Smaller;
  readonly smaller?: MakeSmaller;
}

/** A file as it goes into a ZIP. */
export interface Fitted {
  readonly file: Ready;
  /** Of a file that was made smaller. */
  readonly made?: Smaller;
}

/**
 * With the names that they get in a ZIP. A number in a name takes room, too, and files of several ZIPs may
 * be taken out into one folder.
 */
export function uniquelyNamed(files: readonly Ready[]): Ready[] {
  const names = entryNames(files.map(({ name }) => name));
  return files.map((file, at) => ({ ...file, name: names[at] ?? file.name }));
}

const leastOf = ({ size, least }: Weighed) => least?.file.size ?? size;

/**
 * Makes each file as small as it gets, and keeps that. So the tool knows whether anything fits before it
 * gives away the quality of any file.
 */
export async function weigh(
  files: readonly Ready[],
  sizes: readonly number[],
  smallerOf: (file: Ready) => Promise<MakeSmaller | undefined>,
  onProgress: (share: number) => void,
): Promise<Weighed[]> {
  const weighed: Weighed[] = [];
  for (const [at, file] of files.entries()) {
    const size = sizes[at] ?? file.file.size;
    const smaller = await smallerOf(file);
    const least = await smaller?.(1);
    weighed.push({
      file,
      size,
      ...(smaller !== undefined && least !== undefined && least.file.size < size
        ? { smaller, least }
        : {}),
    });
    onProgress((at + 1) / files.length);
  }
  return weighed;
}

/** What one ZIP of all files takes, with every file at its smallest. */
export const leastWeight = (files: readonly Weighed[], around: Around): number =>
  files.reduce((sum, one) => sum + weightOf(one.file, leastOf(one), around), shellOf(around));

/**
 * Makes files smaller until one ZIP of them takes "room" at most. Undefined if every file at its smallest
 * is still too much, and then none is made smaller.
 */
export async function fitTogether(
  files: readonly Weighed[],
  room: number,
  around: Around,
  onProgress: (share: number) => void,
): Promise<Fitted[] | undefined> {
  if (leastWeight(files, around) > room) return undefined;
  const said = files.reduce((sum, { file }) => sum + weightOf(file, 0, around), shellOf(around));
  const targets = shares(
    files.map((one) => ({ size: one.size, least: leastOf(one) })),
    room - said,
  );
  const fitted: Fitted[] = [];
  for (const [at, one] of files.entries()) {
    fitted.push(await fitTo(one, targets[at] ?? 0));
    onProgress((at + 1) / files.length);
  }
  return fitted;
}

/** A file in "target" bytes at most, as good as that allows. It is known to get there. */
export async function fitTo(one: Weighed, target: number): Promise<Fitted> {
  const { file, size, least, smaller } = one;
  if (size <= target || least === undefined || smaller === undefined) return { file };
  const made = least.file.size >= target ? least : await smaller(target);
  const best = made.file.size <= target ? made : least;
  return { file: { ...file, file: best.file }, made: best };
}

/**
 * How many bytes each file gets. All give up the same part of their size. What one of them cannot give,
 * the others do.
 */
export function shares(
  files: readonly { readonly size: number; readonly least: number }[],
  room: number,
): number[] {
  const held = new Set<number>();
  for (;;) {
    let [left, free] = [room, 0];
    for (const [at, { size, least }] of files.entries())
      if (held.has(at)) left -= least;
      else free += size;
    const part = free === 0 ? 0 : Math.min(1, Math.max(0, left) / free);
    const short = files.flatMap(({ size, least }, at) =>
      !held.has(at) && Math.floor(size * part) < least ? [at] : [],
    );
    if (short.length === 0)
      return files.map(({ size, least }, at) => (held.has(at) ? least : Math.floor(size * part)));
    for (const at of short) held.add(at);
  }
}

/** How files go into several ZIPs that each fit in one email. By their places in the list. */
export interface Plan {
  readonly zips: readonly (readonly number[])[];
  /** They do not fit in an email of their own, and are made smaller: to how many bytes. */
  readonly shrinks: ReadonlyMap<number, number>;
  /** They do not fit in an email of their own, however small they are made. They stay out. */
  readonly tooLarge: readonly number[];
}

/** Of a ZIP, for a file that has to be made smaller. So a small file can still go with it. */
const NEARLY_ALL = 0.9;

/** No file is made smaller here, but those that are larger than a whole email. */
export function planned(files: readonly Weighed[], room: number, around: Around): Plan {
  const free = room - shellOf(around);
  const ownRoom = (at: number) => {
    const one = files[at];
    return one === undefined ? 0 : free - weightOf(one.file, 0, around);
  };
  const places = files.map((_, at) => at);
  const tooLarge = places.filter((at) => {
    const one = files[at];
    return one !== undefined && leastOf(one) > ownRoom(at);
  });
  const shrinking = places.filter(
    (at) => (files[at]?.size ?? 0) > ownRoom(at) && !tooLarge.includes(at),
  );
  const going = places.filter((at) => !tooLarge.includes(at));
  const weights = going.map((at) => {
    const one = files[at];
    if (one === undefined) return 0;
    return shrinking.includes(at)
      ? Math.max(weightOf(one.file, leastOf(one), around), Math.floor(free * NEARLY_ALL))
      : weightOf(one.file, one.size, around);
  });
  const zips = spread(weights, free).map((zip) => zip.map((at) => going[at] ?? 0));
  const shrinks = new Map(
    zips.flatMap((zip) =>
      zip
        .filter((at) => shrinking.includes(at))
        .map((at) => {
          const others = zip.filter((other) => other !== at);
          const taken = others.reduce(
            (sum, other) => sum + (weights[going.indexOf(other)] ?? 0),
            0,
          );
          return [at, ownRoom(at) - taken] as const;
        }),
    ),
  );
  return { zips, shrinks, tooLarge };
}
