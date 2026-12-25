import { expect, test } from 'vitest';
import { resultName } from './names.ts';

test.each([
  ['report.pdf', '-rotated.pdf', 'report-rotated.pdf'],
  ['Report.PDF', '-pages-1-3.pdf', 'Report-pages-1-3.pdf'],
  ['تقرير سنوي.pdf', '-split.zip', 'تقرير سنوي-split.zip'],
  ['no extension', '-rotated.pdf', 'no extension-rotated.pdf'],
  ['photo.JPEG', '.pdf', 'photo.pdf'],
  ['IMG_1.heic', '-resized.jpg', 'IMG_1-resized.jpg'],
  ['picture.jfif', '.jpg', 'picture.jpg'],
  ['photo.avif', '.jpg', 'photo.jpg'],
  ['archive.tar.pdf', '-rotated.pdf', 'archive.tar-rotated.pdf'],
])('%s with %s', (input, suffix, expected) => {
  expect(resultName(input, suffix)).toBe(expected);
});

test('leaves out what would be a folder, a forbidden character or a hidden mark', () => {
  expect(resultName('a/b\\c:d*e?"f<g>h|i.pdf', '-x.pdf')).toBe('a-b-c-d-e--f-g-h-i-x.pdf');
  expect(resultName('\u202Efdp.exe\u0007.pdf', '-x.pdf')).toBe('fdp.exe-x.pdf');
  expect(resultName('  ..hidden.pdf ', '-x.pdf')).toBe('hidden-x.pdf');
});

test('a name with nothing left becomes "document"', () => {
  expect(resultName('.pdf', '-x.pdf')).toBe('document-x.pdf');
  expect(resultName('\u200F', '-x.pdf')).toBe('document-x.pdf');
});

test('a long name is cut, without breaking a letter in two', () => {
  // A family of four people is one letter, made of seven code points.
  const family = '👨‍👩‍👧‍👦';
  expect(resultName(`${family.repeat(100)}.pdf`, '-x.pdf')).toBe(`${family.repeat(80)}-x.pdf`);
});
