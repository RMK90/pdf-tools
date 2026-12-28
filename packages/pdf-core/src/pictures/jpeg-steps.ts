/**
 * How a JPG is written: how coarse, and with how much of its colour. Read from the source, so that nothing
 * is written anew worse than it came (docs/tools/images.md, "Writing a JPG").
 */
/** How many dots across and down share one colour. One and one keep the colour of every dot. */
export type Sampling = readonly [across: 1 | 2, down: 1 | 2];
/** How coarse each of the 64 waves of a block is stored, row by row: of lightness, and of colour. */
export type Steps = readonly [lightness: readonly number[], colour: readonly number[]];

export interface Written {
  readonly sampling: Sampling;
  /** Only a JPG says it in these terms. */
  readonly steps?: Steps;
}

/** The order in which a file lists the waves. */
export const ZIGZAG = [
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20,
  13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52,
  45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
] as const;

/** The examples of ITU-T T.81, annex K, from which every program counts its "quality". */
const EXAMPLES: Steps = [
  [
    16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
    14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113,
    92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
  ],
  [
    17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99,
    47, 66, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
    99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99,
  ],
];

/** The steps of a quality from 0 to 1, as libjpeg and the browsers count it. */
export function stepsOf(quality: number): Steps {
  const percent = Math.min(100, Math.max(1, Math.round(quality * 100)));
  const scale = percent < 50 ? 5000 / percent : 200 - percent * 2;
  const table = (example: readonly number[]) =>
    example.map((step) => Math.min(255, Math.max(1, Math.floor((step * scale + 50) / 100))));
  return [table(EXAMPLES[0]), table(EXAMPLES[1])];
}

/** Cannot be told from the original by looking at it. */
export const BEST = 0.92;
/** Finer than this only makes the file larger. */
const FINEST = 0.98;

/** Never coarser than the source, and never coarser than what cannot be told from it. */
export function stepsFor(source: Steps | undefined): Steps {
  const [least, finest] = [stepsOf(BEST), stepsOf(FINEST)];
  const table = (which: 0 | 1) =>
    least[which].map((step, at) =>
      Math.max(finest[which][at] ?? 1, Math.min(step, source?.[which][at] ?? step)),
    );
  return [table(0), table(1)];
}

/** What a JPG says about how it was written. */
export function jpegWritten(bytes: Uint8Array): Written | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const tables = new Map<number, number[]>();
  for (let at = 2; at + 4 <= bytes.length;) {
    if (bytes[at] !== 0xff) return undefined;
    const block = bytes[at + 1] ?? 0;
    // Bytes that only fill up.
    if (block === 0xff) {
      at++;
      continue;
    }
    const length = view.getUint16(at + 2);
    const body = bytes.subarray(at + 4, at + 2 + length);
    if (block === 0xdb) readTables(body, tables);
    // Every kind of frame, but for the tables that share its numbers.
    if (block >= 0xc0 && block <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(block))
      return ofFrame(body, tables);
    if (block === 0xda) return undefined;
    at += 2 + length;
  }
  return undefined;
}

function readTables(body: Uint8Array, tables: Map<number, number[]>): void {
  for (let at = 0; at < body.length;) {
    const about = body[at++] ?? 0;
    const wide = about >> 4 === 0 ? 1 : 2;
    const table = new Array<number>(64).fill(1);
    for (const [index, place] of ZIGZAG.entries()) {
      const first = body[at + index * wide] ?? 1;
      table[place] = wide === 1 ? first : first * 256 + (body[at + index * wide + 1] ?? 0);
    }
    tables.set(about & 15, table);
    at += 64 * wide;
  }
}

function ofFrame(body: Uint8Array, tables: ReadonlyMap<number, number[]>): Written {
  const count = body[5] ?? 0;
  const part = (at: number) => body.subarray(6 + at * 3, 9 + at * 3);
  const shares = (at: number) => [(part(at)[1] ?? 0x11) >> 4, (part(at)[1] ?? 0x11) & 15] as const;
  const [first, second] = [shares(0), shares(1)];
  // Grey has no colour to lose, and four inks are no lightness and colour.
  const isColour = count === 3;
  const share = (at: 0 | 1) => (isColour && first[at] > second[at] ? 2 : 1);
  const lightness = tables.get(part(0)[2] ?? 0);
  const colour = tables.get(part(1)[2] ?? 1);
  return {
    sampling: [share(0), share(1)],
    ...(lightness === undefined
      ? {}
      : { steps: [lightness, (isColour ? colour : undefined) ?? stepsOf(BEST)[1]] }),
  };
}

/**
 * The quality, from 0 to 100, for a program that takes only that: the lowest whose steps are nowhere
 * coarser than these, and between the same limits as above.
 */
export function qualityFor(source: Steps | undefined): number {
  const steps = stepsFor(source);
  const isFine = (quality: number) =>
    stepsOf(quality / 100).every((table, which) =>
      table.every((step, at) => step <= (steps[which]?.[at] ?? 1)),
    );
  let quality = Math.round(BEST * 100);
  while (quality < FINEST * 100 && !isFine(quality)) quality++;
  return quality;
}
