/**
 * A PNG with a list of colours instead of a colour for every pixel. It is what makes a PNG smaller:
 * browsers write only the large kind. Pure code, so that it runs in a worker.
 */
interface Pixels {
  readonly width: number;
  readonly height: number;
  /** RGBA. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** Colours are counted in cells of this many bits for each of red, green, blue and opacity. */
const CELL_BITS = 5;
const CELLS = 1 << (4 * CELL_BITS);

/** At most "most" colours, 256 or fewer. Pictures that have no more keep every one exactly. */
export async function palettePng(picture: Pixels, most: number): Promise<Blob> {
  const exact = exactColours(picture.pixels, most);
  const { palette, indexes } = exact ?? fewerColours(picture, most);
  return write(picture, palette, indexes);
}

interface Indexed {
  /** RGBA, four values for each colour. */
  readonly palette: Uint8Array<ArrayBuffer>;
  readonly indexes: Uint8Array;
}

/** A see-through pixel has no colour, whatever the file says it is. */
const packed = (pixels: Uint8ClampedArray, at: number): number =>
  pixels[at + 3] === 0
    ? 0
    : (((pixels[at] ?? 0) << 24) |
        ((pixels[at + 1] ?? 0) << 16) |
        ((pixels[at + 2] ?? 0) << 8) |
        (pixels[at + 3] ?? 0)) >>>
      0;

function exactColours(pixels: Uint8ClampedArray, most: number): Indexed | undefined {
  const known = new Map<number, number>();
  const indexes = new Uint8Array(pixels.length / 4);
  let [last, lastIndex] = [-1, 0];
  for (let at = 0; at < pixels.length; at += 4) {
    const colour = packed(pixels, at);
    if (colour !== last) {
      let index = known.get(colour);
      if (index === undefined) {
        if (known.size === most) return undefined;
        index = known.size;
        known.set(colour, index);
      }
      [last, lastIndex] = [colour, index];
    }
    indexes[at / 4] = lastIndex;
  }
  const palette = new Uint8Array(known.size * 4);
  for (const [colour, index] of known) {
    palette.set(
      [colour >>> 24, (colour >> 16) & 255, (colour >> 8) & 255, colour & 255],
      index * 4,
    );
  }
  return { palette, indexes };
}

const cellOf = (red: number, green: number, blue: number, alpha: number): number => {
  const cut = 8 - CELL_BITS;
  return (
    ((red >> cut) << (3 * CELL_BITS)) |
    ((green >> cut) << (2 * CELL_BITS)) |
    ((blue >> cut) << CELL_BITS) |
    (alpha >> cut)
  );
};

/** The average colour of the pixels in a cell, and how many there are. */
interface Entry {
  readonly count: number;
  readonly colour: readonly number[];
}

function entriesOf(pixels: Uint8ClampedArray): Entry[] {
  const counts = new Uint32Array(CELLS);
  const sums = new Float64Array(CELLS * 4);
  for (let at = 0; at < pixels.length; at += 4) {
    const alpha = pixels[at + 3] ?? 0;
    const cell =
      alpha === 0 ? 0 : cellOf(pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0, alpha);
    counts[cell] = (counts[cell] ?? 0) + 1;
    if (alpha === 0) continue;
    for (let side = 0; side < 4; side++) {
      sums[cell * 4 + side] = (sums[cell * 4 + side] ?? 0) + (pixels[at + side] ?? 0);
    }
  }
  const entries: Entry[] = [];
  counts.forEach((count, cell) => {
    if (count === 0) return;
    const colour = [0, 1, 2, 3].map((side) => (sums[cell * 4 + side] ?? 0) / count);
    entries.push({ count, colour });
  });
  return entries;
}

interface Group {
  readonly entries: readonly Entry[];
  /** How far its colours are from their average, together. */
  readonly spread: number;
  /** The channel in which they differ most. */
  readonly side: number;
  readonly average: readonly number[];
}

function groupOf(entries: readonly Entry[]): Group {
  const total = entries.reduce((sum, { count }) => sum + count, 0);
  const average = [0, 1, 2, 3].map(
    (side) =>
      entries.reduce((sum, { count, colour }) => sum + count * (colour[side] ?? 0), 0) / total,
  );
  const spreads = average.map((middle, side) =>
    entries.reduce(
      (sum, { count, colour }) => sum + count * ((colour[side] ?? 0) - middle) ** 2,
      0,
    ),
  );
  const spread = Math.max(...spreads);
  return { entries, spread, side: spreads.indexOf(spread), average };
}

/** Splits the group that differs most, at its average, until there are enough. */
function groupsOf(entries: readonly Entry[], most: number): Group[] {
  const groups = [groupOf(entries)];
  while (groups.length < most) {
    const widest = groups.reduce((one, other) => (other.spread > one.spread ? other : one));
    if (widest.spread === 0) break;
    const middle = widest.average[widest.side] ?? 0;
    const isBelow = ({ colour }: Entry) => (colour[widest.side] ?? 0) <= middle;
    const [below, above] = [
      widest.entries.filter(isBelow),
      widest.entries.filter((entry) => !isBelow(entry)),
    ];
    if (below.length === 0 || above.length === 0) break;
    groups.splice(groups.indexOf(widest), 1, groupOf(below), groupOf(above));
  }
  return groups;
}

function fewerColours({ width, height, pixels }: Pixels, most: number): Indexed {
  const groups = groupsOf(entriesOf(pixels), most);
  const palette = new Uint8Array(groups.flatMap(({ average }) => average.map(Math.round)));
  const nearest = nearestIn(palette);
  const indexes = new Uint8Array(width * height);
  // What a pixel is off by goes on to its neighbours (Floyd and Steinberg), so that areas keep
  // their colour on average and no edges appear in a smooth sky.
  let [here, below] = [new Float32Array((width + 2) * 3), new Float32Array((width + 2) * 3)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const alpha = pixels[at + 3] ?? 0;
      const errorAt = (x + 1) * 3;
      const red = clamp((pixels[at] ?? 0) + (here[errorAt] ?? 0));
      const green = clamp((pixels[at + 1] ?? 0) + (here[errorAt + 1] ?? 0));
      const blue = clamp((pixels[at + 2] ?? 0) + (here[errorAt + 2] ?? 0));
      const index = alpha === 0 ? nearest(0, 0, 0, 0) : nearest(red, green, blue, alpha);
      indexes[y * width + x] = index;
      if (alpha === 0) continue;
      for (let side = 0; side < 3; side++) {
        const wanted = side === 0 ? red : side === 1 ? green : blue;
        const error = (wanted - (palette[index * 4 + side] ?? 0)) / 16;
        here[errorAt + 3 + side] = (here[errorAt + 3 + side] ?? 0) + error * 7;
        below[errorAt - 3 + side] = (below[errorAt - 3 + side] ?? 0) + error * 3;
        below[errorAt + side] = (below[errorAt + side] ?? 0) + error * 5;
        below[errorAt + 3 + side] = (below[errorAt + 3 + side] ?? 0) + error;
      }
    }
    [here, below] = [below, here.fill(0)];
  }
  return { palette, indexes };
}

const clamp = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : Math.round(value));

/** Colours in the same cell get the same answer, so that each cell is searched for once. */
function nearestIn(palette: Uint8Array) {
  const known = new Int16Array(CELLS).fill(-1);
  return (red: number, green: number, blue: number, alpha: number): number => {
    const cell = cellOf(red, green, blue, alpha);
    const found = known[cell] ?? -1;
    if (found >= 0) return found;
    let [best, distance] = [0, Infinity];
    for (let at = 0; at < palette.length; at += 4) {
      const away =
        (red - (palette[at] ?? 0)) ** 2 +
        (green - (palette[at + 1] ?? 0)) ** 2 +
        (blue - (palette[at + 2] ?? 0)) ** 2 +
        // A wrong opacity shows more than a wrong shade.
        4 * (alpha - (palette[at + 3] ?? 0)) ** 2;
      if (away < distance) [best, distance] = [at / 4, away];
    }
    known[cell] = best;
    return best;
  };
}

async function write(
  { width, height }: Pixels,
  palette: Uint8Array<ArrayBuffer>,
  indexes: Uint8Array,
): Promise<Blob> {
  const count = palette.length / 4;
  const bits = count <= 2 ? 1 : count <= 4 ? 2 : count <= 16 ? 4 : 8;
  // Each row starts with its filter: none, which is best for lists of colours.
  const stride = 1 + Math.ceil((width * bits) / 8);
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const bit = x * bits;
      const at = y * stride + 1 + (bit >> 3);
      rows[at] = (rows[at] ?? 0) | ((indexes[y * width + x] ?? 0) << (8 - bits - (bit & 7)));
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([bits, 3], 8);
  const colours = new Uint8Array(count * 3);
  const opacities = new Uint8Array(count);
  for (let index = 0; index < count; index++) {
    colours.set(palette.subarray(index * 4, index * 4 + 3), index * 3);
    opacities[index] = palette[index * 4 + 3] ?? 255;
  }
  return new Blob(
    [
      Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
      pngChunk('IHDR', header),
      pngChunk('PLTE', colours),
      ...(opacities.some((value) => value < 255) ? [pngChunk('tRNS', opacities)] : []),
      pngChunk('IDAT', await deflated(rows)),
      pngChunk('IEND', new Uint8Array()),
    ],
    { type: 'image/png' },
  );
}

async function deflated(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function pngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(type), 4);
  bytes.set(data, 8);
  view.setUint32(data.length + 8, checksum(bytes.subarray(4, data.length + 8)));
  return bytes;
}

const TABLE = Uint32Array.from({ length: 256 }, (_, start) => {
  let value = start;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function checksum(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) value = (TABLE[(value ^ byte) & 255] ?? 0) ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}
