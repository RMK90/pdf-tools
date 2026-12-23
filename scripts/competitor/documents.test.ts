import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { documents, truthOf } from './documents.ts';
import { drawDocument } from './draw.ts';

const count = (isWanted: (document: (typeof documents)[number]) => boolean) =>
  documents.filter(isWanted).length;

test('there are 20 files of the kinds that docs/TEST_LIBRARY.md asks for', () => {
  expect(new Set(documents.map(({ id }) => id)).size).toBe(20);
  expect(count(({ kind }) => kind === 'ar-digital')).toBe(8);
  expect(count(({ kind }) => kind === 'ar-scanned')).toBe(6);
  expect(count(({ kind }) => kind === 'mixed')).toBe(3);
  expect(count(({ kind }) => kind === 'table')).toBe(3);
});

test('the quick round has one digital, two scanned and one mixed file', () => {
  const quick = documents.filter(({ isQuick }) => isQuick).map(({ kind }) => kind);
  expect(quick.sort()).toEqual(['ar-digital', 'ar-scanned', 'ar-scanned', 'mixed']);
});

test('together they cover what goes wrong with Arabic', () => {
  const all = documents.map(truthOf).join('\n');
  for (const part of [/\p{Mn}{2}/u, /[0-9]/, /[٠-٩]/, /[؟؛«(]/, /لا/, /لأ/, /لإ/, /[A-Za-z]/]) {
    expect(all).toMatch(part);
  }
  expect(documents.some(({ blocks }) => blocks.some(({ type }) => type === 'columns'))).toBe(true);
});

test.each(documents)('$id is one page, with real text only if it is digital', (document) => {
  const bytes = drawDocument(document);
  const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
  const text = page.toStructuredText('').asText().trim();
  if (document.kind === 'ar-scanned') expect(text).toBe('');
  else expect(text.length).toBeGreaterThan(100);
  // The same file for everyone, so that rounds can be compared.
  expect(Buffer.compare(bytes, drawDocument(document))).toBe(0);
});
