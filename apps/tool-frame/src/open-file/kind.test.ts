import { expect, test } from 'vitest';
import { kindOf, pagesToLookAt, withType } from './kind.ts';

const file = (name: string, type = '') => ({ name, type, size: 1 });
const pdf = file('a.pdf', 'application/pdf');
const jpg = file('a.jpg', 'image/jpeg');

test('a PDF has to be looked into, and everything else is known by its name', () => {
  expect(kindOf([pdf])).toEqual({ type: 'pdf' });
  // Windows does not know every type.
  expect(kindOf([file('SCAN.PDF')])).toEqual({ type: 'pdf' });
  const kinds = [[pdf, pdf], [jpg], [jpg, file('b.png', 'image/png')], [file('a.zip')]].map(kindOf);
  expect(kinds.map((seen) => seen.type === 'known' && seen.kind)).toEqual([
    'pdfs',
    'image',
    'images',
    'archive',
  ]);
});

test('files of several kinds, and those that no tool reads, are others', () => {
  const others = [
    [pdf, jpg],
    [file('a.zip'), file('b.zip')],
    [file('a.mp3', 'audio/mpeg')],
    [file('a')],
  ];
  for (const files of others) expect(kindOf(files)).toEqual({ type: 'known', kind: 'other' });
});

test('a long file is looked at from its first page to its last', () => {
  expect(pagesToLookAt(0)).toEqual([]);
  expect(pagesToLookAt(3)).toEqual([0, 1, 2]);
  expect(pagesToLookAt(2000)).toEqual([0, 400, 800, 1199, 1599, 1999]);
});

test('a file without an ending is a PDF when it begins like one', async () => {
  const found = await withType(new File(['\n%PDF-1.7 ...'], 'attachment'));
  expect([found.name, found.type]).toEqual(['attachment', 'application/pdf']);
  const text = new File(['Hello'], 'attachment');
  expect(await withType(text)).toBe(text);
});
