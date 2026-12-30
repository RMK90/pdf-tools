import { crc32, deflateRawSync } from 'node:zlib';

/**
 * ZIP files as other programs write them, and as nobody honest would. For the tests of the tool that
 * opens them (docs/tools/unzip.md). Built by hand, so that they share no code with that tool.
 */
export interface MadeEntry {
  /** Letters are written as UTF-8 and marked so. Bytes are written as they are, as old programs did. */
  readonly name: string | Uint8Array;
  readonly content: string | Uint8Array;
  /** Another name before the file itself. */
  readonly otherName?: string;
  /** What the list says of its size, which may be a lie. */
  readonly saysSize?: number;
  /** Stands in the list at the place of the file before it. */
  readonly sharesPlace?: boolean;
  /** A way of packing by its number. 8 is the usual one, and the only one written here. */
  readonly saysMethod?: number;
  /** Locks it with ZipCrypto, the kind of 1990. Our own writer has AES alone. */
  readonly password?: string;
}

const steps = Uint32Array.from({ length: 256 }, (_, index) => {
  let step = index;
  for (let bit = 0; bit < 8; bit++)
    step = (step & 1) === 0 ? step >>> 1 : (step >>> 1) ^ 0xedb88320;
  return step;
});

/** Twelve bytes before the file, the last of them from its checksum, and all of it hidden by three keys. */
function zipCrypto(password: string, bytes: Uint8Array, crc: number): Buffer {
  let [one, two, three] = [0x12345678, 0x23456789, 0x34567890];
  const next = (sum: number, byte: number) => (sum >>> 8) ^ (steps[(sum ^ byte) & 255] ?? 0);
  const feed = (byte: number) => {
    one = next(one, byte);
    two = (Math.imul((two + (one & 255)) >>> 0, 134775813) + 1) >>> 0;
    three = next(three, two >>> 24);
  };
  for (const byte of Buffer.from(password)) feed(byte);
  const out = Buffer.concat([Buffer.from('any eleven.'), Buffer.of(crc >>> 24), bytes]);
  for (const [at, plain] of out.entries()) {
    const mask = (three | 2) & 0xffff;
    out[at] = plain ^ ((Math.imul(mask, mask ^ 1) >>> 8) & 255);
    feed(plain);
  }
  return out;
}

export function makeZip(entries: readonly MadeEntry[]): Uint8Array {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let end = 0;
  let place = 0;
  for (const entry of entries) {
    const { name, content, otherName, saysSize, sharesPlace, saysMethod, password } = entry;
    const nameBytes = Buffer.from(name);
    const bytes = Buffer.from(content);
    const deflated = deflateRawSync(bytes);
    const isLocked = password !== undefined;
    const packed = isLocked ? zipCrypto(password, deflated, crc32(bytes)) : deflated;
    const head = (signature: number, ownName: Buffer, isList: boolean) => {
      const fields = Buffer.alloc(isList ? 46 : 30);
      const at = isList ? 2 : 0;
      fields.writeUInt32LE(signature, 0);
      if (isList) fields.writeUInt16LE(20, 4);
      fields.writeUInt16LE(20, 4 + at);
      fields.writeUInt16LE((typeof name === 'string' ? 0x800 : 0) | (isLocked ? 1 : 0), 6 + at);
      fields.writeUInt16LE(saysMethod ?? 8, 8 + at);
      fields.writeUInt16LE(0x21, 12 + at);
      fields.writeUInt32LE(crc32(bytes), 14 + at);
      fields.writeUInt32LE(packed.length, 18 + at);
      fields.writeUInt32LE(saysSize ?? bytes.length, 22 + at);
      fields.writeUInt16LE(ownName.length, 26 + at);
      if (isList) fields.writeUInt32LE(place, 42);
      return Buffer.concat([fields, ownName]);
    };
    if (sharesPlace !== true) place = end;
    const local = Buffer.concat([
      head(0x04034b50, otherName === undefined ? nameBytes : Buffer.from(otherName), false),
      packed,
    ]);
    parts.push(local);
    end += local.length;
    list.push(head(0x02014b50, nameBytes, true));
  }
  const listBytes = Buffer.concat(list);
  const tail = Buffer.alloc(22);
  tail.writeUInt32LE(0x06054b50, 0);
  tail.writeUInt16LE(entries.length, 8);
  tail.writeUInt16LE(entries.length, 10);
  tail.writeUInt32LE(listBytes.length, 12);
  tail.writeUInt32LE(end, 16);
  return new Uint8Array(Buffer.concat([...parts, listBytes, tail]));
}

/** What someone gets by mail: a few files, in a folder. */
export const everydayZip = (isArabic = false): Uint8Array =>
  makeZip([
    { name: isArabic ? 'المشروع/' : 'project/', content: '' },
    {
      name: isArabic ? 'المشروع/خطاب.txt' : 'project/letter.txt',
      content: 'Dear reader\n'.repeat(400),
    },
    {
      name: isArabic ? 'المشروع/أسعار 2026.csv' : 'project/prices 2026.csv',
      content: 'a;1\nb;2\n',
    },
    { name: 'project/start.exe', content: 'MZ, and nothing else' },
  ]);

/** The name "خطاب.txt" as Arabic Windows wrote it before UTF-8. */
export const oldArabicName = Uint8Array.from([0xce, 0xd8, 0xc7, 0xc8, 0x2e, 0x74, 0x78, 0x74]);

/** A ZIP with a password that holds one other ZIP and nothing else. */
export const lockedZip = (inner: Uint8Array, password: string): Uint8Array =>
  makeZip([{ name: 'inside.zip', content: inner, password }]);

/** Everything that a ZIP can try, beside one file that is what it says. */
export const hostileZip = (): Uint8Array =>
  makeZip([
    { name: 'good.txt', content: 'good' },
    { name: 'photo\u202Egpj.exe', content: 'turned' },
    { name: '../../startup.bat', content: 'elsewhere' },
    { name: 'invoice.pdf', otherName: 'invoice.exe', content: 'two names' },
    { name: 'bomb.txt', content: new Uint8Array(8_000_000), saysSize: 100 },
    { name: 'shared.txt', content: 'shared' },
    { name: 'shared too.txt', content: 'shared', sharesPlace: true },
    { name: 'rare.txt', content: 'rare', saysMethod: 14 },
  ]);
