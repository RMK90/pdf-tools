import { describe, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { normaliseInfo, snapshotPdf } from './snapshot.ts';

const snapshot = (name: string) => {
  const { make, password } = fixture(name);
  return snapshotPdf(make(), password);
};

test('pages: boxes, rotation, label and text', () => {
  const { pages } = snapshot('geometry');
  expect(pages).toHaveLength(8);
  expect(pages[3]).toMatchObject({ mediaBox: [0, 0, 595, 842], rotation: 90 });
  expect(pages[6]).toMatchObject({ cropBox: [40, 540, 240, 840], rotation: 0, text: 'Cropped' });
  expect(pages[7]?.mediaBox).toEqual([-100, -200, 200, 200]);
  expect(snapshot('structure').pages.map(({ label }) => label)).toEqual(['i', 'ii', '1', '2']);
});

test('a page without a crop box reports its media box', () => {
  expect(snapshot('geometry').pages[0]?.cropBox).toEqual([0, 0, 595, 842]);
});

test('bookmarks as a tree of titles and page numbers', () => {
  expect(snapshot('structure').outline).toEqual([
    {
      title: 'Chapter 1',
      page: 1,
      children: [
        {
          title: 'Section 1.1',
          page: 2,
          children: [{ title: 'Detail 1.1.1', page: 3, children: [] }],
        },
      ],
    },
    { title: 'الفصل الثاني', page: 4, children: [] },
  ]);
});

test('links and annotations are counted by type', () => {
  const [first, second] = snapshot('structure').pages;
  expect(first?.links).toEqual({ internal: 2, external: 1 });
  expect(second?.links).toEqual({ internal: 0, external: 0 });
  expect(second?.annotations).toEqual({ FreeText: 1, Highlight: 1, Ink: 1, Square: 1, Text: 1 });
});

test('form fields with name and type, one entry per field', () => {
  expect(snapshot('forms').fields).toEqual([
    { name: 'name', type: 'text' },
    { name: 'الاسم', type: 'text' },
    { name: 'agree', type: 'checkbox' },
    { name: 'size', type: 'radio' },
    { name: 'country', type: 'combobox' },
    { name: 'colours', type: 'listbox' },
    { name: 'signature', type: 'signature' },
  ]);
  expect(snapshot('forms').pages[0]?.widgets).toBe(8);
});

test('attachments and encryption', () => {
  expect(snapshot('structure').attachments).toEqual(['notes.txt']);
  expect(snapshot('structure').encryption).toBeNull();
  expect(snapshot('encrypted-aes-256').encryption).toBe('Standard V5 R6 256-bit AES');
});

test('metadata, without what changes from run to run', () => {
  expect(snapshot('structure').metadata).toEqual({
    Author: 'Fixture generator',
    CreationDate: '<date>',
    ModDate: '<date>',
    Producer: '<producer>',
    Title: 'Structure sample',
  });
});

test('the same content gives the same text, whatever order it was written in', () => {
  const [a, b] = [
    { Title: 'T', Author: 'A' },
    { Author: 'A', Title: 'T' },
  ].map(normaliseInfo);
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
});

describe('files that cannot be read', () => {
  test('a wrong password', () => {
    expect(() => snapshotPdf(fixture('encrypted-aes-128').make(), 'wrong')).toThrow(/password/);
  });
});
