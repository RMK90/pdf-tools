/**
 * A TrueType font with fewer letters, under another name and without what only a screen with few pixels needs.
 * Our own code, so that the same input gives the same bytes everywhere.
 */
export interface Naming {
  readonly family: string;
  readonly style: string;
  /** Who made the letters, and under which licence. They go along, as the licence asks. */
  readonly copyright: string;
  readonly licence: string;
}

/** Instructions for screens with few pixels, and rules that the engine does not ask for here. */
const KEPT = ['OS/2', 'cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post'];
const [HAS_WIDE, HAS_SCALE, MORE, HAS_TWO_SCALES, HAS_MATRIX, HAS_INSTRUCTIONS] = [
  1, 8, 32, 64, 128, 256,
];

export function cutFont(file: Uint8Array, letters: readonly number[], naming: Naming): Buffer {
  const font = Buffer.from(file);
  const tables = tablesOf(font);
  const table = (name: string): Buffer => {
    const own = tables.get(name);
    if (own === undefined) throw new Error(`The font has no table "${name}"`);
    return own;
  };
  const [glyf, loca, head, hhea, hmtx] = ['glyf', 'loca', 'head', 'hhea', 'hmtx'].map(table) as [
    Buffer,
    Buffer,
    Buffer,
    Buffer,
    Buffer,
  ];
  const isLong = head.readInt16BE(50) === 1;
  const placeOf = (id: number) =>
    isLong ? loca.readUInt32BE(id * 4) : loca.readUInt16BE(id * 2) * 2;
  const drawingOf = (id: number) => glyf.subarray(placeOf(id), placeOf(id + 1));

  const byLetter = listOf(table('cmap'));
  const held = letters.filter((letter) => byLetter.has(letter)).sort((a, b) => a - b);
  // The sign for what is missing comes first, and behind the letters the parts that they are put together from.
  const signs = [...new Set([0, ...held.map((letter) => byLetter.get(letter) ?? 0)])];
  for (const id of signs)
    for (const { part } of partsOf(drawingOf(id))) if (!signs.includes(part)) signs.push(part);
  const numberOf = new Map(signs.map((id, at) => [id, at]));

  const drawings = signs.map((id) => {
    const own = withoutInstructions(drawingOf(id), (part) => numberOf.get(part) ?? 0);
    return Buffer.concat([own, Buffer.alloc((4 - (own.length % 4)) % 4)]);
  });
  const places = Buffer.alloc((drawings.length + 1) * 4);
  let place = 0;
  for (const [at, drawing] of drawings.entries()) {
    place += drawing.length;
    places.writeUInt32BE(place, (at + 1) * 4);
  }

  const wide = hhea.readUInt16BE(34);
  const widths = Buffer.alloc(signs.length * 4);
  for (const [at, id] of signs.entries()) {
    const own = Math.min(id, wide - 1);
    widths.writeUInt16BE(hmtx.readUInt16BE(own * 4), at * 4);
    const bearing = id < wide ? id * 4 + 2 : wide * 4 + (id - wide) * 2;
    widths.writeInt16BE(hmtx.readInt16BE(bearing), at * 4 + 2);
  }

  const newHead = Buffer.from(head);
  newHead.writeInt16BE(1, 50);
  newHead.writeUInt32BE(0, 8);
  const newHhea = Buffer.from(hhea);
  newHhea.writeUInt16BE(signs.length, 34);
  const most = Buffer.from(table('maxp'));
  most.writeUInt16BE(signs.length, 4);
  // Storage, functions, instructions and stack of the program that is left out.
  for (const at of [16, 18, 20, 22, 24, 26]) most.writeUInt16BE(0, at);
  most.writeUInt16BE(1, 14);
  const post = Buffer.from(table('post').subarray(0, 32));
  post.writeUInt32BE(0x00030000, 0);

  return fontOf(
    new Map<string, Buffer>([
      ['OS/2', table('OS/2')],
      ['cmap', listFrom(held, (letter) => numberOf.get(byLetter.get(letter) ?? 0) ?? 0)],
      ['glyf', Buffer.concat(drawings)],
      ['head', newHead],
      ['hhea', newHhea],
      ['hmtx', widths],
      ['loca', places],
      ['maxp', most],
      ['name', namesFrom(naming)],
      ['post', post],
    ]),
  );
}

export function tablesOf(font: Buffer): Map<string, Buffer> {
  return new Map(
    Array.from({ length: font.readUInt16BE(4) }, (_, nth) => {
      const at = 12 + nth * 16;
      const [from, length] = [font.readUInt32BE(at + 8), font.readUInt32BE(at + 12)];
      return [font.toString('latin1', at, at + 4), font.subarray(from, from + length)];
    }),
  );
}

/** From letters to signs, by the list for Windows that every present font has. */
function listOf(cmap: Buffer): Map<number, number> {
  const list = new Map<number, number>();
  for (let nth = 0; nth < cmap.readUInt16BE(2); nth++) {
    const entry = 4 + nth * 8;
    const own = cmap.subarray(cmap.readUInt32BE(entry + 4));
    if (cmap.readUInt16BE(entry) !== 3 || own.readUInt16BE(0) !== 4) continue;
    const twice = own.readUInt16BE(6);
    for (let by = 0; by < twice; by += 2) {
      const [last, first] = [own.readUInt16BE(14 + by), own.readUInt16BE(16 + twice + by)];
      const step = own.readUInt16BE(16 + twice * 2 + by);
      const at = 16 + twice * 3 + by;
      const offset = own.readUInt16BE(at);
      for (let letter = first; letter <= last && letter < 0xffff; letter++) {
        const id = offset === 0 ? letter : own.readUInt16BE(at + offset + (letter - first) * 2);
        if (id !== 0) list.set(letter, (id + step) & 0xffff);
      }
    }
  }
  if (list.size === 0) throw new Error('The font has no list of letters that this script reads');
  return list;
}

interface Part {
  readonly part: number;
  /** Where its flags stand in the drawing, and where what follows it begins. */
  readonly at: number;
  readonly end: number;
  readonly flags: number;
}

/** The signs that a sign is put together from. */
function partsOf(drawing: Buffer): Part[] {
  const parts: Part[] = [];
  if (drawing.length < 10 || drawing.readInt16BE(0) >= 0) return parts;
  let at = 10;
  for (let more = true; more;) {
    const flags = drawing.readUInt16BE(at);
    const size =
      4 +
      (flags & HAS_WIDE ? 4 : 2) +
      (flags & HAS_SCALE ? 2 : flags & HAS_TWO_SCALES ? 4 : flags & HAS_MATRIX ? 8 : 0);
    parts.push({ part: drawing.readUInt16BE(at + 2), at, end: at + size, flags });
    at += size;
    more = (flags & MORE) !== 0;
  }
  return parts;
}

function withoutInstructions(drawing: Buffer, numberOf: (part: number) => number): Buffer {
  if (drawing.length < 10) return Buffer.alloc(0);
  const lines = drawing.readInt16BE(0);
  const parts = partsOf(drawing);
  const last = parts.at(-1);
  if (last !== undefined) {
    const own = Buffer.from(drawing.subarray(0, last.end));
    for (const { part, at, flags } of parts) {
      own.writeUInt16BE(flags & ~HAS_INSTRUCTIONS, at);
      own.writeUInt16BE(numberOf(part), at + 2);
    }
    return own;
  }
  const at = 10 + lines * 2;
  const length = drawing.readUInt16BE(at);
  return Buffer.concat([
    drawing.subarray(0, at),
    Buffer.alloc(2),
    drawing.subarray(at + 2 + length),
  ]);
}

/** Runs of letters whose signs follow each other, in the form that every reader of fonts knows. */
function listFrom(letters: readonly number[], signOf: (letter: number) => number): Buffer {
  const runs: { first: number; last: number; step: number }[] = [];
  for (const letter of letters) {
    const [last, step] = [runs.at(-1), (signOf(letter) - letter) & 0xffff];
    if (last !== undefined && last.last === letter - 1 && last.step === step) last.last = letter;
    else runs.push({ first: letter, last: letter, step });
  }
  runs.push({ first: 0xffff, last: 0xffff, step: 1 });
  const count = runs.length;
  const most = 2 ** Math.floor(Math.log2(count));
  const list = Buffer.alloc(12 + 16 + count * 8);
  const put = (at: number, value: number) => list.writeUInt16BE(value, at);
  for (const [nth, value] of [0, 1, 3, 1, 0, 12].entries()) put(nth * 2, value);
  for (const [nth, value] of [
    ...[4, 16 + count * 8, 0, count * 2],
    ...[most * 2, Math.log2(most), (count - most) * 2],
  ].entries())
    put(12 + nth * 2, value);
  for (const [nth, { first, last, step }] of runs.entries()) {
    put(26 + nth * 2, last);
    put(28 + count * 2 + nth * 2, first);
    put(28 + count * 4 + nth * 2, step);
  }
  return list;
}

function namesFrom({ family, style, copyright, licence }: Naming): Buffer {
  const title = `${family}-${style.replaceAll(' ', '')}`;
  const names = [
    [0, copyright],
    [1, family],
    [2, style],
    [3, title],
    [4, `${family} ${style}`],
    [6, title],
    [13, licence],
  ] as const;
  const texts = names.map(([, text]) => Buffer.from(text, 'utf16le').swap16());
  const head = Buffer.alloc(6 + names.length * 12);
  head.writeUInt16BE(names.length, 2);
  head.writeUInt16BE(head.length, 4);
  let place = 0;
  for (const [nth, [id]] of names.entries()) {
    const length = texts[nth]?.length ?? 0;
    for (const [by, value] of [3, 1, 0x409, id, length, place].entries())
      head.writeUInt16BE(value, 6 + nth * 12 + by * 2);
    place += length;
  }
  return Buffer.concat([head, ...texts]);
}

function fontOf(tables: ReadonlyMap<string, Buffer>): Buffer {
  const count = KEPT.length;
  const most = 2 ** Math.floor(Math.log2(count));
  const head = Buffer.alloc(12 + count * 16);
  head.writeUInt32BE(0x00010000, 0);
  for (const [nth, value] of [count, most * 16, Math.log2(most), (count - most) * 16].entries())
    head.writeUInt16BE(value, 4 + nth * 2);
  const pieces = [head];
  let place = head.length;
  let headAt = 0;
  for (const [nth, name] of KEPT.entries()) {
    const own = tables.get(name) ?? Buffer.alloc(0);
    const padded = Buffer.concat([own, Buffer.alloc((4 - (own.length % 4)) % 4)]);
    if (name === 'head') headAt = place;
    const at = 12 + nth * 16;
    head.write(name, at, 'latin1');
    head.writeUInt32BE(sumOf(padded), at + 4);
    head.writeUInt32BE(place, at + 8);
    head.writeUInt32BE(own.length, at + 12);
    pieces.push(padded);
    place += padded.length;
  }
  const font = Buffer.concat(pieces);
  font.writeUInt32BE((0xb1b0afba - sumOf(font)) >>> 0, headAt + 8);
  return font;
}

function sumOf(bytes: Buffer): number {
  let sum = 0;
  for (let at = 0; at < bytes.length; at += 4) sum = (sum + bytes.readUInt32BE(at)) >>> 0;
  return sum;
}
