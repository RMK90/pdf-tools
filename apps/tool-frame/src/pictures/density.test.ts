import { expect, test } from 'vitest';
import { fieldsPng, photoJpeg } from '../../../../fixtures/pictures.ts';
import { withDensity } from './density.ts';

test('a JPG that says nothing about it gets its density in front', () => {
  const plain = photoJpeg({});
  const after = withDensity(plain, 300);
  const view = new DataView(after.buffer, after.byteOffset);
  // Dots per inch, 300 both ways, in the first part of the file.
  expect(view.getUint32(0)).toBe(0xffd8ffe0);
  expect(new TextDecoder().decode(after.subarray(6, 11))).toBe('JFIF\0');
  expect([after[13], view.getUint16(14), view.getUint16(16)]).toEqual([1, 300, 300]);
});

test('a JPG that has one gets the new one in its place', () => {
  const once = withDensity(photoJpeg({}), 72);
  const twice = withDensity(once, 300);
  expect(twice.length).toBe(once.length);
  expect(new DataView(twice.buffer, twice.byteOffset).getUint16(14)).toBe(300);
});

test('a PNG gets it before its picture, with a right checksum', () => {
  const plain = fieldsPng(true);
  const after = withDensity(plain, 300);
  expect(after.length).toBe(plain.length + 21);
  const view = new DataView(after.buffer, after.byteOffset);
  expect(new TextDecoder().decode(after.subarray(37, 41))).toBe('pHYs');
  // Dots per metre.
  expect([view.getUint32(41), view.getUint32(45), after[49]]).toEqual([11811, 11811, 1]);
  expect(view.getUint32(50)).toBe(0x78a53f76);
});
