import { deflateSync, strToU8, zipSync } from 'fflate';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { makeZip } from '../../../../fixtures/zips.ts';
import { CounterMode } from './read/aes.ts';
import {
  checksumOf,
  decodeName,
  endingOf,
  guessEncoding,
  holdsLockedZip,
  leadsElsewhere,
  namePieces,
  opensWith,
  readZip,
  saveName,
  takeOut,
  type ZipEntry,
} from './read/index.ts';
import { recorded } from './recorded.ts';
import { encryptOne } from './write/aes.ts';
import { entryNames } from './write/names.ts';
import { writeZip } from './write/index.ts';

const LIMIT = 1_000_000;
const hello = 'hello hello hello hello hello hello\n';
const from = (base64: string) => new Blob([Buffer.from(base64, 'base64')]);
const hex = (text: string) => Uint8Array.from(Buffer.from(text, 'hex'));
const nameOf = (entry: ZipEntry | undefined, encoding = 'utf-8' as const) =>
  decodeName(entry?.name ?? new Uint8Array(), encoding);
const only = async (zip: Blob): Promise<ZipEntry> => {
  const [entry, ...rest] = await readZip(zip);
  expect(rest).toEqual([]);
  if (entry === undefined) throw new Error('The ZIP is empty');
  return entry;
};
const noise = (length: number) => {
  let seed = 7;
  return Uint8Array.from({ length }, () => (seed = (seed * 48271) % 2147483647) & 255);
};

describe('AES', () => {
  // FIPS 197, appendix C.
  const plain = hex('00112233445566778899aabbccddeeff');
  test.each([
    ['000102030405060708090a0b0c0d0e0f', '69c4e0d86a7b0430d8cdb78070b4c55a'],
    ['000102030405060708090a0b0c0d0e0f1011121314151617', 'dda97ca4864cdfe06eaf70a0ec0d7191'],
    [
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
      '8ea2b7ca516745bfeafc49904b496089',
    ],
  ])('gives the published block for the key %s', (key, block) => {
    expect(encryptOne(hex(key), plain)).toEqual(hex(block));
    const words = new Int32Array(plain.slice().buffer);
    const [first = 0, ...rest] = words;
    const read = new CounterMode(hex(key)).block(first, rest);
    expect(new Uint8Array(read.buffer)).toEqual(hex(block));
  });
});

/** Squeezed and not, of a length that ends within a block, empty, and longer than one piece. */
const contents = [hello.repeat(3000), noise(70_001), '', noise(2_500_003), 'x'];

describe('what this writes', () => {
  test.each([undefined, 'sesame'])('comes out again as it was, password: %s', async (password) => {
    const files = contents.map((of, at) => ({
      name: `ملف ${String(at)}.bin`,
      file: new Blob([of]),
    }));
    const zip = await writeZip(files, { password });
    const entries = await readZip(zip);
    expect(entries.map((entry) => nameOf(entry))).toEqual(files.map(({ name }) => name));
    expect(entries.every(({ isUtf8, problem }) => isUtf8 && problem === undefined)).toBe(true);
    const kind = password === undefined ? undefined : 'aes';
    expect(entries.map(({ locked }) => locked?.kind)).toEqual(files.map(() => kind));
    for (const [at, entry] of entries.entries()) {
      const out = await takeOut(zip, entry, { password, limit: 10_000_000 });
      const source = files[at]?.file ?? new Blob();
      expect(out.size).toBe(source.size);
      expect(await checksumOf(out)).toBe(await checksumOf(source));
    }
    expect(entries[0]?.packed).toBeLessThan(2000);
    expect(entries[1]?.packed).toBeLessThan(70_100);
  });

  test('needs the right password', async () => {
    const files = [{ name: 'a.txt', file: new Blob([hello]) }];
    const aes = await writeZip(files, { password: 'sesame' });
    const old = makeZip([{ name: 'a.txt', content: hello, password: 'sesame' }]);
    for (const zip of [aes, new Blob([old.slice()])]) {
      const entries = await readZip(zip);
      expect(await opensWith(zip, entries, 'sesame', LIMIT)).toBe(true);
      for (let at = 0; at < 20; at++)
        expect(await opensWith(zip, entries, `other ${String(at)}`, LIMIT)).toBe(false);
      const entry = await only(zip);
      await expect(takeOut(zip, entry, { limit: LIMIT })).rejects.toThrow('password');
    }
  });

  test('a changed byte of a locked ZIP is noticed before anything comes out', async () => {
    const password = 'sesame';
    const zip = await writeZip([{ name: 'a.txt', file: new Blob([noise(500)]) }], { password });
    const bytes = new Uint8Array(await zip.arrayBuffer());
    bytes[300] = (bytes[300] ?? 0) ^ 1;
    const changed = new Blob([bytes]);
    const taking = takeOut(changed, await only(changed), { password: 'sesame', limit: LIMIT });
    await expect(taking).rejects.toThrow('damaged');
  });

  test('a locked ZIP does not tell the checksum of what is in it', async () => {
    const files = [{ name: 'a.txt', file: new Blob([hello]) }];
    const zip = await writeZip(files, { password: 'sesame' });
    expect((await only(zip)).place.crc).toBeUndefined();
  });

  /** The clock of the person, and beside it the moment for every zone. */
  test.each([
    ['America/New_York', 7],
    ['Pacific/Kiritimati', 2],
    ['UTC', 12],
  ])('writes the hour of the clock in %s', async (zone, hour) => {
    const before = process.env.TZ;
    try {
      process.env.TZ = zone;
      const modified = new Date(Date.UTC(2026, 11, 30, 12, 34, 56));
      const zip = await writeZip([{ name: 'a', file: new Blob(['a']), modified }]);
      const view = new DataView(await zip.arrayBuffer());
      const time = view.getUint16(10, true);
      expect([time >> 11, (time >> 5) & 63, (time & 31) * 2]).toEqual([hour, 34, 56]);
      expect((view.getUint16(12, true) >> 9) + 1980).toBe(2026);
      expect(view.getUint32(31 + 5, true)).toBe(modified.getTime() / 1000);
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  });

  test('without a date it is the first that a ZIP can name, and nothing else', async () => {
    const view = new DataView(
      await (await writeZip([{ name: 'a', file: new Blob(['a']) }])).arrayBuffer(),
    );
    expect([view.getUint16(10, true), view.getUint16(12, true)]).toEqual([0, 0x21]);
    expect(view.getUint16(28, true)).toBe(0);
  });

  test('refuses more files than every program reads', async () => {
    const files = Array.from({ length: 65_535 }, () => ({ name: 'a', file: new Blob() }));
    await expect(writeZip(files)).rejects.toThrow();
  });
});

test('equal names get a number, also those that only differ in capitals or in how marks are written', () => {
  expect(
    entryNames(['a.pdf', 'A.pdf', 'a (2).pdf', 'é.txt', 'e\u0301.txt', '.env', '.env']),
  ).toEqual(['a.pdf', 'A (2).pdf', 'a (2) (2).pdf', 'é.txt', 'é (2).txt', '.env', '.env (2)']);
  expect(entryNames(['../../x', 'photo\u202Egpj.exe', '...', 'a. '])).toEqual([
    '..-..-x',
    'photogpj.exe',
    'file',
    'a',
  ]);
});

describe('what other programs wrote', () => {
  test.each(['pyzipper256', 'pyzipper128', 'sevenZipAes', 'sevenZipCrypto'] as const)(
    '%s opens with its password',
    async (which) => {
      const zip = from(recorded[which]);
      const entry = await only(zip);
      expect(nameOf(entry)).toBe('خطاب.txt');
      expect(entry.locked?.kind).toBe(which === 'sevenZipCrypto' ? 'zipcrypto' : 'aes');
      const out = await takeOut(zip, entry, { password: 'sesame', limit: LIMIT });
      expect(await out.text()).toBe(hello);
      expect(await opensWith(zip, [entry], 'Sesame', LIMIT)).toBe(false);
    },
  );

  test('files of any size open with the password of 1990', async () => {
    const files = contents.map((content, at) => ({ name: `${String(at)}.bin`, content }));
    const made = makeZip(files.map((file) => ({ ...file, password: 'sesame' })));
    const zip = new Blob([made.slice()]);
    const entries = await readZip(zip);
    expect(entries.map(({ locked }) => locked?.kind)).toEqual(files.map(() => 'zipcrypto'));
    for (const [at, entry] of entries.entries()) {
      const out = await takeOut(zip, entry, { password: 'sesame', limit: 10_000_000 });
      const source = new Blob([contents[at] ?? '']);
      expect(out.size).toBe(source.size);
      expect(await checksumOf(out)).toBe(await checksumOf(source));
    }
  });

  test.each(['streamed', 'wide'] as const)('%s opens', async (which) => {
    const zip = from(recorded[which]);
    const entry = await only(zip);
    expect(entry.otherName).toBeUndefined();
    expect(await (await takeOut(zip, entry, { limit: LIMIT })).text()).toBe(hello);
  });

  test.each([
    ['arabicWindows', 'windows-1256'],
    ['arabicDos', 'cp720'],
  ] as const)('names of %s are guessed', async (which, encoding) => {
    const { name, isUtf8 } = await only(from(recorded[which]));
    expect(isUtf8).toBe(false);
    expect(guessEncoding([name])).toBe(encoding);
    expect(decodeName(name, encoding)).toBe('خطاب.txt');
  });

  test('names of the West, and of UTF-8 without the flag, are guessed too', () => {
    const [rechnung, umlaut] = [
      Uint8Array.from([...strToU8('Pr'), 0x81, ...strToU8('fung.pdf')]),
      strToU8('Prüfung.pdf'),
    ];
    expect(guessEncoding([rechnung])).toBe('cp437');
    expect(decodeName(rechnung, 'cp437')).toBe('Prüfung.pdf');
    expect(guessEncoding([umlaut])).toBe('utf-8');
    expect(guessEncoding([strToU8('plain.pdf')])).toBe('utf-8');
  });
});

/** A ZIP that lies somewhere. "at" counts from the first of the list at its end. */
const changed = (zip: Uint8Array, change: (view: DataView, list: number) => void): Blob => {
  const bytes = zip.slice();
  const view = new DataView(bytes.buffer);
  change(view, view.getUint32(bytes.length - 6, true));
  return new Blob([bytes]);
};

describe('a hostile ZIP', () => {
  const bomb = zipSync({ 'a.txt': [new Uint8Array(5_000_000), { level: 9 }] });

  test('stops when more comes out than it said', async () => {
    const zip = changed(bomb, (view, list) => {
      view.setUint32(list + 24, 1000, true);
    });
    const entry = await only(zip);
    expect(entry.size).toBe(1000);
    await expect(takeOut(zip, entry, { limit: LIMIT })).rejects.toThrow('larger');
  });

  test('that says how large it is does not start beyond the limit', async () => {
    const zip = new Blob([bomb.slice()]);
    await expect(takeOut(zip, await only(zip), { limit: LIMIT })).rejects.toThrow('limit');
  });

  test('less than it said, or other bytes, are damage', async () => {
    const zip = zipSync({ 'a.txt': strToU8(hello) });
    for (const field of [24, 16]) {
      const wrong = changed(zip, (view, list) => {
        view.setUint32(list + field, view.getUint32(list + field, true) + 1, true);
      });
      await expect(takeOut(wrong, await only(wrong), { limit: LIMIT })).rejects.toThrow('damaged');
    }
  });

  test('files that lie in the same bytes are both held back', async () => {
    const zip = zipSync({
      'a.txt': strToU8(hello),
      'b.txt': strToU8(hello),
      'c.txt': [noise(99), { level: 0 }],
    });
    const shared = changed(zip, (view, list) => {
      const second = list + 46 + 5;
      view.setUint32(second + 42, 0, true);
    });
    const problems = (await readZip(shared)).map(({ problem }) => problem);
    expect(problems).toEqual(['overlaps', 'overlaps', undefined]);
  });

  test('another name before the file than in the list is told', async () => {
    const zip = zipSync({ 'invoice.pdf': strToU8(hello) });
    const other = zip.slice();
    other.set(strToU8('invoice.exe'), 30);
    const entry = await only(new Blob([other]));
    expect(nameOf(entry)).toBe('invoice.pdf');
    expect(new TextDecoder().decode(entry.otherName)).toBe('invoice.exe');
  });

  test('a place outside of the file, a kind nobody knows and a cut end do not break it', async () => {
    const zip = zipSync({ 'a.txt': strToU8(hello) });
    const far = changed(zip, (view, list) => {
      view.setUint32(list + 42, 99_999_999, true);
    });
    expect((await only(far)).problem).toBe('damaged');
    const lzma = changed(zip, (view, list) => {
      view.setUint16(list + 10, 14, true);
    });
    expect((await only(lzma)).problem).toBe('unsupported');
    await expect(readZip(new Blob([zip.slice(0, -10)]))).rejects.toThrow('not-a-zip');
    await expect(readZip(new Blob(['hello']))).rejects.toThrow('not-a-zip');
    const wrong = changed(zip, (view) => {
      view.setUint32(view.byteLength - 6, 0xfffffff0, true);
    });
    await expect(readZip(wrong)).rejects.toThrow('damaged');
  });

  test('thousands of files are read in one go', async () => {
    const files = Object.fromEntries(
      Array.from({ length: 20_000 }, (_, at) => [`f/${String(at)}.txt`, strToU8('x')]),
    );
    const entries = await readZip(new Blob([zipSync(files, { level: 0 }).slice()]));
    expect(entries).toHaveLength(20_000);
    expect(entries.every(({ problem }) => problem === undefined)).toBe(true);
  });

  test('a program in front of it does not hide the files', async () => {
    const zip = new Blob(['MZ and more', zipSync({ 'a.txt': strToU8(hello) }).slice()]);
    expect(await (await takeOut(zip, await only(zip), { limit: LIMIT })).text()).toBe(hello);
  });

  test('bytes that are no deflate are damage, not a crash', async () => {
    const zip = zipSync({ 'a.txt': strToU8(hello) });
    expect(deflateSync(strToU8(hello)).length).toBeGreaterThan(8);
    const wrong = zip.slice();
    wrong.fill(0xff, 35, 43);
    const blob = new Blob([wrong]);
    await expect(takeOut(blob, await only(blob), { limit: LIMIT })).rejects.toThrow('damaged');
  });
});

describe('names that try something', () => {
  test('signs that turn a name are shown by their number, and the ending is the real one', () => {
    const name = 'photo\u202Egpj.exe';
    expect(namePieces(name)).toEqual([
      { text: 'photo', isSign: false },
      { text: 'U+202E', isSign: true },
      { text: 'gpj.exe', isSign: false },
    ]);
    expect(saveName(name)).toBe('photogpj.exe');
    expect(endingOf(saveName(name))).toBe('.exe');
  });

  test.each([
    ['../../etc/passwd', 'passwd', true],
    ['..\\..\\start.bat', 'start.bat', true],
    ['C:\\Windows\\a.dll', 'a.dll', true],
    ['/etc/hosts', 'hosts', true],
    ['a/b/c.txt', 'c.txt', false],
    ['a..b/c..txt', 'c..txt', false],
    ['x/..', 'file', true],
    ['con.txt', '_con.txt', false],
    ['a.txt:evil.exe', 'a.txt-evil.exe', false],
    ['invoice.pdf.exe   .', 'invoice.pdf.exe', false],
    ['  ', 'file', false],
  ])('%s is saved as %s', (name, saved, leads) => {
    expect(saveName(name)).toBe(saved);
    expect(leadsElsewhere(name)).toBe(leads);
  });
});

describe('a ZIP alone in a locked ZIP', () => {
  const inside = { name: 'inside.zip', content: 'x', password: 'sesame' };
  const holds = async (...entries: Parameters<typeof makeZip>[0]) =>
    holdsLockedZip(await readZip(new Blob([makeZip(entries).slice()])), 'utf-8');

  test('is known by its name, its lock and that nothing is beside it', async () => {
    expect(await holds(inside)).toBe(true);
    expect(await holds({ ...inside, name: 'My Files.ZIP' })).toBe(true);
    expect(await holds({ name: 'folder/', content: '' }, { ...inside, name: 'folder/a.zip' })).toBe(
      true,
    );
    expect(await holds({ name: 'inside.zip', content: 'x' })).toBe(false);
    expect(await holds({ ...inside, name: 'inside.zip.exe' })).toBe(false);
    expect(await holds(inside, { ...inside, name: 'two.zip' })).toBe(false);
    expect(await holds(inside, { name: 'note.txt', content: 'x' })).toBe(false);
    expect(await holds()).toBe(false);
  });
});

test('the code that reads shares nothing with the code that writes', () => {
  for (const side of ['read', 'write']) {
    const folder = new URL(`${side}/`, import.meta.url);
    for (const file of readdirSync(folder)) {
      const imports = [...readFileSync(new URL(file, folder), 'utf8').matchAll(/from '([^']+)'/g)];
      const own = imports.map(([, name = '']) => name).filter((name) => name.startsWith('.'));
      // The errors of the engine are a type of ours, and no part of the work.
      const other = own.filter((name) => !name.startsWith('./') && name !== '../../engine.ts');
      expect(other, `${side}/${file}`).toEqual([]);
    }
  }
});
