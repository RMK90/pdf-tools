/**
 * Reads a QR code from a picture, for the tests alone. Written from the standard (ISO/IEC 18004) and apart
 * from the code that makes one: it shares nothing with that, and also counts differently.
 */
interface Grey {
  readonly width: number;
  readonly height: number;
  /** Whether a point is dark. */
  readonly isDark: (x: number, y: number) => boolean;
}
interface Spot {
  readonly x: number;
  readonly y: number;
}
export interface ReadCode {
  readonly text: string;
  readonly version: number;
  readonly level: 'L' | 'M' | 'Q' | 'H';
  readonly mask: number;
}

/** Blocks and their code words for repair, by version, for level M. The rest of the levels is not read. */
const BLOCKS_M = [
  [1, 10],
  [1, 16],
  [1, 26],
  [2, 18],
  [2, 24],
  [4, 16],
  [4, 18],
  [4, 22],
  [5, 22],
  [5, 26],
] as const;
const CENTRES = [[], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50]] as const;

/** Undefined if there is no code in the picture. Fails if there is one that is wrong. */
export function readQr(picture: Grey): ReadCode | undefined {
  const corners = findCorners(picture);
  if (corners === undefined) return undefined;
  return decode(sample(picture, corners));
}

/** The middles of the three large squares: where both others are at a right angle, then its right, then below. */
function findCorners(picture: Grey): readonly [Spot, Spot, Spot, number] | undefined {
  const found: { x: number; y: number; unit: number; count: number }[] = [];
  for (let y = 0; y < picture.height; y++) {
    for (const { middle, unit } of ringsIn((x) => picture.isDark(x, y), picture.width)) {
      const down = ringsIn((at) => picture.isDark(Math.floor(middle), at), picture.height).find(
        (one) => Math.abs(one.middle - y) < unit && Math.abs(one.unit - unit) < unit / 2,
      );
      if (down === undefined) continue;
      const spot = { x: middle, y: down.middle };
      const known = found.find((one) => Math.hypot(one.x - spot.x, one.y - spot.y) < unit * 2);
      if (known === undefined) found.push({ ...spot, unit, count: 1 });
      else {
        known.x = (known.x * known.count + spot.x) / (known.count + 1);
        known.y = (known.y * known.count + spot.y) / (known.count + 1);
        known.unit = (known.unit * known.count + unit) / (known.count + 1);
        known.count++;
      }
    }
  }
  const [a, b, c] = found.toSorted((one, other) => other.count - one.count);
  if (a === undefined || b === undefined || c === undefined) return undefined;
  const between = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);
  // Across from the longest side.
  const ways: readonly (readonly [Spot, Spot, Spot])[] = [
    [a, b, c],
    [b, a, c],
    [c, a, b],
  ];
  const [corner, one, other] = ways.reduce((best, way) =>
    between(way[1], way[2]) > between(best[1], best[2]) ? way : best,
  );
  const cross =
    (one.x - corner.x) * (other.y - corner.y) - (one.y - corner.y) * (other.x - corner.x);
  const unit = (a.unit + b.unit + c.unit) / 3;
  return cross > 0 ? [corner, one, other, unit] : [corner, other, one, unit];
}

/** Dark, light, dark, light, dark, as wide as 1, 1, 3, 1 and 1. */
function ringsIn(isDark: (at: number) => boolean, length: number) {
  const edges: number[] = [0];
  for (let at = 1; at < length; at++) if (isDark(at) !== isDark(at - 1)) edges.push(at);
  edges.push(length);
  const rings: { readonly middle: number; readonly unit: number }[] = [];
  for (let first = 0; first + 5 < edges.length; first++) {
    if (!isDark(edges[first] ?? 0)) continue;
    const own = edges.slice(first, first + 6);
    const widths = own.slice(1).map((edge, at) => edge - (own[at] ?? 0));
    const unit = widths.reduce((sum, width) => sum + width, 0) / 7;
    const isRing = widths.every(
      (width, at) => Math.abs(width - (at === 2 ? 3 : 1) * unit) < unit / 2,
    );
    if (isRing && unit >= 1) rings.push({ middle: ((own[2] ?? 0) + (own[3] ?? 0)) / 2, unit });
  }
  return rings;
}

/** The squares of the code, the first row at the top, as it was before it was turned. */
function sample(
  picture: Grey,
  [corner, right, below, unit]: readonly [Spot, Spot, Spot, number],
): boolean[][] {
  const far = Math.hypot(right.x - corner.x, right.y - corner.y) / unit;
  // The middles are 7 squares less apart than the code is wide, and that is 4 times the version and 17.
  const version = Math.round((far + 7 - 17) / 4);
  const size = version * 4 + 17;
  const step = (to: Spot) => ({
    x: (to.x - corner.x) / (size - 7),
    y: (to.y - corner.y) / (size - 7),
  });
  const [across, down] = [step(right), step(below)];
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_unused, column) =>
      picture.isDark(
        Math.floor(corner.x + across.x * (column - 3) + down.x * (row - 3)),
        Math.floor(corner.y + across.y * (column - 3) + down.y * (row - 3)),
      ),
    ),
  );
}

export function decode(rows: readonly (readonly boolean[])[]): ReadCode {
  const size = rows.length;
  const version = (size - 17) / 4;
  const at = (row: number, column: number) => (rows[row]?.[column] === true ? 1 : 0);

  // What it says of itself, twice: beside the first large square, and beside both others.
  const near = [0, 1, 2, 3, 4, 5, 7, 8].map((column) => at(8, column));
  near.push(...[7, 5, 4, 3, 2, 1, 0].map((row) => at(row, 8)));
  const others = [1, 2, 3, 4, 5, 6, 7].map((back) => at(size - back, 8));
  others.push(...[8, 7, 6, 5, 4, 3, 2, 1].map((back) => at(8, size - back)));
  if (near.join('') !== others.join('')) throw new Error('The two formats differ');
  if (at(size - 8, 8) !== 1) throw new Error('The dark square is missing');
  const format = parseInt(near.join(''), 2) ^ 0b101010000010010;
  if (rest(format, 0b10100110111) !== 0) throw new Error('The format is wrong');
  const level = (['M', 'L', 'H', 'Q'] as const)[format >> 13] ?? 'M';
  const mask = (format >> 10) & 7;
  if (level !== 'M') throw new Error(`Level ${level} is not read here`);
  if (version >= 7) {
    let [one, other] = [0, 0];
    for (let bit = 17; bit >= 0; bit--) {
      const [long, short] = [Math.floor(bit / 3), size - 11 + (bit % 3)];
      one = one * 2 + at(short, long);
      other = other * 2 + at(long, short);
    }
    if (one !== other || one >> 12 !== version || rest(one, 0b1111100100101) !== 0)
      throw new Error('The version is wrong');
  }

  const centres = version === 1 ? [] : [6, ...(CENTRES[version - 1] ?? [])];
  const isFixed = (row: number, column: number) => {
    if (row <= 8 && (column <= 8 || column >= size - 8)) return true;
    if (row >= size - 8 && column <= 8) return true;
    if (row === 6 || column === 6) return true;
    if (version >= 7 && ((row < 6 && column >= size - 11) || (column < 6 && row >= size - 11)))
      return true;
    return centres.some((r) =>
      centres.some((c) => {
        const isAtCorner =
          (r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6);
        return !isAtCorner && Math.abs(row - r) <= 2 && Math.abs(column - c) <= 2;
      }),
    );
  };
  const isTurned = [
    (r: number, c: number) => (r + c) % 2 === 0,
    (r: number) => r % 2 === 0,
    (_: number, c: number) => c % 3 === 0,
    (r: number, c: number) => (r + c) % 3 === 0,
    (r: number, c: number) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ][mask];
  if (isTurned === undefined) throw new Error('There is no such mask');

  const bits: number[] = [];
  let goesUp = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) {
      const row = goesUp ? size - 1 - step : step;
      for (const column of [right, right - 1])
        if (!isFixed(row, column)) bits.push(at(row, column) ^ (isTurned(row, column) ? 1 : 0));
    }
    goesUp = !goesUp;
  }
  const words = Array.from({ length: Math.floor(bits.length / 8) }, (_, word) =>
    parseInt(bits.slice(word * 8, word * 8 + 8).join(''), 2),
  );

  const [count, repair] = BLOCKS_M[version - 1] ?? [1, 10];
  const data = words.length - count * repair;
  const short = Math.floor(data / count);
  const lengths = Array.from({ length: count }, (_, block) =>
    block < count - (data % count) ? short : short + 1,
  );
  const blocks: number[][] = lengths.map(() => []);
  let next = 0;
  for (let place = 0; place <= short; place++)
    for (const [block, length] of lengths.entries())
      if (place < length) blocks[block]?.push(words[next++] ?? 0);
  const said = blocks.flatMap((block) => [...block]);
  for (let place = 0; place < repair; place++)
    for (const block of blocks) block.push(words[next++] ?? 0);
  for (const block of blocks)
    for (let root = 0; root < repair; root++)
      if (valueAt(block, power(root)) !== 0) throw new Error('A block is damaged');

  const all = said.map((word) => word.toString(2).padStart(8, '0')).join('');
  const take = (from: number, length: number) => parseInt(all.slice(from, from + length), 2);
  if (take(0, 4) !== 0b0100) throw new Error('Only bytes are read here');
  const long = version < 10 ? 8 : 16;
  const length = take(4, long);
  const bytes = Uint8Array.from({ length }, (_, byte) => take(4 + long + byte * 8, 8));
  return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), version, level, mask };
}

/** What is left of a number after a division without carrying. */
function rest(value: number, by: number): number {
  const length = (of: number) => 32 - Math.clz32(of);
  let left = value;
  while (length(left) >= length(by)) left ^= by << (length(left) - length(by));
  return left;
}

/** Counted by adding and doubling, in the field of 256 numbers of the standard. */
function times(one: number, other: number): number {
  let [sum, double] = [0, one];
  for (let left = other; left > 0; left >>= 1) {
    if (left % 2 === 1) sum ^= double;
    double = double < 128 ? double * 2 : (double * 2) ^ 0b100011101;
  }
  return sum;
}
const power = (of: number): number => (of === 0 ? 1 : times(2, power(of - 1)));
const valueAt = (block: readonly number[], x: number) =>
  block.reduce((sum, word) => times(sum, x) ^ word, 0);
