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

// The date in a ZIP begins in 1980, and fflate asks for the year where the device is.
test.each(['America/New_York', 'Pacific/Pago_Pago', 'UTC', 'Asia/Amman', 'Pacific/Kiritimati'])(
  'a device in %s gets the same archive as any other',
  async (zone) => {
    const before = process.env.TZ;
    const files = [{ name: 'a.pdf', bytes: text('a') }];
    const usual = new Uint8Array(await zipFiles(files).arrayBuffer());
    try {
      process.env.TZ = zone;
      expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
      expect(new Uint8Array(await zipFiles(files).arrayBuffer())).toEqual(usual);
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  },
);
