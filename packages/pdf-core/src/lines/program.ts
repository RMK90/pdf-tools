import { letterOfMacNumber, letterOfSignName, STANDARD_NAMES, standardName } from './sign-names.ts';

/**
 * What the program of a font inside a PDF can draw: its signs, whether each has a drawing, and what is
 * known of the letters they stand for, by their names and by the list of the font. Read by code of our own,
 * for docs/tools/edit-pdf-line.md. It never asks the name of the font.
 */
export interface Sign {
  /** Its number in the program. */
  readonly id: number;
  readonly name?: string;
  /** By its name and by the list of the font, each as one letter or several, such as "fi". */
  readonly letters: ReadonlySet<string>;
  /** Signs of Unicode in the list of the font, as they stand there: also shapes of Arabic letters. */
  readonly listed: ReadonlySet<number>;
  /** A font that was cut down keeps numbers and names whose drawing is empty. */
  readonly isDrawn: boolean;
  /** How far the next letter stands from it, in thousandths of the size. Read from TrueType fonts only. */
  readonly advance?: number;
}
export interface Program {
  readonly kind: 'truetype' | 'cff' | 'type1';
  readonly signs: readonly Sign[];
  /** The number of the letter in the list of its collection, by the number of the sign. CFF fonts only. */
  readonly numbers?: ReadonlyMap<number, number>;
  /** The names that the font itself gives to numbers of one byte. */
  readonly namesByCode: ReadonlyMap<number, string>;
  /** Lists of a TrueType font that are not in Unicode: 1 for Mac numbers, 3 for signs of its own. */
  readonly ownLists: ReadonlyMap<1 | 3, ReadonlyMap<number, number>>;
  /** Kinds of changes that the font has rules for, such as "init" and "medi". */
  readonly rules: ReadonlySet<string>;
}

/** Undefined for what is no font, or is broken in a way that says nothing certain. */
export function readProgram(file: Uint8Array): Program | undefined {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  try {
    const first = view.getUint32(0);
    if (first === 0x00010000 || first === 0x74727565) return readTrueType(file, view);
    if (first === 0x4f54544f) {
      const cff = tablesOf(view).get('CFF ');
      if (cff === undefined) return undefined;
      const own = file.subarray(cff.at, cff.at + cff.length);
      return readCff(own, readLists(view, tablesOf(view)).unicode);
    }
    if (file[0] === 1 && (file[2] ?? 0) >= 4) return readCff(file);
    if (file[0] === 0x80 || (file[0] === 37 && file[1] === 33)) return readType1(file);
  } catch (error) {
    // It ends too early, or a place in it leads nowhere.
    if (error instanceof RangeError) return undefined;
    throw error;
  }
  return undefined;
}

// TrueType

interface Table {
  readonly at: number;
  readonly length: number;
}

function tablesOf(view: DataView): Map<string, Table> {
  const tables = new Map<string, Table>();
  for (let at = 0; at < view.getUint16(4); at++) {
    const entry = 12 + at * 16;
    const name = [0, 1, 2, 3].map((by) => String.fromCharCode(view.getUint8(entry + by))).join('');
    tables.set(name, { at: view.getUint32(entry + 8), length: view.getUint32(entry + 12) });
  }
  return tables;
}

function readTrueType(file: Uint8Array, view: DataView): Program | undefined {
  const tables = tablesOf(view);
  const [head, most, places, drawings] = ['head', 'maxp', 'loca', 'glyf'].map((name) =>
    tables.get(name),
  );
  if (!head || !most || !places || !drawings) return undefined;
  const count = view.getUint16(most.at + 4);
  const isLong = view.getInt16(head.at + 50) === 1;
  const placeOf = (id: number) => {
    const at = places.at + id * (isLong ? 4 : 2);
    if (at + (isLong ? 4 : 2) > places.at + places.length) return 0;
    return isLong ? view.getUint32(at) : view.getUint16(at) * 2;
  };
  const drawn = new Map<number, boolean>();
  const isDrawn = (id: number, depth = 0): boolean => {
    const known = drawn.get(id);
    if (known !== undefined) return known;
    const [from, to] = [placeOf(id), placeOf(id + 1)];
    let own = false;
    if (id < count && to - from >= 10 && to <= drawings.length && depth < 6) {
      const at = drawings.at + from;
      const lines = view.getInt16(at);
      own =
        lines > 0 || (lines < 0 && partsOf(view, at + 10).some((one) => isDrawn(one, depth + 1)));
    }
    drawn.set(id, own);
    return own;
  };
  const { unicode, ownLists } = readLists(view, tables);
  const listed = new Map<number, Set<number>>();
  for (const [code, id] of unicode) {
    const own = listed.get(id);
    if (own === undefined) listed.set(id, new Set([code]));
    else own.add(code);
  }
  const names = namesInPost(file, view, tables.get('post'));
  const advanceOf = advancesIn(view, tables);
  return {
    kind: 'truetype',
    namesByCode: new Map(),
    ownLists,
    rules: rulesOf(view, tables.get('GSUB')),
    signs: Array.from({ length: count }, (_, id) => ({
      ...signOf(id, names.get(id), isDrawn(id), listed.get(id)),
      ...advanceOf(id),
    })),
  };
}

function advancesIn(view: DataView, tables: ReadonlyMap<string, Table>) {
  const [head, across, widths] = ['head', 'hhea', 'hmtx'].map((name) => tables.get(name));
  if (!head || !across || !widths) return () => ({});
  const [units, count] = [view.getUint16(head.at + 18), view.getUint16(across.at + 34)];
  return (id: number): { advance?: number } => {
    const at = widths.at + Math.min(id, count - 1) * 4;
    if (count === 0 || units === 0 || at + 2 > widths.at + widths.length) return {};
    return { advance: (view.getUint16(at) / units) * 1000 };
  };
}

function signOf(
  id: number,
  name: string | undefined,
  isDrawn: boolean,
  listed: ReadonlySet<number> = new Set(),
): Sign {
  const letters = new Set<string>();
  const named = name === undefined ? undefined : letterOfSignName(name);
  if (named !== undefined && named.trim() !== '') letters.add(named);
  for (const code of listed) {
    if (code < 0x21 || (code >= 0xe000 && code <= 0xf8ff)) continue;
    const letter = String.fromCodePoint(code).normalize('NFKC');
    if (letter.trim() !== '') letters.add(letter);
  }
  return { id, letters, listed, isDrawn, ...(name === undefined ? {} : { name }) };
}

/** The signs that a sign is put together from. */
function partsOf(view: DataView, from: number): number[] {
  const parts: number[] = [];
  let at = from;
  for (let more = true; more && parts.length < 64;) {
    const flags = view.getUint16(at);
    parts.push(view.getUint16(at + 2));
    at += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
    more = (flags & 0x20) !== 0;
  }
  return parts;
}

/** The lists that lead from numbers to signs: in Unicode, and others. */
function readLists(view: DataView, tables: ReadonlyMap<string, Table>) {
  const unicode = new Map<number, number>();
  const ownLists = new Map<1 | 3, Map<number, number>>();
  const table = tables.get('cmap');
  if (table === undefined) return { unicode, ownLists };
  for (let nth = 0; nth < Math.min(view.getUint16(table.at + 2), 32); nth++) {
    const entry = table.at + 4 + nth * 8;
    const [platform, kind] = [view.getUint16(entry), view.getUint16(entry + 2)];
    const isUnicode = platform === 0 || (platform === 3 && (kind === 1 || kind === 10));
    const own =
      platform === 1 ? (1 as const) : platform === 3 && kind === 0 ? (3 as const) : undefined;
    if (!isUnicode && own === undefined) continue;
    const into = isUnicode ? unicode : new Map<number, number>();
    try {
      readList(view, table.at + view.getUint32(entry + 4), into);
    } catch (error) {
      // One broken list says nothing, and the others may be whole.
      if (!(error instanceof RangeError)) throw error;
    }
    if (own !== undefined) ownLists.set(own, into);
  }
  return { unicode, ownLists };
}

function readList(view: DataView, at: number, into: Map<number, number>): void {
  const add = (code: number, id: number) => {
    if (id !== 0 && !into.has(code)) into.set(code, id);
  };
  const form = view.getUint16(at);
  if (form === 0) for (let code = 0; code < 256; code++) add(code, view.getUint8(at + 6 + code));
  if (form === 6) {
    const first = view.getUint16(at + 6);
    for (let nth = 0; nth < view.getUint16(at + 8); nth++)
      add(first + nth, view.getUint16(at + 10 + nth * 2));
  }
  if (form === 4) {
    const twice = view.getUint16(at + 6);
    for (let by = 0; by < twice; by += 2) {
      const place = at + 14 + by;
      const [last, first] = [view.getUint16(place), view.getUint16(place + twice + 2)];
      const step = view.getUint16(place + twice * 2 + 2);
      const offset = view.getUint16(place + twice * 3 + 2);
      for (let code = first; code <= last && code < 0xffff; code++) {
        const id =
          offset === 0 ? code : view.getUint16(place + twice * 3 + 2 + offset + (code - first) * 2);
        add(code, id === 0 ? 0 : (id + step) & 0xffff);
      }
    }
  }
  if (form === 12)
    for (let nth = 0; nth < Math.min(view.getUint32(at + 12), 20_000); nth++) {
      const entry = at + 16 + nth * 12;
      const [first, last] = [view.getUint32(entry), view.getUint32(entry + 4)];
      for (let code = first; code <= Math.min(last, first + 0xffff); code++)
        add(code, view.getUint32(entry + 8) + code - first);
    }
}

function namesInPost(file: Uint8Array, view: DataView, table: Table | undefined) {
  const names = new Map<number, string>();
  if (table === undefined || table.length < 34 || view.getUint32(table.at) !== 0x00020000)
    return names;
  const own: string[] = [];
  const count = view.getUint16(table.at + 32);
  for (let at = table.at + 34 + count * 2; at < table.at + table.length;) {
    const length = file[at] ?? 0;
    own.push(latin(file.subarray(at + 1, at + 1 + length)));
    at += length + 1;
  }
  for (let id = 0; id < count; id++) {
    const number = view.getUint16(table.at + 34 + id * 2);
    const letter = number < 258 ? letterOfMacNumber(number) : undefined;
    const name =
      number >= 258
        ? own[number - 258]
        : letter === undefined
          ? undefined
          : `uni${(letter.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
    if (name !== undefined && name !== '') names.set(id, name);
  }
  return names;
}

function rulesOf(view: DataView, table: Table | undefined): Set<string> {
  const rules = new Set<string>();
  if (table === undefined || table.length < 10) return rules;
  const list = table.at + view.getUint16(table.at + 6);
  for (let nth = 0; nth < view.getUint16(list); nth++)
    rules.add(
      [0, 1, 2, 3]
        .map((by) => String.fromCharCode(view.getUint8(list + 2 + nth * 6 + by)))
        .join(''),
    );
  return rules;
}

const latin = (bytes: Uint8Array) => {
  let text = '';
  for (let at = 0; at < bytes.length; at += 8192)
    text += String.fromCharCode(...bytes.subarray(at, at + 8192));
  return text;
};

// CFF

interface List {
  readonly items: readonly Uint8Array[];
  readonly end: number;
}

function readCff(file: Uint8Array, unicode?: ReadonlyMap<number, number>): Program | undefined {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const listAt = (at: number): List => {
    const count = view.getUint16(at);
    if (count === 0) return { items: [], end: at + 2 };
    const size = view.getUint8(at + 2);
    const placeOf = (nth: number) => {
      let place = 0;
      for (let by = 0; by < size; by++)
        place = place * 256 + view.getUint8(at + 3 + nth * size + by);
      return at + 2 + (count + 1) * size + place;
    };
    return {
      items: Array.from({ length: count }, (_, nth) =>
        file.subarray(placeOf(nth), placeOf(nth + 1)),
      ),
      end: placeOf(count),
    };
  };
  const names = listAt(view.getUint8(2));
  const tops = listAt(names.end);
  const strings = listAt(tops.end);
  const top = entriesOfTop(tops.items[0] ?? new Uint8Array());
  const [signsAt] = top.get(17) ?? [];
  if (signsAt === undefined) return undefined;
  const drawings = listAt(signsAt).items;
  const isByNumber = top.has(1230);
  const ids = charsetOf(view, top.get(15)?.[0] ?? 0, drawings.length);
  const nameOf = (id: number) =>
    STANDARD_NAMES[id] ??
    (id < 391 ? `std${String(id)}` : latin(strings.items[id - 391] ?? new Uint8Array()));
  const listed = new Map<number, Set<number>>();
  for (const [code, id] of unicode ?? []) listed.set(id, (listed.get(id) ?? new Set()).add(code));
  const signs = drawings.map((drawing, id) =>
    signOf(
      id,
      isByNumber ? undefined : nameOf(ids[id] ?? 0),
      hasDrawing(drawing, 2),
      listed.get(id),
    ),
  );
  return {
    kind: 'cff',
    signs,
    ...(isByNumber ? { numbers: new Map(ids.map((number, id) => [id, number])) } : {}),
    namesByCode: isByNumber
      ? new Map()
      : encodingOf(view, top.get(16)?.[0] ?? 0, ids.map(nameOf), nameOf),
    ownLists: new Map(),
    rules: new Set(),
  };
}

/** Numbers and signs of a drawing or of the first table: how many bytes a number has, and its value. */
function numberAt(
  data: ArrayLike<number>,
  at: number,
  form: 0 | 1 | 2,
): [number, number] | undefined {
  const first = data[at] ?? 0;
  const byte = (by: number) => data[at + by] ?? 0;
  if (first >= 32 && first <= 246) return [first - 139, 1];
  if (first >= 247 && first <= 250) return [(first - 247) * 256 + byte(1) + 108, 2];
  if (first >= 251 && first <= 254) return [-(first - 251) * 256 - byte(1) - 108, 2];
  if (first === 255) return form === 0 ? undefined : [0, 5];
  if (first === 28 && form !== 1) return [((byte(1) << 24) >> 16) | byte(2), 3];
  if (first === 29 && form === 0)
    return [(byte(1) << 24) | (byte(2) << 16) | (byte(3) << 8) | byte(4), 5];
  return undefined;
}

/** By the number of each entry, 1200 and up for those of two bytes. */
function entriesOfTop(data: Uint8Array): Map<number, number[]> {
  const entries = new Map<number, number[]>();
  let numbers: number[] = [];
  for (let at = 0; at < data.length;) {
    const number = numberAt(data, at, 0);
    if (number !== undefined) {
      numbers.push(number[0]);
      at += number[1];
    } else if (data[at] === 30) {
      // A number with a point, in half bytes.
      at++;
      while (at < data.length && ((data[at] ?? 0) & 15) !== 15 && (data[at] ?? 0) >> 4 !== 15) at++;
      numbers.push(0);
      at++;
    } else {
      const isLong = data[at] === 12;
      entries.set(isLong ? 1200 + (data[at + 1] ?? 0) : (data[at] ?? 0), numbers);
      numbers = [];
      at += isLong ? 2 : 1;
    }
  }
  return entries;
}

function charsetOf(view: DataView, at: number, count: number): number[] {
  // The three lists of the format. The first counts up, the others are for small capitals.
  if (at === 0) return Array.from({ length: count }, (_, id) => id);
  if (at <= 2) return Array.from({ length: count }, (_, id) => (id === 0 ? 0 : id === 1 ? 1 : 390));
  const ids = [0];
  const form = view.getUint8(at);
  let place = at + 1;
  while (ids.length < count) {
    const first = view.getUint16(place);
    place += 2;
    let more = 0;
    if (form === 1) more = view.getUint8(place++);
    if (form === 2) {
      more = view.getUint16(place);
      place += 2;
    }
    for (let by = 0; by <= more && ids.length < count; by++) ids.push(first + by);
  }
  return ids;
}

function encodingOf(
  view: DataView,
  at: number,
  names: readonly string[],
  nameOf: (id: number) => string,
): Map<number, string> {
  const codes = new Map<number, string>();
  if (at <= 1) {
    const own = new Set(names);
    for (let code = 0; code < 256; code++) {
      const name = standardName(code);
      if (name !== undefined && own.has(name)) codes.set(code, name);
    }
    return codes;
  }
  const form = view.getUint8(at);
  const count = view.getUint8(at + 1);
  let place = at + 2;
  if ((form & 127) === 0)
    for (let nth = 1; nth <= count; nth++) codes.set(view.getUint8(place++), names[nth] ?? '');
  else {
    let sign = 1;
    for (let nth = 0; nth < count; nth++) {
      const [first, more] = [view.getUint8(place), view.getUint8(place + 1)];
      for (let by = 0; by <= more; by++) codes.set(first + by, names[sign++] ?? '');
      place += 2;
    }
  }
  if (form & 128) {
    const extra = view.getUint8(place++);
    for (let nth = 0; nth < extra; nth++) {
      codes.set(view.getUint8(place), nameOf(view.getUint16(place + 1)));
      place += 3;
    }
  }
  return codes;
}

/**
 * Whether a drawing draws. A sign without one has a width and an end, and maybe hints. "form" is the kind
 * of its instructions, 1 or 2.
 */
export function hasDrawing(data: ArrayLike<number>, form: 1 | 2): boolean {
  const DRAWS = new Set([5, 6, 7, 8, 30, 31, ...(form === 2 ? [10, 24, 25, 26, 27, 29] : [10])]);
  let numbers = 0;
  for (let at = 0; at < data.length;) {
    const number = numberAt(data, at, form);
    if (number !== undefined) {
      numbers++;
      at += number[1];
      continue;
    }
    const sign = data[at] ?? 0;
    if (DRAWS.has(sign)) return true;
    // Masks for hints are only there where something is drawn.
    if (form === 2 && (sign === 19 || sign === 20)) return true;
    // Two signs put together, by an instruction of its own or by the end with four numbers.
    if (form === 1 && sign === 12 && data[at + 1] === 6) return true;
    if (sign === 14) return form === 2 && numbers >= 4;
    if (sign !== 12 || form === 2) numbers = 0;
    at += sign === 12 ? 2 : 1;
  }
  return false;
}

// Type 1

function shown(data: Uint8Array, key: number): Uint8Array {
  let state = key;
  return data.map((byte) => {
    const own = byte ^ (state >> 8);
    state = ((byte + state) * 52845 + 22719) & 0xffff;
    return own;
  });
}

/** Some files keep the three parts of the font with a mark before each. */
function withoutMarks(file: Uint8Array): Uint8Array {
  if (file[0] !== 0x80) return file;
  const parts: number[] = [];
  for (let at = 0; file[at] === 0x80 && (file[at + 1] === 1 || file[at + 1] === 2);) {
    const length = new DataView(file.buffer, file.byteOffset + at + 2).getUint32(0, true);
    for (const byte of file.subarray(at + 6, at + 6 + length)) parts.push(byte);
    at += 6 + length;
  }
  return Uint8Array.from(parts);
}

function readType1(marked: Uint8Array): Program | undefined {
  const file = withoutMarks(marked);
  const text = latin(file);
  const start = /currentfile\s+eexec(?:\r\n|\s)/.exec(text);
  if (start === null) return undefined;
  const from = start.index + start[0].length;
  const isHex = /^[\s0-9A-Fa-f]{8}/.test(text.slice(from, from + 8));
  const packed = isHex
    ? Uint8Array.from(
        text
          .slice(from)
          .replace(/[^0-9A-Fa-f]/g, '')
          .match(/../g) ?? [],
        (one) => Number.parseInt(one, 16),
      )
    : file.subarray(from);
  const inside = shown(packed, 55665);
  const words = latin(inside);
  const extra = Number(/\/lenIV\s+(\d+)/.exec(words)?.[1] ?? 4);
  const signs: Sign[] = [];
  const begin = words.indexOf('/CharStrings');
  if (begin < 0) return undefined;
  const entry = /\/(\S+)\s+(\d+)\s+(?:RD|-\||\S+)\s/g;
  entry.lastIndex = begin + '/CharStrings'.length;
  // The first number after "CharStrings" is how many there are.
  entry.lastIndex = words.indexOf('/', entry.lastIndex);
  for (let found = entry.exec(words); found !== null; found = entry.exec(words)) {
    const [whole, name = '', length = '0'] = found;
    const at = found.index + whole.length;
    const drawing = shown(inside.subarray(at, at + Number(length)), 4330).subarray(extra);
    signs.push(signOf(signs.length, name, hasDrawing(drawing, 1)));
    entry.lastIndex = at + Number(length);
    if (
      /^\s*(?:ND|\|-|\S+(?:\s+\S+)?)\s+end\b/.test(
        words.slice(entry.lastIndex, entry.lastIndex + 40),
      )
    )
      break;
  }
  const plain = text.slice(0, start.index);
  const namesByCode = new Map<number, string>();
  if (/\/Encoding\s+StandardEncoding\s+def/.test(plain)) {
    for (let code = 0; code < 256; code++) {
      const name = standardName(code);
      if (name !== undefined) namesByCode.set(code, name);
    }
  } else
    for (const [, code, name = ''] of plain.matchAll(/dup\s+(\d+)\s*\/(\S+)\s+put/g))
      if (name !== '.notdef') namesByCode.set(Number(code), name);
  return { kind: 'type1', signs, namesByCode, ownLists: new Map(), rules: new Set() };
}
