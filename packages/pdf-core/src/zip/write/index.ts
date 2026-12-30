import { Deflate } from 'fflate';
import { EngineError } from '../../engine.ts';
import { addToCrc } from './crc.ts';
import { entryNames } from './names.ts';
import { encryptStrongly, STRENGTH } from './strong.ts';
import { encryptWeakly } from './weak.ts';

export interface ZipInput {
  readonly name: string;
  readonly file: Blob;
  /** When it was changed last. The first day that a ZIP can name without it, which says nothing. */
  readonly modified?: Date;
}

export interface ZipPassword {
  /** AES-256, or the old kind that Windows opens by itself. */
  readonly kind: 'strong' | 'weak';
  readonly text: string;
}

export interface ZipSettings {
  readonly password?: ZipPassword | undefined;
  readonly onProgress?: (share: number) => void;
}

/** More needs another form of ZIP, which not every program reads. */
export const MOST_FILES = 65_534;
const MOST_BYTES = 0xffff_fffe;

const [STORED, DEFLATED, ENCRYPTED] = [0, 8, 99];
const [IS_ENCRYPTED, IS_UTF8] = [1, 0x800];
const [LOCAL, CENTRAL, END] = [0x04034b50, 0x02014b50, 0x06054b50];

/**
 * A ZIP of the files, in their order. What does not get smaller is stored as it is, and without a password
 * those bytes are not even copied. Every size is known before it is written, so any program can read it.
 */
export async function writeZip(
  files: readonly ZipInput[],
  { password, onProgress }: ZipSettings = {},
): Promise<Blob> {
  if (files.length > MOST_FILES) throw new EngineError('too-large');
  const names = entryNames(files.map(({ name }) => name));
  const total = files.reduce((sum, { file }) => sum + file.size, 0);
  const pieces: Blob[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let [at, done] = [0, 0];
  for (const [index, { file, modified }] of files.entries()) {
    const packed = await pack(file, password, (bytes) => {
      done += bytes;
      onProgress?.(total === 0 ? 1 : done / total);
    });
    const [local, central] = headers(names[index] ?? '', file.size, packed, modified, at);
    pieces.push(new Blob([local]), ...packed.pieces);
    directory.push(central);
    at += local.length + packed.size;
    if (at > MOST_BYTES) throw new EngineError('too-large');
  }
  const length = directory.reduce((sum, { length: bytes }) => sum + bytes, 0);
  if (at + length > MOST_BYTES) throw new EngineError('too-large');
  const end = fields(22, [
    [4, END],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, length],
    [4, at],
    [2, 0],
  ]);
  return new Blob([...pieces, ...directory, end], { type: 'application/zip' });
}

interface PackedFile {
  readonly pieces: readonly Blob[];
  readonly size: number;
  readonly crc: number;
  readonly isSmaller: boolean;
  readonly encryption: ZipPassword['kind'] | undefined;
}

async function pack(
  file: Blob,
  password: ZipPassword | undefined,
  onBytes: (bytes: number) => void,
): Promise<PackedFile> {
  const { pieces, size, crc, isSmaller } = await squeeze(file, onBytes);
  if (password === undefined) return { pieces, size, crc, isSmaller, encryption: undefined };
  const { kind, text } = password;
  const bytes = new Uint8Array(await new Blob([...pieces]).arrayBuffer());
  const encrypted =
    kind === 'strong' ? await encryptStrongly(text, bytes) : [encryptWeakly(text, bytes, crc)];
  const locked = (encrypted as Uint8Array<ArrayBuffer>[]).flatMap(inParts);
  const lockedSize = locked.reduce((sum, { size: own }) => sum + own, 0);
  return { pieces: locked, size: lockedSize, crc, isSmaller, encryption: kind };
}

/** Safari copies the bytes of a Blob on the thread of the page, also those that a worker makes. */
const PART = 4_000_000;
const inParts = (bytes: Uint8Array<ArrayBuffer>): Blob[] =>
  Array.from(
    { length: Math.ceil(bytes.length / PART) },
    (_, at) => new Blob([bytes.subarray(at * PART, (at + 1) * PART)]),
  );

/** How much of a file is tried, and at how many places. */
const [SAMPLE, PLACES] = [32_768, 3];
/** Under this share of what it was, it is worth the time of whoever opens it. */
const WORTH = 0.95;

/** PDFs, photographs and films are squeezed already. A few places tell, whatever the name says. */
async function isWorth(file: Blob): Promise<boolean> {
  let [before, after] = [0, 0];
  const step = Math.max(SAMPLE, Math.floor((file.size - SAMPLE) / (PLACES - 1)));
  for (let place = 0; place < PLACES && place * step < file.size; place++) {
    const piece = file.slice(place * step, place * step + SAMPLE);
    before += piece.size;
    const deflate = new Deflate({ level: 6 }, (bytes) => (after += bytes.length));
    deflate.push(new Uint8Array(await piece.arrayBuffer()), true);
  }
  return after < before * WORTH;
}

async function squeeze(file: Blob, onBytes: (bytes: number) => void) {
  const deflated: Uint8Array<ArrayBuffer>[] = [];
  const pieces: Blob[] = [];
  /** Given to the browser from time to time, which can put them on a disk. */
  const keep = (force: boolean) => {
    if (!force && deflated.length < 32) return;
    pieces.push(new Blob(deflated));
    deflated.length = 0;
  };
  const deflate = (await isWorth(file))
    ? new Deflate({ level: 6 }, (bytes) => {
        deflated.push(bytes);
      })
    : undefined;
  let crc = 0;
  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    crc = addToCrc(value, crc);
    deflate?.push(value.slice());
    keep(false);
    onBytes(value.length);
  }
  deflate?.push(new Uint8Array(0), true);
  keep(true);
  const size = pieces.reduce((sum, piece) => sum + piece.size, 0);
  return deflate !== undefined && size < file.size
    ? { pieces, size, crc, isSmaller: true }
    : { pieces: [file], size: file.size, crc, isSmaller: false };
}

/** What stands before a file, and what the list at the end says of it. */
function headers(
  name: string,
  size: number,
  { size: packedSize, crc, isSmaller, encryption }: PackedFile,
  modified: Date | undefined,
  at: number,
): readonly [Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>] {
  if (size > MOST_BYTES || packedSize > MOST_BYTES) throw new EngineError('too-large');
  const letters = new TextEncoder().encode(name);
  const method = isSmaller ? DEFLATED : STORED;
  const isStrong = encryption === 'strong';
  const flags =
    (encryption === undefined ? 0 : IS_ENCRYPTED) | (letters.length > name.length ? IS_UTF8 : 0);
  const needs = isStrong ? 51 : 20;
  const [time, date] = clock(modified);
  const extra = joined([
    ...(isStrong
      ? [
          fields(11, [
            [2, 0x9901],
            [2, 7],
            // The second form, without the checksum, which would tell something about a small file.
            [2, 2],
            [2, 0x4541],
            [1, STRENGTH],
            [2, method],
          ]),
        ]
      : []),
    ...utc(modified),
  ]);
  const common: readonly Field[] = [
    [2, needs],
    [2, flags],
    [2, isStrong ? ENCRYPTED : method],
    [2, time],
    [2, date],
    [4, isStrong ? 0 : crc],
    [4, packedSize],
    [4, size],
    [2, letters.length],
    [2, extra.length],
  ];
  const local = fields(30, [[4, LOCAL], ...common]);
  const central = fields(46, [
    [4, CENTRAL],
    [2, needs],
    ...common,
    // No remark, one disk, nothing known about the kind of file.
    [2, 0],
    [2, 0],
    [2, 0],
    [4, 0],
    [4, at],
  ]);
  return [joined([local, letters, extra]), joined([central, letters, extra])];
}

/** The hour on the clock of whoever packs it, which is all that this field can say. */
function clock(moment = new Date(1980, 0, 1)): readonly [number, number] {
  const year = moment.getFullYear();
  if (Number.isNaN(year) || year < 1980) return clock();
  if (year > 2107) return clock(new Date(2107, 11, 31));
  return [
    (moment.getHours() << 11) | (moment.getMinutes() << 5) | (moment.getSeconds() >> 1),
    ((year - 1980) << 9) | ((moment.getMonth() + 1) << 5) | moment.getDate(),
  ];
}

/** The same moment for every zone, for the programs that read it. It ends in 2038. */
function utc(moment: Date | undefined): Uint8Array<ArrayBuffer>[] {
  const seconds = Math.floor((moment?.getTime() ?? NaN) / 1000);
  if (!(seconds > 0 && seconds < 0x7fff_ffff)) return [];
  return [
    fields(9, [
      [2, 0x5455],
      [2, 5],
      [1, 1],
      [4, seconds],
    ]),
  ];
}

type Field = readonly [bytes: 1 | 2 | 4, value: number];

/** Numbers one after another, the lowest byte first. */
function fields(length: number, values: readonly Field[]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const [count, value] of values)
    for (let byte = 0; byte < count; byte++) bytes[at++] = (value >>> (byte * 8)) & 255;
  if (at !== length) throw new Error('A field of the ZIP is missing');
  return bytes;
}

function joined(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}
