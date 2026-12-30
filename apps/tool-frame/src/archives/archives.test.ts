import { describe, expect, test } from 'vitest';
import { emailOf } from './email.ts';
import { shares } from './fit.ts';
import { withoutNotes } from './picture-notes.ts';
import { fieldsPng, photoJpeg } from '../../../../fixtures/pictures.ts';
import { makeZip } from '../../../../fixtures/zips.ts';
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
    const answer = await answerZip({ pack: files, password }, nothing);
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

  test('hides the names in a ZIP inside, and opens both again', async () => {
    const asked = { password: 'sesame', inner: 'inside.zip' };
    const answer = await answerZip({ pack: files, ...asked }, nothing);
    if (!('packed' in answer)) throw new Error('Nothing was packed');
    const { packed: zip, sizes } = answer;
    // What anyone can read without the password: one name that says nothing, and no day.
    const seen = Buffer.from(await zip.arrayBuffer()).toString('latin1');
    expect(seen).not.toContain('a.txt');
    expect(await readZip(zip)).toMatchObject([{ size: expect.any(Number) as number }]);
    expect(sizes).toHaveLength(2);

    const check = (change: object) =>
      answerZip({ check: zip, files, ...asked, ...change }, nothing);
    expect(await check({})).toEqual({ isRight: true });
    expect(await check({ files: files.toReversed() })).toEqual({ isRight: false });
    expect(await check({ inner: 'other.zip' })).toEqual({ isRight: false });
    expect(await check({ inner: undefined })).toEqual({ isRight: false });
    expect(await check({ password: 'other' })).not.toEqual({ isRight: true });
  });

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

describe('a ZIP in a locked ZIP', () => {
  const password = 'sesame';
  const nothing = () => undefined;
  const textsOf = (out: readonly { readonly file?: Blob }[]) =>
    Promise.all(out.map(async ({ file }) => file?.text()));
  /** What comes out of a locked ZIP that holds only this one, as a person sees it. */
  const open = async (inner: Uint8Array, { limit = 1_000_000, most = 1000 } = {}) => {
    const zip = new Blob([makeZip([{ name: 'inside.zip', content: inner, password }]).slice()]);
    const entries = await readZip(zip);
    const asked = { takeOut: zip, entries, password, limit, mostInside: most };
    const answer = await answerZip(asked, nothing);
    if (!('out' in answer)) throw new Error('Nothing was asked');
    // Whatever becomes of it, the ZIP inside is there to be saved.
    if (inner.length <= limit) expect(answer.out[0]?.file?.size).toBe(inner.length);
    return answer.inside;
  };

  test('is opened, too', async () => {
    const inside = await open(
      makeZip([
        { name: 'folder/', content: '' },
        { name: 'folder/a.txt', content: 'one' },
        { name: 'b.txt', content: 'two' },
      ]),
    );
    expect(inside).toMatchObject({ became: 'opened', count: 2 });
    expect(await textsOf(inside?.out ?? [])).toEqual(['one', 'two']);
  });

  test('is opened once: a ZIP in it is a file like any other', async () => {
    const third = makeZip([{ name: 'deep.txt', content: 'deep' }]);
    const inside = await open(makeZip([{ name: 'third.zip', content: third }]));
    expect(inside).toMatchObject({ became: 'opened', count: 1 });
    expect(inside?.out[0]?.file?.size).toBe(third.length);
  });

  test('stays closed when it is damaged, no ZIP, or has a password itself', async () => {
    const good = makeZip([{ name: 'a.txt', content: 'one' }]);
    expect(await open(good.slice(0, -9))).toMatchObject({ became: 'damaged', out: [] });
    expect(await open(Buffer.from('no ZIP at all, whatever its name'))).toMatchObject({
      became: 'damaged',
    });
    // The password of the ZIP around it is not tried on it.
    const locked = makeZip([
      { name: 'a.txt', content: 'one' },
      { name: 'b.txt', content: 'two', password },
    ]);
    expect(await open(locked)).toMatchObject({ became: 'locked', out: [] });
  });

  test('has every limit of the one around it', async () => {
    const inside = await open(
      makeZip([
        { name: 'good.txt', content: 'good' },
        { name: 'bomb.txt', content: new Uint8Array(500_000), saysSize: 100 },
        { name: 'shared.txt', content: 'shared' },
        { name: 'shared too.txt', content: 'shared', sharesPlace: true },
        { name: 'rare.txt', content: 'rare', saysMethod: 14 },
      ]),
    );
    expect(inside?.out.map(({ problem }) => problem)).toEqual([
      undefined,
      'larger',
      'overlaps',
      'overlaps',
      'unsupported',
    ]);
    const none = await open(makeZip([{ name: 'bomb.txt', content: hello(5000), saysSize: 9 }]));
    expect(none).toMatchObject({ became: 'nothing', out: [{ problem: 'larger' }] });
    expect(await open(makeZip([]))).toMatchObject({ became: 'nothing', out: [] });
  });

  test('counts for what may come out in all, and only the first files come out', async () => {
    const files = ['a', 'b', 'c'].map((name) => ({ name, content: hello(1000) }));
    const inner = makeZip(files);
    const inside = await open(inner, { limit: inner.length + 2500 });
    expect(inside?.out.map(({ problem }) => problem)).toEqual([undefined, undefined, 'limit']);
    const first = await open(inner, { most: 2 });
    expect(first).toMatchObject({ became: 'opened', count: 3 });
    expect(first?.out).toHaveLength(2);
  });

  test('is not looked into when nobody asks', async () => {
    const zip = makeZip([{ name: 'a.zip', content: makeZip([{ name: 'a', content: 'x' }]) }]);
    const blob = new Blob([zip.slice()]);
    const asked = { takeOut: blob, entries: await readZip(blob), password: undefined, limit: 9999 };
    expect(await answerZip(asked, nothing)).not.toHaveProperty('inside');
  });
});

const hello = (length: number) => 'hello '.repeat(length).slice(0, length);
