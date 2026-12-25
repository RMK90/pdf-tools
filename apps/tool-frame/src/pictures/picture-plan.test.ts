import { expect, test } from 'vitest';
import { outputOf } from './picture-plan.ts';

test('converting to the format that a picture has already leaves the file as it is', () => {
  expect(outputOf('jpeg', { type: 'convert', format: 'jpg' })).toEqual({ keeps: 'jpg' });
  expect(outputOf('png', { type: 'convert', format: 'png' })).toEqual({ keeps: 'png' });
  expect(outputOf('webp-photo', { type: 'convert', format: 'webp' })).toEqual({ keeps: 'webp' });
});

test('converting is done at a quality that cannot be told from the original', () => {
  expect(outputOf('png', { type: 'convert', format: 'jpg' })).toEqual({
    format: 'jpg',
    quality: 0.92,
  });
  expect(outputOf('jpeg', { type: 'convert', format: 'png' })).toEqual({ format: 'png' });
});

test('compressing keeps JPG, PNG and WebP what they are, and makes JPG of anything else', () => {
  const work = { type: 'compress', quality: 'medium' } as const;
  expect(outputOf('jpeg', work)).toMatchObject({ format: 'jpg' });
  expect(outputOf('webp-exact', work)).toMatchObject({ format: 'webp' });
  expect(outputOf('png', work)).toMatchObject({ format: 'png', colours: 128 });
  for (const kind of ['heic', 'avif', 'bmp', 'gif'] as const)
    expect(outputOf(kind, work)).toMatchObject({ format: 'jpg' });
});

test('a lower quality is lower in every format', () => {
  const [high, medium, low] = (['high', 'medium', 'low'] as const).map((quality) => ({
    jpg: outputOf('jpeg', { type: 'compress', quality }),
    png: outputOf('png', { type: 'compress', quality }),
  }));
  const numbers = [high, medium, low].map((one) => [
    'quality' in (one?.jpg ?? {}) ? (one?.jpg as { quality: number }).quality : 0,
    'colours' in (one?.png ?? {}) ? (one?.png as { colours: number }).colours : 0,
  ]);
  expect(numbers).toEqual(numbers.toSorted((one, other) => (other[0] ?? 0) - (one[0] ?? 0)));
  expect(new Set(numbers.map(([, colours]) => colours)).size).toBe(3);
});

test('a crop keeps the kind of picture, and is a PNG where something must be see-through', () => {
  const crop = {
    type: 'crop',
    box: { x: 0, y: 0, width: 9, height: 9 },
    isRound: false,
  } as const;
  expect(outputOf('jpeg', crop)).toEqual({ format: 'jpg', quality: 0.92 });
  expect(outputOf('heic', crop)).toMatchObject({ format: 'jpg' });
  expect(outputOf('webp-exact', crop)).toEqual({ format: 'png' });
  expect(outputOf('png', { ...crop, format: 'jpg' })).toMatchObject({ format: 'jpg' });
  expect(outputOf('jpeg', { ...crop, format: 'jpg', isRound: true })).toEqual({ format: 'png' });
});
