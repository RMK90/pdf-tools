import { hasLoop, ROWS, type Strip } from './digit-strip.ts';

/**
 * What the reader of digits can say of a place, in the order of its outputs. The first is "nothing new",
 * and "x" is any letter or letters. "," stands for every sign of its shape: , ٫ ٬ ، The last is a space.
 */
export const SIGNS: readonly string[] = ['', ...Array.from('٠١٢٣٤٥٦٧٨٩0123456789۴۵۶.,/:-%()x ')];

export interface Layer {
  /** What comes in and goes out, and how far a place looks, in rows and columns. */
  readonly from: number;
  readonly to: number;
  readonly high: number;
  readonly wide: 1 | 3;
  /** Rows of paper added above and below. Columns always get enough to keep their number. */
  readonly pad: number;
  /** After it, the largest of so many rows and columns is kept. */
  readonly pool: readonly [rows: number, columns: number];
}

/** Six small layers. Each place of the last sees about two digits, and there are two dots to a place. */
export const LAYERS: readonly Layer[] = [
  { from: 1, to: 16, high: 3, wide: 3, pad: 1, pool: [2, 2] },
  { from: 16, to: 32, high: 3, wide: 3, pad: 1, pool: [2, 1] },
  { from: 32, to: 56, high: 3, wide: 3, pad: 1, pool: [2, 1] },
  { from: 56, to: 80, high: 3, wide: 3, pad: 0, pool: [1, 1] },
  { from: 80, to: 80, high: 1, wide: 3, pad: 0, pool: [1, 1] },
  { from: 80, to: SIGNS.length, high: 1, wide: 1, pad: 0, pool: [1, 1] },
];
export const weightsOf = ({ from, to, high, wide }: Layer): number => from * to * high * wide;

/** Of each layer its weights, by what goes out, what comes in, row and column, and one number for each output. */
export type Net = readonly { readonly weights: Float32Array; readonly bias: Float32Array }[];

export interface Sheets {
  readonly count: number;
  readonly rows: number;
  readonly columns: number;
  readonly dots: Float32Array;
}

/** The same rows with an empty column at each side. */
export function widened({ count, rows, columns, dots }: Sheets): Float32Array {
  const wider = new Float32Array(count * rows * (columns + 2));
  for (let row = 0; row < count * rows; row++)
    wider.set(dots.subarray(row * columns, (row + 1) * columns), row * (columns + 2) + 1);
  return wider;
}

/** Each output is a sum over what stands around a place. Written for speed: three columns at a time. */
export function convolved(
  { from, to, high, wide, pad }: Layer,
  { weights, bias }: Net[number],
  sheets: Sheets,
): Sheets {
  const { rows, columns } = sheets;
  const dots = widened(sheets);
  const newRows = rows + 2 * pad - high + 1;
  const out = new Float32Array(to * newRows * columns);
  let weight = 0;
  for (let k = 0; k < to; k++) {
    out.fill(bias[k] ?? 0, k * newRows * columns, (k + 1) * newRows * columns);
    for (let c = 0; c < from; c++)
      for (let y = 0; y < high; y++, weight += wide) {
        const middle = weights[weight + (wide === 3 ? 1 : 0)] ?? 0;
        const left = wide === 3 ? (weights[weight] ?? 0) : 0;
        const right = wide === 3 ? (weights[weight + 2] ?? 0) : 0;
        for (let row = Math.max(0, pad - y); row < newRows && row + y - pad < rows; row++) {
          const a = (k * newRows + row) * columns;
          const b = (c * rows + row + y - pad) * (columns + 2);
          for (let column = 0; column < columns; column++)
            out[a + column] =
              (out[a + column] ?? 0) +
              left * (dots[b + column] ?? 0) +
              middle * (dots[b + column + 1] ?? 0) +
              right * (dots[b + column + 2] ?? 0);
        }
      }
  }
  return { count: to, rows: newRows, columns, dots: out };
}

/** The largest of each few places, and nothing below zero. "chosen" says where each came from. */
export function pooled(
  { count, rows, columns, dots }: Sheets,
  [down, across]: Layer['pool'],
): Sheets & { readonly chosen: Int32Array } {
  const [newRows, newColumns] = [Math.floor(rows / down), Math.floor(columns / across)];
  const out = new Float32Array(count * newRows * newColumns);
  const chosen = new Int32Array(out.length).fill(-1);
  let at = 0;
  for (let k = 0; k < count; k++)
    for (let row = 0; row < newRows; row++)
      for (let column = 0; column < newColumns; column++, at++) {
        let best = 0;
        for (let y = 0; y < down; y++)
          for (let x = 0; x < across; x++) {
            const from = (k * rows + row * down + y) * columns + column * across + x;
            const value = dots[from] ?? 0;
            if (value > best) {
              best = value;
              chosen[at] = from;
            }
          }
        out[at] = best;
      }
  return { count, rows: newRows, columns: newColumns, dots: out, chosen };
}

export const sheetOf = ({ columns, dots }: Strip): Sheets => ({
  count: 1,
  rows: ROWS,
  columns,
  dots,
});

/** For every second column of the strip, how likely each sign is. Row by row, one row a place. */
export function likely(
  net: Net,
  strip: Strip,
): { readonly places: number; readonly shares: Float32Array } {
  let sheets = sheetOf(strip);
  for (const [at, layer] of LAYERS.entries()) {
    const own = net[at];
    if (own === undefined) throw new Error('A layer is missing');
    sheets = convolved(layer, own, sheets);
    if (at < LAYERS.length - 1) sheets = pooled(sheets, layer.pool);
  }
  return { places: sheets.columns, shares: sharesOf(sheets) };
}

/** From sums to shares of 1, by place. */
export function sharesOf({ count, columns, dots }: Sheets): Float32Array {
  const shares = new Float32Array(count * columns);
  for (let place = 0; place < columns; place++) {
    let most = -Infinity;
    for (let sign = 0; sign < count; sign++)
      most = Math.max(most, dots[sign * columns + place] ?? 0);
    let sum = 0;
    for (let sign = 0; sign < count; sign++) {
      const value = Math.exp((dots[sign * columns + place] ?? 0) - most);
      shares[place * count + sign] = value;
      sum += value;
    }
    for (let sign = 0; sign < count; sign++)
      shares[place * count + sign] = (shares[place * count + sign] ?? 0) / sum;
  }
  return shares;
}

/** One sign that was seen. "x" stands for letters, however many. */
export interface SeenSign {
  readonly sign: string;
  /** From 0 to 1. */
  readonly sure: number;
  /** Where its middle is, as a share of the length of the strip. */
  readonly at: number;
}

/** Below it, a ٩ that may be a ٦ is looked at once more, if the net sees so much of a ٦ in it. */
const [SURE_NINE, MAYBE_SIX] = [0.95, 0.03];
const [SIX, NINE] = [SIGNS.indexOf('٦'), SIGNS.indexOf('٩')];

/** The likeliest sign of each place, each once: "nothing new" stands between two that are alike. */
export function seenIn(net: Net, strip: Strip): SeenSign[] {
  const { places, shares } = likely(net, strip);
  const count = SIGNS.length;
  const seen: { sign: string; sure: number; at: number }[] = [];
  let last = 0;
  /** Old print draws ٦ with a head as large as that of a ٩, but open. */
  const nines = new Map<(typeof seen)[number], number>();
  for (let place = 0; place < places; place++) {
    let sign = 0;
    for (let one = 1; one < count; one++)
      if ((shares[place * count + one] ?? 0) > (shares[place * count + sign] ?? 0)) sign = one;
    const sure = shares[place * count + sign] ?? 0;
    const [name, at] = [SIGNS[sign] ?? '', (place + 0.5) / places];
    const own = seen.at(-1);
    if (sign !== 0) {
      if (own === undefined || (sign !== last && !(name === 'x' && own.sign === 'x')))
        seen.push({ sign: name, sure, at });
      else if (sure > own.sure) Object.assign(own, { sure, at });
    }
    const now = seen.at(-1);
    if (sign === NINE && now?.at === at) nines.set(now, shares[place * count + SIX] ?? 0);
    last = sign;
  }
  for (const [nine, share] of nines)
    if (nine.sure < SURE_NINE && share >= MAYBE_SIX && !hasLoop(strip, nine.at)) nine.sign = '٦';
  return seen;
}

/** The numbers of a net as text: whole ones from -127 to 127, a byte each, and how much one is worth. */
export interface PackedNet {
  /** For each output of each layer, what one step of its weights is worth, and its bias. */
  readonly scales: readonly (readonly number[])[];
  readonly biases: readonly (readonly number[])[];
  /** Base64, layer after layer. */
  readonly weights: string;
}

export function unpackedNet({ scales, biases, weights }: PackedNet): Net {
  const bytes = Int8Array.from(atob(weights), (letter) => letter.charCodeAt(0));
  let start = 0;
  return LAYERS.map((layer, at) => {
    const own = bytes.subarray(start, (start += weightsOf(layer)));
    const each = own.length / layer.to;
    return {
      weights: Float32Array.from(
        own,
        (one, place) => one * (scales[at]?.[Math.floor(place / each)] ?? 0),
      ),
      bias: Float32Array.from(biases[at] ?? []),
    };
  });
}
