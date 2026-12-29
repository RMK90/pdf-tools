/** The smallest TrueType files that hold a list of letters, sound or broken, for tests of its reader. */
type Range = readonly [first: number, last: number, sign: number];

/**
 * A "cmap" table with one list, in the usual form 4 or in form 12, for signs beyond U+FFFF. The kind 0 is
 * for the numbers of a font of its own, which say nothing about letters.
 */
export function listTable(
  ranges: readonly Range[],
  form: 4 | 12 = 4,
  kind = form === 4 ? 1 : 10,
): Uint8Array {
  const head = [...u16(0), ...u16(1), ...u16(3), ...u16(kind), ...u32(12)];
  if (form === 12) {
    const groups = ranges.flatMap((range) => range.flatMap(u32));
    const length = 16 + groups.length;
    return Uint8Array.from([
      ...head,
      ...[...u16(12), ...u16(0), ...u32(length), ...u32(0), ...u32(ranges.length)],
      ...groups,
    ]);
  }
  const all = [...ranges, [0xffff, 0xffff, 0] as const];
  const lists = [
    ...all.flatMap(([, last]) => u16(last)),
    ...u16(0),
    ...all.flatMap(([first]) => u16(first)),
    ...all.flatMap(([first, , sign]) => u16((sign - first) & 0xffff)),
    ...all.flatMap(() => u16(0)),
  ];
  const twice = u16(all.length * 2);
  // Three numbers for a quicker search, which no reader needs.
  return Uint8Array.from([
    ...head,
    ...[...u16(4), ...u16(14 + lists.length), ...u16(0), ...twice, ...u16(0), ...u16(0), ...u16(0)],
    ...lists,
  ]);
}

/**
 * A "cmap" table that leads from the numbers 1, 2, 3 of a page to signs, and names no letters. LibreOffice
 * writes such a list, in form 0. This is form 6, which has room for signs beyond 255.
 */
export function numberTable(signs: readonly number[]): Uint8Array {
  const head = [...u16(0), ...u16(1), ...u16(1), ...u16(0), ...u32(12)];
  const list = [1, signs.length, ...signs].flatMap(u16);
  return Uint8Array.from([...head, ...u16(6), ...u16(6 + list.length), ...u16(0), ...list]);
}

/** A "post" table without the names of the signs, as LibreOffice leaves it. */
export const noNames: Uint8Array = Uint8Array.from([...u32(0x30000), ...Array<number>(28).fill(0)]);

/** A font file with these tables, and nothing else. */
export function sfnt(tables: Readonly<Record<string, Uint8Array>>): Uint8Array {
  const all = Object.entries(tables);
  let at = 12 + all.length * 16;
  const places: number[] = [];
  const data: number[] = [];
  for (const [name, table] of all) {
    places.push(...Buffer.from(name, 'latin1'), ...u32(0), ...u32(at), ...u32(table.length));
    data.push(...table);
    at += table.length;
  }
  return Uint8Array.from([
    ...u32(0x10000),
    ...u16(all.length),
    ...Array<number>(6).fill(0),
    ...places,
    ...data,
  ]);
}

function u16(value: number): number[] {
  return [(value >> 8) & 255, value & 255];
}
function u32(value: number): number[] {
  return [...u16(Math.floor(value / 65536)), ...u16(value % 65536)];
}

/** The tables of a font file by their names. */
export function tablesOf(file: Uint8Array): Record<string, Uint8Array> {
  const data = new DataView(file.buffer, file.byteOffset, file.byteLength);
  return Object.fromEntries(
    Array.from({ length: data.getUint16(4) }, (_, at) => {
      const entry = 12 + at * 16;
      const name = Buffer.from(file.subarray(entry, entry + 4)).toString('latin1');
      const start = data.getUint32(entry + 8);
      return [name, file.subarray(start, start + data.getUint32(entry + 12))];
    }),
  );
}
