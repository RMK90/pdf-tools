import { deflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { pngChunk } from '../../../../fixtures/images.ts';
import { fieldsAvif, fieldsPng, photoJpeg } from '../../../../fixtures/pictures.ts';
import { p3Profile, spaceOf } from './profile.ts';

const profile = Buffer.from(p3Profile());
const inJpeg = (body: Buffer) => {
  const jpeg = Buffer.from(photoJpeg({}));
  const block = Buffer.concat([
    Buffer.from([0xff, 0xe2, 0, 0]),
    Buffer.from('ICC_PROFILE\0\u0001\u0001', 'latin1'),
    body,
  ]);
  block.writeUInt16BE(block.length - 2, 2);
  return new Uint8Array(Buffer.concat([jpeg.subarray(0, 2), block, jpeg.subarray(2)]));
};

test('our own profile has its length, and is small', () => {
  expect(profile.readUInt32BE(0)).toBe(profile.length);
  expect(profile.length).toBeLessThan(600);
});

test('the colours of a phone are known by what the file says, in JPG and PNG', async () => {
  expect(await spaceOf(inJpeg(profile))).toBe('display-p3');
  const png = Buffer.from(fieldsPng(false));
  const chunk = pngChunk(
    'iCCP',
    Buffer.concat([Buffer.from('Display P3\0\0', 'latin1'), deflateSync(profile)]),
  );
  const inside = Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]);
  expect(await spaceOf(new Uint8Array(inside))).toBe('display-p3');
});

test('everything else has the usual colours', async () => {
  const other = Buffer.from(profile);
  // Another red.
  other.writeInt32BE(30_000, other.readUInt32BE(other.indexOf('rXYZ', 0, 'latin1') + 4) + 8);
  for (const file of [
    photoJpeg({}),
    fieldsPng(true),
    fieldsAvif(),
    inJpeg(other),
    inJpeg(profile.subarray(0, 140)),
  ])
    expect(await spaceOf(file)).toBe('srgb');
});
