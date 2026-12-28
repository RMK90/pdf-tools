import { describe, expect, test } from 'vitest';
import { fieldsPng, photoJpeg } from '../../../../fixtures/pictures.ts';
import { saysNothing } from './notes.ts';

const look = (bytes: Uint8Array<ArrayBuffer>) => saysNothing(new Blob([bytes]));

/** An EXIF block with one entry. */
function withEntry(tag: number): Uint8Array<ArrayBuffer> {
  const plain = Buffer.from(photoJpeg({}));
  const tiff = Buffer.alloc(26);
  tiff.write('II*', 0, 'latin1');
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(tag, 10);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, body.length + 2]);
  return new Uint8Array(Buffer.concat([plain.subarray(0, 2), head, body, plain.subarray(2)]));
}

describe('what a finished picture says about itself', () => {
  test('nothing, also where a browser noted how it is held or how large it is', async () => {
    expect(await look(photoJpeg({}))).toBe(true);
    expect(await look(photoJpeg({ orientation: 6 }))).toBe(true);
    expect(await look(withEntry(0xa002))).toBe(true);
  });

  test('its camera, its place or its author', async () => {
    expect(await look(withEntry(0x010f))).toBe(false);
    expect(await look(withEntry(0x8825))).toBe(false);
    expect(await look(photoJpeg({ place: 'GPS 25.28 51.53' }))).toBe(false);
    expect(await look(fieldsPng(false))).toBe(false);
  });
});
