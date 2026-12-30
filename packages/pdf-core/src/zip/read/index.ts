import { Inflate } from 'fflate';
import { Checksum } from './crc.ts';
import { decrypt } from './decrypt.ts';
import { ZipError, type Locked, type ZipEntry } from './report.ts';

export * from './names.ts';
export * from './report.ts';

const [LOCAL, CENTRAL, END, END_64, WHERE_END_64] = [
  0x04034b50, 0x02014b50, 0x06054b50, 0x06064b50, 0x07064b50,
];
const [STORED, DEFLATED, AES] = [0, 8, 99];
const FULL_16 = 0xffff;
const FULL_32 = 0xffff_ffff;
/** The list of a ZIP with 65,535 files and long names is far below this. */
const MAX_LIST = 64_000_000;

/** Reads small parts of a file. Neighbours come from memory, or thousands of files would take minutes. */
class Reader {
  readonly #file: Blob;
  #start = 0;
  #held = new Uint8Array(0);

  constructor(file: Blob) {
    this.#file = file;
  }

  get size(): number {
    return this.#file.size;
  }

  async at(start: number, length: number): Promise<DataView> {
    if (start < 0 || start + length > this.size) throw new ZipError('damaged');
    if (start < this.#start || start + length > this.#start + this.#held.length) {
      const piece = this.#file.slice(start, start + Math.max(length, 65_536));
      this.#held = new Uint8Array(await piece.arrayBuffer());
      this.#start = start;
    }
    return new DataView(this.#held.buffer, start - this.#start, length);
  }
}

const bytesOf = (view: DataView, at: number, length: number) =>
  new Uint8Array(view.buffer, view.byteOffset + at, length);
/** Numbers of eight bytes. None that matters here is too large for one of ours. */
const large = (view: DataView, at: number) => Number(view.getBigUint64(at, true));

/** The files that a ZIP says it holds. Fails as "not-a-zip" or "damaged". Reads no file in it. */
export async function readZip(file: Blob): Promise<ZipEntry[]> {
  const reader = new Reader(file);
  const { count, length, start, shift } = await endOf(reader);
  if (length > MAX_LIST) throw new ZipError('damaged');
  // All of it, apart from the reader, which moves on to the files.
  const list = new Uint8Array(await file.slice(start, start + length).arrayBuffer());
  const view = new DataView(list.buffer);
  const entries: ZipEntry[] = [];
  for (let at = 0; at + 46 <= list.length && view.getUint32(at, true) === CENTRAL;) {
    const [name, extra, remark] = [28, 30, 32].map((field) => view.getUint16(at + field, true)) as [
      number,
      number,
      number,
    ];
    const end = at + 46 + name + extra + remark;
    if (end > list.length) throw new ZipError('damaged');
    const record = new DataView(list.buffer, at, 46 + name + extra);
    entries.push(await entryOf(reader, record, entries.length, shift, start));
    at = end;
  }
  if (entries.length === 0 && count > 0) throw new ZipError('damaged');
  return withoutShared(entries);
}

/** Finds the end of a ZIP, which stands last and says where the list of files is. */
async function endOf(reader: Reader) {
  const from = Math.max(0, reader.size - 22 - FULL_16);
  if (reader.size < 22) throw new ZipError('not-a-zip');
  const tail = await reader.at(from, reader.size - from);
  let at = tail.byteLength - 22;
  while (at >= 0 && tail.getUint32(at, true) !== END) at--;
  if (at < 0) throw new ZipError('not-a-zip');
  let count = tail.getUint16(at + 10, true);
  let length = tail.getUint32(at + 12, true);
  let said = tail.getUint32(at + 16, true);
  let end = from + at;
  if (count === FULL_16 || length === FULL_32 || said === FULL_32) {
    const where = await reader.at(end - 20, 20).catch(() => undefined);
    if (where?.getUint32(0, true) === WHERE_END_64) {
      const place = large(where, 8);
      const record = await reader.at(place, 56);
      if (record.getUint32(0, true) !== END_64) throw new ZipError('damaged');
      count = large(record, 32);
      length = large(record, 40);
      said = large(record, 48);
      end = place;
    }
  }
  // Something can stand before the ZIP, such as the program of one that opens itself.
  const start = end - length;
  if (start < 0 || start < said) throw new ZipError('damaged');
  return { count, length, start, shift: start - said };
}

async function entryOf(
  reader: Reader,
  record: DataView,
  index: number,
  shift: number,
  listStart: number,
): Promise<ZipEntry> {
  const flags = record.getUint16(8, true);
  const nameLength = record.getUint16(28, true);
  const extras = extrasOf(bytesOf(record, 46 + nameLength, record.byteLength - 46 - nameLength));
  let [crc, packed, size, offset] = [16, 20, 24, 42].map((at) => record.getUint32(at, true)) as [
    number | undefined,
    number,
    number,
    number,
  ];
  // Only what is full in its small field stands here, always in this order.
  const wide = extras.get(1);
  let next = 0;
  const widened = (small: number) => {
    if (small !== FULL_32 || wide === undefined || next + 8 > wide.byteLength) return small;
    next += 8;
    return large(wide, next - 8);
  };
  size = widened(size);
  packed = widened(packed);
  offset = widened(offset);

  let method = record.getUint16(10, true);
  let locked: Locked | undefined;
  let isKnown = true;
  if ((flags & 1) !== 0) {
    const aes = extras.get(0x9901);
    if (method === AES && aes !== undefined && aes.byteLength >= 7) {
      const strength = aes.getUint8(4);
      if (aes.getUint16(0, true) === 2) crc = undefined;
      method = aes.getUint16(5, true);
      isKnown = strength >= 1 && strength <= 3;
      locked = { kind: 'strong', strength, check: 0 };
    } else {
      // With its sizes behind the file, the hour stands in for the checksum.
      const check = (flags & 8) === 0 ? (crc ?? 0) >>> 24 : record.getUint8(13);
      locked = { kind: 'weak', strength: 0, check };
      // Another kind, made by one program, that is no longer in use.
      isKnown = (flags & 0x40) === 0;
    }
  }
  const nameBytes = bytesOf(record, 46, nameLength).slice();
  const isLink = record.getUint8(5) === 3 && ((record.getUint32(38, true) >>> 28) & 15) === 10;
  const base = {
    index,
    name: unicodeName(extras.get(0x7075), nameBytes) ?? nameBytes,
    isUtf8: (flags & 0x800) !== 0 || extras.has(0x7075),
    size,
    packed,
    isFolder: nameBytes.at(-1) === 0x2f || (size === 0 && nameBytes.at(-1) === 0x5c),
    ...(locked === undefined ? {} : { locked }),
  };
  const start = offset + shift;
  try {
    const local = await reader.at(start, 30);
    if (local.getUint32(0, true) !== LOCAL) throw new ZipError('damaged');
    const ownLength = local.getUint16(26, true);
    const data = start + 30 + ownLength + local.getUint16(28, true);
    if (data + packed > listStart) throw new ZipError('damaged');
    const own = bytesOf(await reader.at(start + 30, ownLength), 0, ownLength).slice();
    const isSame =
      own.length === nameBytes.length && own.every((byte, at) => byte === nameBytes[at]);
    const place = { start: data, method, crc };
    const unreadable = !isKnown || isLink || (method !== STORED && method !== DEFLATED);
    return {
      ...base,
      place,
      ...(unreadable ? { problem: 'unsupported' as const } : {}),
      ...(isSame ? {} : { otherName: own }),
    };
  } catch {
    return { ...base, place: { start: 0, method, crc }, problem: 'damaged' };
  }
}

/** Notes beside an entry, by their number. */
function extrasOf(bytes: Uint8Array): Map<number, DataView> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const found = new Map<number, DataView>();
  for (let at = 0; at + 4 <= bytes.length;) {
    const length = view.getUint16(at + 2, true);
    if (at + 4 + length > bytes.length) break;
    const id = view.getUint16(at, true);
    if (!found.has(id))
      found.set(id, new DataView(bytes.buffer, bytes.byteOffset + at + 4, length));
    at += 4 + length;
  }
  return found;
}

/** Some programs put the name in UTF-8 beside the old one, and say which old one it belongs to. */
function unicodeName(extra: DataView | undefined, name: Uint8Array): Uint8Array | undefined {
  if (extra === undefined || extra.byteLength < 5) return undefined;
  const checksum = new Checksum();
  checksum.add(name);
  if (extra.getUint32(1, true) !== checksum.value) return undefined;
  return bytesOf(extra, 5, extra.byteLength - 5).slice();
}

/** Two files in the same bytes: how a small ZIP is made to fill a disk. Neither is taken out. */
function withoutShared(entries: readonly ZipEntry[]): ZipEntry[] {
  const inOrder = entries
    .filter(({ packed, problem }) => packed > 0 && problem !== 'damaged')
    .toSorted((one, two) => one.place.start - two.place.start);
  const shared = new Set<number>();
  let last: ZipEntry | undefined;
  for (const entry of inOrder) {
    if (last !== undefined && entry.place.start < last.place.start + last.packed) {
      shared.add(last.index);
      shared.add(entry.index);
    }
    const isFurther =
      last === undefined || entry.place.start + entry.packed > last.place.start + last.packed;
    if (isFurther) last = entry;
  }
  return entries.map((entry) =>
    shared.has(entry.index) ? { ...entry, problem: 'overlaps' as const } : entry,
  );
}

export interface TakeOutSettings {
  readonly password?: string | undefined;
  /** Bytes that may still come out, whatever the ZIP says. */
  readonly limit: number;
}

/** Safari copies the bytes of a Blob on the thread of the page, also those that a worker makes. */
const PART = 4_000_000;
function inParts(bytes: Uint8Array<ArrayBuffer>): Blob {
  const parts: Blob[] = [];
  for (let at = 0; at < bytes.length; at += PART)
    parts.push(new Blob([bytes.subarray(at, at + PART)]));
  return new Blob(parts);
}

/** Pieces of this size go in at a time. At its best, one byte holds a thousand. */
const PIECE = 16_384;

/**
 * One file of a ZIP. It stops as soon as more comes out than the ZIP said, and gives out nothing that
 * did not pass its checksum or seal.
 */
export async function takeOut(
  file: Blob,
  entry: ZipEntry,
  { password, limit }: TakeOutSettings,
): Promise<Blob> {
  const { place, packed, size, locked, problem } = entry;
  if (problem !== undefined) throw new ZipError(problem);
  if (size > limit) throw new ZipError('limit');
  let source: Blob = file.slice(place.start, place.start + packed);
  if (locked !== undefined) {
    if (password === undefined) throw new ZipError('password');
    if (packed > limit) throw new ZipError('limit');
    const bytes = new Uint8Array(await source.arrayBuffer());
    source = inParts(await decrypt(bytes, locked, password));
  }
  const checksum = new Checksum();
  const isStored = place.method === STORED;
  const pieces: Uint8Array<ArrayBuffer>[] = [];
  const kept: Blob[] = [];
  let came = 0;
  const onBytes = (bytes: Uint8Array) => {
    came += bytes.length;
    if (came > size) throw new ZipError('larger');
    checksum.add(bytes);
    if (!isStored) pieces.push(bytes as Uint8Array<ArrayBuffer>);
  };
  const inflate = isStored ? undefined : new Inflate(onBytes);
  try {
    for (let at = 0; at < source.size; at += PIECE * 64) {
      const bytes = new Uint8Array(await source.slice(at, at + PIECE * 64).arrayBuffer());
      if (inflate === undefined) {
        onBytes(bytes);
        continue;
      }
      for (let part = 0; part < bytes.length; part += PIECE) {
        const isLast = at + part + PIECE >= source.size;
        inflate.push(bytes.subarray(part, part + PIECE), isLast);
      }
      kept.push(new Blob(pieces));
      pieces.length = 0;
    }
  } catch (error) {
    throw error instanceof ZipError ? error : new ZipError('damaged');
  }
  const isRight = came === size && (place.crc === undefined || checksum.value === place.crc);
  if (!isRight) throw new ZipError('damaged');
  return isStored ? source : new Blob(kept);
}

/** Whether a typed password opens the smallest file that needs one. No other password is ever tried. */
export async function opensWith(
  file: Blob,
  entries: readonly ZipEntry[],
  password: string,
  limit: number,
): Promise<boolean> {
  const [smallest] = entries
    .filter(({ locked, problem }) => locked !== undefined && problem === undefined)
    .toSorted((one, two) => one.packed - two.packed);
  if (smallest === undefined) return true;
  try {
    await takeOut(file, smallest, { password, limit });
    return true;
  } catch (error) {
    // With the weak kind, one wrong password in 256 gets as far as the checksum.
    if (error instanceof ZipError && error.problem === 'damaged') {
      return smallest.locked?.kind === 'strong';
    }
    return !(error instanceof ZipError && error.problem === 'password');
  }
}

/** The checksum of any file, by the code that reads and not by the code that wrote. */
export async function checksumOf(file: Blob): Promise<number> {
  const checksum = new Checksum();
  for (let at = 0; at < file.size; at += PIECE * 64)
    checksum.add(new Uint8Array(await file.slice(at, at + PIECE * 64).arrayBuffer()));
  return checksum.value;
}
