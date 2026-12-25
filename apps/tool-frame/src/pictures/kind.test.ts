import { expect, test } from 'vitest';
import {
  animatedGif,
  fieldsAvif,
  fieldsBmp,
  fieldsPng,
  fieldsWebp,
  heicStub,
  photoJpeg,
} from '../../../../fixtures/pictures.ts';
import { pictureKind } from './kind.ts';

test.each([
  ['jpeg', photoJpeg({ orientation: 6 })],
  ['png', fieldsPng(true)],
  ['gif', animatedGif()],
  ['bmp', fieldsBmp()],
  ['webp-exact', fieldsWebp()],
  ['heic', heicStub()],
  ['avif', fieldsAvif()],
])('knows %s by its content', (kind, bytes) => {
  expect(pictureKind(bytes)).toBe(kind);
});

test('a WebP that is not exact counts as a photograph', () => {
  const bytes = Buffer.from('RIFF\0\0\0\0WEBPVP8 \0\0\0\0', 'latin1');
  expect(pictureKind(new Uint8Array(bytes))).toBe('webp-photo');
});

test('nothing else is a picture, whatever its name says', () => {
  for (const text of ['%PDF-1.7', '<svg xmlns="http://www.w3.org/2000/svg"/>', '', 'BM']) {
    expect(pictureKind(new TextEncoder().encode(text))).toBeUndefined();
  }
});
