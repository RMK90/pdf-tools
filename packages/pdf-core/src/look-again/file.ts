import { unzlibSync } from 'fflate';
import { keyOf, unlocked } from './unlock.ts';
import { Cursor, isDict, type Dict, type Value } from './values.ts';

/**
 * Reads a saved PDF from its first byte to its last, without the engine that wrote it: every object
 * that stands there, whether anything leads to it or not. See docs/tools/look-again.md.
 */
export interface SavedFile {
  readonly objects: readonly SavedObject[];
  /** One for each time the file was saved. More than one means that earlier versions are in it. */
  readonly endings: number;
  readonly trailers: readonly Dict[];
  /** Whether anything but the end of the file follows its end. */
  readonly hasMoreBehind: boolean;
  /** The bytes of a text, which a password locks one by one. */
  readonly textOf: (object: number, text: Uint8Array) => Promise<Uint8Array>;
}

export interface SavedObject {
  readonly number: number;
  readonly value: Value;
  /** As it is stored. Only for streams. */
  readonly data?: Uint8Array;
  /** Texts in a packed object are not locked again. */
  readonly isPacked?: boolean;
}

export async function readSaved(bytes: Uint8Array, password?: string): Promise<SavedFile> {
  const cursor = new Cursor(bytes);
  const objects: SavedObject[] = [];
  const trailers: Dict[] = [];
  let endings = 0;
  let hasMoreBehind = false;
  while (skipTo(cursor)) {
    if (cursor.takes('trailer')) {
      const value = cursor.value();
      if (isDict(value)) trailers.push(value);
    } else if (cursor.takes('startxref')) {
      endings++;
      cursor.value();
      const end = cursor.at;
      cursor.skipSpace();
      hasMoreBehind = cursor.at < bytes.length || !/^\s*%%EOF\s*$/.test(latin(bytes.subarray(end)));
      // A later version begins with an object. Anything else is no part of a PDF.
      if (!/\d/.test(latin(bytes.subarray(cursor.at, cursor.at + 1)))) break;
    } else if (cursor.takes('xref')) {
      // The table of places. Every object is found without it.
      cursor.at = find(bytes, 'trailer', cursor.at);
    } else objects.push(objectAt(cursor));
  }
  for (const { value } of objects)
    if (isDict(value) && value.get('Type') === 'XRef') trailers.push(value);

  const lock = trailers.map((trailer) => trailer.get('Encrypt')).find((one) => one !== undefined);
  const locked = lock === undefined ? undefined : dictOf(lock, objects);
  let key: Promise<CryptoKey> | undefined;
  // Finding the key takes a while, and names stand in the file unlocked.
  const open = async (data: Uint8Array) =>
    locked === undefined ? data : unlocked(await (key ??= keyOf(locked, password ?? '')), data);
  for (const { value, data } of [...objects])
    if (isDict(value) && value.get('Type') === 'ObjStm' && data !== undefined)
      objects.push(...packedIn(value, inflated(value, await open(data))));
  const packed = new Set(objects.filter((one) => one.isPacked).map(({ number }) => number));
  return {
    objects,
    endings,
    trailers,
    hasMoreBehind,
    textOf: async (object, text) => (packed.has(object) ? text : open(text)),
  };
}

function dictOf(value: Value, objects: readonly SavedObject[]): Dict | undefined {
  if (isDict(value)) return value;
  const number = value instanceof Object && 'number' in value ? value.number : undefined;
  const found = objects.find((one) => one.number === number)?.value;
  return isDict(found) ? found : undefined;
}

function skipTo(cursor: Cursor): boolean {
  cursor.skipSpace();
  return cursor.at < cursor.bytes.length;
}

function objectAt(cursor: Cursor): SavedObject {
  const start = cursor.at;
  const number = Number(cursor.word());
  cursor.skipSpace();
  cursor.word();
  cursor.skipSpace();
  if (!Number.isInteger(number) || !cursor.takes('obj'))
    throw new Error(`No object at ${String(start)}`);
  const value = cursor.value();
  cursor.skipSpace();
  if (cursor.takes('endobj')) return { number, value };
  if (!cursor.takes('stream') || !isDict(value)) throw new Error(`Object without an end`);
  cursor.takes('\r');
  cursor.takes('\n');
  const from = cursor.at;
  const length = value.get('Length');
  let to = from + (typeof length === 'number' ? length : 0);
  cursor.at = to;
  cursor.skipSpace();
  if (typeof length !== 'number' || !cursor.takes('endstream')) {
    to = find(cursor.bytes, 'endstream', from);
    cursor.at = to + 'endstream'.length;
  }
  cursor.skipSpace();
  if (!cursor.takes('endobj')) throw new Error('Stream without an end');
  return { number, value, data: cursor.bytes.subarray(from, to) };
}

function find(bytes: Uint8Array, word: string, from: number): number {
  const first = word.charCodeAt(0);
  for (let at = bytes.indexOf(first, from); at >= 0; at = bytes.indexOf(first, at + 1))
    if (new Cursor(bytes, at).takes(word)) return at;
  throw new Error(`No ${word}`);
}

function inflated(dict: Dict, data: Uint8Array): Uint8Array {
  const filter = [dict.get('Filter')].flat()[0];
  if (filter === undefined) return data;
  if (filter !== 'FlateDecode' || dict.get('DecodeParms') !== undefined)
    throw new Error('Packed in another way');
  return unzlibSync(data);
}

function packedIn(dict: Dict, data: Uint8Array): SavedObject[] {
  const head = new Cursor(data);
  const first = Number(dict.get('First'));
  return Array.from({ length: Number(dict.get('N')) }, () => {
    const [number, place] = [Number(head.value()), Number(head.value())];
    return { number, value: new Cursor(data, first + place).value(), isPacked: true };
  });
}

function latin(bytes: Uint8Array): string {
  return Array.from(bytes.subarray(0, 100), (byte) => String.fromCharCode(byte)).join('');
}
