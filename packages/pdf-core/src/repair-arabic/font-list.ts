import { meaningOf } from './letters.ts';

/** More than any font has. A broken one can say anything. */
const MOST_LISTS = 32;
const MOST_LETTERS = 200_000;
const MOST_SIGNS = 65_536;

/** Which letters each sign of a font serves for, by the number of the sign. */
export type LettersOfSigns = ReadonlyMap<number, ReadonlySet<string>>;

/**
 * Reads the list "cmap" of a TrueType file, which leads from letters to signs, and turns it round. A
 * sign that serves for several letters has several. A font without a list, or a broken one, has none.
 */
export function lettersInFont(file: Uint8Array): LettersOfSigns {
  const letters = new Map<number, Set<string>>();
  const data = new DataView(file.buffer, file.byteOffset, file.byteLength);
  let left = MOST_LETTERS;
  const add = (code: number, sign: number): boolean => {
    if (left-- <= 0) return false;
    const meaning = sign > 0 && sign < MOST_SIGNS ? meaningOf(code) : undefined;
    if (meaning === undefined) return true;
    const known = letters.get(sign);
    if (known === undefined) letters.set(sign, new Set([meaning]));
    else known.add(meaning);
    return true;
  };
  try {
    for (const list of listsIn(data)) {
      const form = data.getUint16(list);
      if (form === 4) readShort(data, list, add);
      if (form === 12) readLong(data, list, add);
    }
  } catch {
    // It ends too early. What was read until there may be wrong too.
    return new Map();
  }
  return letters;
}

type Add = (code: number, sign: number) => boolean;

/** Where the lists begin that are in Unicode. */
function listsIn(data: DataView): Set<number> {
  const places = new Set<number>();
  const count = data.getUint16(4);
  for (let at = 0; at < count; at++) {
    const entry = 12 + at * 16;
    // "cmap"
    if (data.getUint32(entry) !== 0x636d6170) continue;
    const table = data.getUint32(entry + 8);
    const lists = Math.min(data.getUint16(table + 2), MOST_LISTS);
    for (let list = 0; list < lists; list++) {
      const [platform, encoding] = [4, 6].map((by) => data.getUint16(table + list * 8 + by));
      const isUnicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
      if (isUnicode) places.add(table + data.getUint32(table + 8 + list * 8));
    }
    break;
  }
  return places;
}

/** Form 4: ranges of letters, each with a step to the sign or a place in a list of signs. */
function readShort(data: DataView, list: number, add: Add): void {
  const twice = data.getUint16(list + 6);
  for (let at = 0; at < twice; at += 2) {
    const place = list + 14 + at;
    const last = data.getUint16(place);
    const first = data.getUint16(place + twice + 2);
    const step = data.getUint16(place + twice * 2 + 2);
    const offset = data.getUint16(place + twice * 3 + 2);
    for (let code = first; code <= last && code < 0xffff; code++) {
      const inList = place + twice * 3 + 2 + offset + (code - first) * 2;
      const sign = offset === 0 ? code : data.getUint16(inList);
      if (!add(code, sign === 0 ? 0 : (sign + step) & 0xffff)) return;
    }
  }
}

/** Form 12: ranges of letters, also beyond U+FFFF, and the sign of the first. */
function readLong(data: DataView, list: number, add: Add): void {
  const groups = data.getUint32(list + 12);
  for (let at = 0; at < groups; at++) {
    const [first = 0, last = 0, sign = 0] = [16, 20, 24].map((by) =>
      data.getUint32(list + at * 12 + by),
    );
    for (let code = first; code <= last; code++) if (!add(code, sign + code - first)) return;
  }
}
