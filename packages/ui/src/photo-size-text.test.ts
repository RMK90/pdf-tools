import { expect, test } from 'vitest';
import { idPhotoWords } from '@pdf-tools/i18n';
import { measureText } from './photo-size-text.ts';

const size = { unit: 'mm', width: 35, height: 45 } as const;

test('a size reads from left to right in Arabic too, and keeps its unit', () => {
  const text = measureText('ar', idPhotoWords.ar.tool, size);
  expect(text).toContain('\u206635\u00A0×\u00A045\u2069');
  expect(text).toContain('مم');
});

test('centimetres have the comma or the point of the language', () => {
  expect(measureText('de', idPhotoWords.de.tool, size, true)).toContain('3,5\u00A0×\u00A04,5');
  expect(measureText('en', idPhotoWords.en.tool, size, true)).toContain('3.5\u00A0×\u00A04.5');
});
