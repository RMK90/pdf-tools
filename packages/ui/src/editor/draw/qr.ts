/**
 * Makes QR codes from bytes, by the standard (ISO/IEC 18004), in the ten smallest sizes and with level M of
 * repair, which gives back about 15 in 100 of the code. A longer text would need squares that a phone no longer
 * reads on paper at the size that people give a code on a page.
 */

/** Of each size: all code words, how many blocks they are in, and the words for repair in each block. */
const SIZES = [
  [26, 1, 10],
  [44, 1, 16],
  [70, 1, 26],
  [100, 2, 18],
  [134, 2, 24],
  [172, 4, 16],
  [196, 4, 18],
  [242, 4, 22],
  [292, 5, 22],
  [346, 5, 26],
] as const;
/** Up to this size the length is written in 8 bits, and in 16 from there. */
const LAST_SHORT = 9;
/** What fits into the largest size. */
export const MOST_BYTES = 213;

/** Numbers of the field with 256 elements that the standard counts in, as powers of 2, and back. */
const POWERS: number[] = [];
const LOGS: number[] = [];
for (let at = 0, value = 1; at < 255; at++) {
  POWERS[at] = value;
  LOGS[value] = at;
  value *= 2;
  if (value > 255) value ^= 0x11d;
}
const times = (one: number, other: number) =>
  one === 0 || other === 0 ? 0 : (POWERS[((LOGS[one] ?? 0) + (LOGS[other] ?? 0)) % 255] ?? 0);

/** The words with which a reader repairs a block: what is left of a division by a fixed polynomial. */
export function repairOf(data: readonly number[], count: number): number[] {
  let divisor = [1];
  for (let root = 0; root < count; root++) {
    const by = POWERS[root] ?? 0;
    divisor = [...divisor, 0].map((value, at) => value ^ times(divisor[at - 1] ?? 0, by));
  }
  const left = [...data, ...Array.from({ length: count }, () => 0)];
  for (let at = 0; at < data.length; at++) {
    const by = left[at] ?? 0;
    for (const [place, value] of divisor.entries())
      left[at + place] = (left[at + place] ?? 0) ^ times(value, by);
  }
  return left.slice(data.length);
}

/** A number, and behind it what is left when it is divided by another without carrying. */
function withRest(value: number, by: number): number {
  const bits = 31 - Math.clz32(by);
  let left = value << bits;
  for (let bit = 31 - Math.clz32(left); left !== 0 && bit >= bits; bit = 31 - Math.clz32(left))
    left ^= by << (bit - bits);
  return (value << bits) | left;
}

/** Level M is 00 in the first two bits, and the mask follows. */
export const formatOf = (mask: number): number => withRest(mask, 0x537) ^ 0x5412;
export const versionOf = (version: number): number => withRest(version, 0x1f25);

const MASKS: readonly ((row: number, column: number) => boolean)[] = [
  (row, column) => (row + column) % 2 === 0,
  (row) => row % 2 === 0,
  (_, column) => column % 3 === 0,
  (row, column) => (row + column) % 3 === 0,
  (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
  (row, column) => ((row * column) % 2) + ((row * column) % 3) === 0,
  (row, column) => (((row * column) % 2) + ((row * column) % 3)) % 2 === 0,
  (row, column) => (((row + column) % 2) + ((row * column) % 3)) % 2 === 0,
];

/** Rows of dark and light squares, without the room around them. Undefined if the text is too long. */
export function qrCode(text: string): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text);
  const version =
    SIZES.findIndex(([all, blocks, repair], at) => {
      const head = at < LAST_SHORT ? 2 : 3;
      return bytes.length + head <= all - blocks * repair;
    }) + 1;
  if (version === 0) return undefined;
  const words = wordsOf(bytes, version);
  let best: { readonly rows: boolean[][]; readonly score: number } | undefined;
  for (const mask of MASKS.keys()) {
    const rows = draw(words, version, mask);
    const score = penalty(rows);
    if (best === undefined || score < best.score) best = { rows, score };
  }
  return best?.rows;
}

/** The data and its repair words, in the order in which they are drawn. */
function wordsOf(bytes: Uint8Array, version: number): number[] {
  const [all, count, repair] = SIZES[version - 1] ?? SIZES[0];
  const room = all - count * repair;
  // "Bytes", how many, the bytes themselves and an end, which together fill whole words.
  const length = version <= LAST_SHORT ? [bytes.length] : [bytes.length >> 8, bytes.length & 255];
  const halves = [4, ...[...length, ...bytes].flatMap((byte) => [byte >> 4, byte & 15]), 0];
  const data = Array.from(
    { length: halves.length / 2 },
    (_, at) => (halves[at * 2] ?? 0) * 16 + (halves[at * 2 + 1] ?? 0),
  );
  for (let filler = 0xec; data.length < room; filler ^= 0xec ^ 0x11) data.push(filler);

  const blocks: number[][] = [];
  for (let block = 0, from = 0; block < count; block++) {
    // The last ones are longer by a word where they are not all alike.
    const size = Math.floor(room / count) + (block >= count - (room % count) ? 1 : 0);
    blocks.push(data.slice(from, from + size));
    from += size;
  }
  const inTurn = (of: readonly (readonly number[])[]) =>
    Array.from({ length: Math.max(...of.map((one) => one.length)) }, (_, at) =>
      of.flatMap((one) => one[at] ?? []),
    ).flat();
  return [...inTurn(blocks), ...inTurn(blocks.map((block) => repairOf(block, repair)))];
}

function draw(words: readonly number[], version: number, mask: number): boolean[][] {
  const size = version * 4 + 17;
  const squares: (boolean | undefined)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => undefined),
  );
  const set = (row: number, column: number, isDark: boolean) => {
    const own = squares[row];
    if (own !== undefined && column >= 0 && column < size) own[column] = isDark;
  };

  for (let at = 0; at < size; at++) {
    set(6, at, at % 2 === 0);
    set(at, 6, at % 2 === 0);
  }
  // Rings around a middle: how far a square is from it decides.
  const rings = (row: number, column: number, reach: number, light: readonly number[]) => {
    for (let down = -reach; down <= reach; down++)
      for (let across = -reach; across <= reach; across++)
        set(
          row + down,
          column + across,
          !light.includes(Math.max(Math.abs(down), Math.abs(across))),
        );
  };
  const centres = centresOf(version);
  const last = centres.at(-1) ?? 0;
  for (const row of centres)
    for (const column of centres)
      if (!((row === 6 && (column === 6 || column === last)) || (column === 6 && row === last)))
        rings(row, column, 2, [1]);
  rings(3, 3, 4, [2, 4]);
  rings(3, size - 4, 4, [2, 4]);
  rings(size - 4, 3, 4, [2, 4]);

  const format = formatOf(mask);
  const isSet = (value: number, bit: number) => ((value >> bit) & 1) === 1;
  for (let bit = 0; bit < 15; bit++) {
    const isDark = isSet(format, bit);
    // Down the left large square and then along it, leaving out the row and the column of the dots.
    if (bit < 8) set(bit < 6 ? bit : bit + 1, 8, isDark);
    else set(8, bit === 8 ? 7 : 14 - bit, isDark);
    if (bit < 8) set(8, size - 1 - bit, isDark);
    else set(size - 15 + bit, 8, isDark);
  }
  set(size - 8, 8, true);
  if (version >= 7) {
    const own = versionOf(version);
    for (let bit = 0; bit < 18; bit++) {
      const [long, short] = [Math.floor(bit / 3), size - 11 + (bit % 3)];
      set(long, short, isSet(own, bit));
      set(short, long, isSet(own, bit));
    }
  }

  let bit = 0;
  const isTurned = MASKS[mask];
  // Two columns at a time from the right, up and down in turn. The column of dots is left out.
  for (let pair = 0; pair < (size - 1) / 2; pair++) {
    const right = size - 1 - pair * 2;
    const from = right <= 6 ? right - 1 : right;
    for (let step = 0; step < size; step++) {
      const row = pair % 2 === 0 ? size - 1 - step : step;
      for (const column of [from, from - 1]) {
        if (squares[row]?.[column] !== undefined) continue;
        const isDark = isSet(words[bit >> 3] ?? 0, 7 - (bit & 7));
        set(row, column, isDark !== (isTurned?.(row, column) ?? false));
        bit++;
      }
    }
  }
  return squares.map((row) => row.map((isDark) => isDark === true));
}

/** Of the small rings: at 6, near the end, and one between them from size 7 on. */
function centresOf(version: number): readonly number[] {
  if (version === 1) return [];
  const last = version * 4 + 10;
  return version < 7 ? [6, last] : [6, (6 + last) / 2, last];
}

/** How much there is in a code that disturbs a reader, by the four rules of the standard. */
function penalty(rows: readonly (readonly boolean[])[]): number {
  const size = rows.length;
  const at = (row: number, column: number) => rows[row]?.[column] === true;
  let score = 0;
  const lines = [
    ...rows.map((row) => row.map((isDark) => (isDark ? '1' : '0')).join('')),
    ...rows.map((_, column) => rows.map((row) => (row[column] === true ? '1' : '0')).join('')),
  ];
  for (const line of lines) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) score += run.length - 2;
    // Looks like the large squares at the corners.
    score += 40 * [...line.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let row = 0; row < size - 1; row++)
    for (let column = 0; column < size - 1; column++) {
      const own = at(row, column);
      if (
        own === at(row, column + 1) &&
        own === at(row + 1, column) &&
        own === at(row + 1, column + 1)
      )
        score += 3;
    }
  const dark = rows.flat().filter(Boolean).length / size ** 2;
  return score + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
}
