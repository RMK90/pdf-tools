import { describe, expect, test } from 'vitest';
import { photoJpeg } from '../../../../fixtures/pictures.ts';
import { cleanJpeg } from './jpeg.ts';

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');

describe('cleanJpeg', () => {
  test('takes out what a camera wrote, and keeps the picture byte for byte', () => {
    const written = photoJpeg({ orientation: 1, place: 'SECRET-PLACE', trailer: 'SECRET-VIDEO' });
    expect(text(written)).toContain('SECRET-PLACE');
    const { bytes, orientation } = cleanJpeg(written) ?? {};
    expect(orientation).toBe(1);
    expect(text(bytes ?? new Uint8Array())).not.toContain('SECRET');
    expect(bytes).toEqual(photoJpeg({}));
  });

  test.each([1, 2, 3, 4, 5, 6, 7, 8])('reads orientation %i in both byte orders', (orientation) => {
    for (const littleEndian of [true, false]) {
      expect(cleanJpeg(photoJpeg({ orientation, littleEndian }))?.orientation).toBe(orientation);
    }
  });

  test('is upright without a usable orientation', () => {
    expect(cleanJpeg(photoJpeg({}))?.orientation).toBe(1);
    expect(cleanJpeg(photoJpeg({ orientation: 77 }))?.orientation).toBe(1);
  });

  test('gives nothing for a file that is no JPEG, or ends too soon', () => {
    expect(cleanJpeg(new Uint8Array([1, 2, 3, 4]))).toBeUndefined();
    expect(cleanJpeg(photoJpeg({}).slice(0, 40))).toBeUndefined();
  });
});
