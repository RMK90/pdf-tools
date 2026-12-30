import { describe, expect, test } from 'vitest';
import { emailOf } from './email.ts';
import { shares } from './fit.ts';
import { withoutNotes } from './picture-notes.ts';
import { fieldsPng, photoJpeg } from '../../../../fixtures/pictures.ts';
import { cleanJpeg } from '@pdf-tools/pdf-core/clean-jpeg';
import { readZip } from '@pdf-tools/pdf-core/zip/read';
import { mustBeFile } from './readable.ts';
import { answerZip } from './work.ts';

// Browsers hand it over as a file that nobody can read. On Windows it is empty, and a part of nothing
// can be read in Chromium. Elsewhere it has the size of its list of names.
test.each([0, 4096])('a dropped folder of %d bytes cannot be used', async (size) => {
  const failing = () => Promise.reject(new Error('NotFound'));
  const part = size === 0 ? () => Promise.resolve(new ArrayBuffer(0)) : failing;
  const folder = { type: '', size, arrayBuffer: failing, slice: () => ({ arrayBuffer: part }) };
  await expect(mustBeFile(folder as unknown as File)).rejects.toThrow('unsupported-file');
});

test('files without a type can be used, also empty ones', async () => {
  await expect(mustBeFile(new File(['x'], 'a.bin'))).resolves.toBeUndefined();
  await expect(mustBeFile(new File([], 'empty'))).resolves.toBeUndefined();
});

describe('the size of an email', () => {
  test('leaves room for what mail adds', () => {
    expect(emailOf({ email: 'off', megabytes: 15 })).toBeUndefined();
    expect(emailOf({ email: 'mb25', megabytes: 15 })).toEqual({
      limit: 25_000_000,
      room: 18_248_175,
    });
    expect(emailOf({ email: 'other', megabytes: 15 })?.limit).toBe(15_000_000);
  });

  test('is shared by size, and what one file cannot give the others do', () => {
    const of = (...files: readonly [size: number, least: number][]) =>
      shares(
        files.map(([size, least]) => ({ size, least })),
        200,
      );
    expect(of([300, 0], [100, 0])).toEqual([150, 50]);
    expect(of([300, 180], [100, 0])).toEqual([180, 20]);
    expect(of([300, 180], [100, 20])).toEqual([180, 20]);
    expect(of([10, 5])).toEqual([10]);
  });
});

describe('a picture without its notes', () => {
  const bytesOf = async (blob: Blob | undefined) =>
    new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer(0));

  test('keeps its pixels and how it is held, and nothing else', async () => {
    const photo = photoJpeg({ orientation: 6, place: 'GPS 25.28 51.53' });
    const clean = await bytesOf(await withoutNotes(new Blob([photo])));
    expect(Buffer.from(clean).includes('GPS 25.28')).toBe(false);
    const [before, after] = [cleanJpeg(photo), cleanJpeg(clean)];
    expect(after?.orientation).toBe(6);
    expect(after?.bytes).toEqual(before?.bytes);
  });

  test('also a PNG, whose other parts stay', async () => {
    const png = fieldsPng(false);
    const clean = await bytesOf(await withoutNotes(new Blob([png])));
    expect(clean.length).toBeLessThan(png.length);
    const text = Buffer.from(clean).toString('latin1');
    for (const part of ['IHDR', 'IDAT', 'IEND']) expect(text).toContain(part);
    expect(text).not.toMatch(/tEXt|iTXt|eXIf/);
  });

  test('is not there for kinds that cannot be done', async () => {
    expect(await withoutNotes(new Blob(['GIF89a and more']))).toBeUndefined();
    expect(await withoutNotes(new Blob(['no picture']))).toBeUndefined();
  });
});

describe('the worker for ZIP files', () => {
  const files = [
    { name: 'a.txt', file: new Blob(['hello']) },
    { name: 'a.txt', file: new Blob(['world']) },
  ];
  const nothing = () => undefined;
  const packed = async (password?: string) => {
    const lock = password === undefined ? undefined : ({ kind: 'strong', text: password } as const);
    const answer = await answerZip({ pack: files, password: lock }, nothing);
    if (!('packed' in answer)) throw new Error('Nothing was packed');
    return answer.packed;
  };

  test('says that a ZIP is right only if every file in it is the one that was chosen', async () => {
    const zip = await packed('sesame');
    const check = (of: typeof files, password: string | undefined) =>
      answerZip({ check: zip, files: of, password }, nothing);
    expect(await check(files, 'sesame')).toEqual({ isRight: true });
    expect(await check(files.toReversed(), 'sesame')).toEqual({ isRight: false });
    expect(await check(files.slice(1), 'sesame')).toEqual({ isRight: false });
    expect(await check(files, undefined)).toEqual({ isRight: false });
  });

  test.each(['strong', 'weak'] as const)(
    'hides the names in a ZIP inside, and opens both again: %s',
    async (kind) => {
      const lock = { kind, text: 'sesame' };
      const asked = { password: lock, inner: 'inside.zip' };
      const answer = await answerZip({ pack: files, ...asked }, nothing);
      if (!('packed' in answer)) throw new Error('Nothing was packed');
      const { packed: zip, sizes } = answer;
      // What anyone can read without the password: one name that says nothing, and no day.
      const seen = Buffer.from(await zip.arrayBuffer()).toString('latin1');
      expect(seen).not.toContain('a.txt');
      expect(await readZip(zip)).toMatchObject([{ size: expect.any(Number) as number }]);
      expect(sizes).toHaveLength(2);

      const check = (change: object) =>
        answerZip(
          { check: zip, files, password: 'sesame', inner: 'inside.zip', ...change },
          nothing,
        );
      expect(await check({})).toEqual({ isRight: true });
      expect(await check({ files: files.toReversed() })).toEqual({ isRight: false });
      expect(await check({ inner: 'other.zip' })).toEqual({ isRight: false });
      expect(await check({ inner: undefined })).toEqual({ isRight: false });
      expect(await check({ password: 'other' })).not.toEqual({ isRight: true });
    },
  );

  test('lists without a password, and takes out what it can', async () => {
    const zip = await packed('sesame');
    const list = await answerZip({ list: zip, password: undefined }, nothing);
    expect(list).toMatchObject({ isLocked: true, opens: false });
    if (!('entries' in list)) return;
    const [first, second] = list.entries;
    if (first === undefined || second === undefined) throw new Error('Files are missing');
    const out = await answerZip(
      { takeOut: zip, entries: [first, second], password: 'sesame', limit: 7 },
      nothing,
    );
    expect(out).toMatchObject({ out: [{ index: 0 }, { index: 1, problem: 'limit' }] });
  });
});
