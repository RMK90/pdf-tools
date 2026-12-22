import { unzipSync } from 'fflate';
import { expect, test } from 'vitest';
import { zipFiles } from './archive.ts';

const text = (value: string) => new TextEncoder().encode(value);
const unpack = async (archive: Blob) => unzipSync(new Uint8Array(await archive.arrayBuffer()));

test('puts each file in the archive under its own name, as it was', async () => {
  const archive = zipFiles([
    { name: 'report-pages-1-2.pdf', bytes: text('%PDF-one') },
    { name: 'تقرير-pages-3.pdf', bytes: text('%PDF-two') },
  ]);
  expect(archive.type).toBe('application/zip');
  const unpacked = await unpack(archive);
  expect(Object.keys(unpacked)).toEqual(['report-pages-1-2.pdf', 'تقرير-pages-3.pdf']);
  expect(new TextDecoder().decode(unpacked['تقرير-pages-3.pdf'])).toBe('%PDF-two');
});

test('two files of the same name both arrive', async () => {
  const names = ['a.pdf', 'a.pdf', 'a (2).pdf'];
  const unpacked = await unpack(zipFiles(names.map((name) => ({ name, bytes: text(name) }))));
  expect(Object.keys(unpacked)).toEqual(['a.pdf', 'a (2).pdf', 'a (2) (2).pdf']);
});
