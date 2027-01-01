import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { supplyLetter, supplyLetterPdf } from './supply-letter.ts';

const open = (bytes: Uint8Array) =>
  mupdf.Document.openDocument(bytes, 'application/pdf').asPDF() as mupdf.PDFDocument;

test('the letter of the design pictures has its words, and as many pages as asked for', () => {
  const pdf = open(supplyLetterPdf({ pages: 3 }));
  expect(pdf.countPages()).toBe(3);
  const words = pdf.loadPage(0).toStructuredText('').asText();
  for (const one of [
    supplyLetter.company,
    supplyLetter.address,
    ...supplyLetter.body.flat(),
    ...supplyLetter.rows.flat(),
    ...supplyLetter.lines,
  ])
    expect(words).toContain(one);
  expect(pdf.loadPage(2).toStructuredText('').asText()).toContain('Terms of supply, part 2');
});

test('its marks are a note with its author and a stamp on the second page', () => {
  const pdf = open(supplyLetterPdf({ hasMarks: true }));
  const [note] = pdf.loadPage(0).getAnnotations();
  const [stamp] = pdf.loadPage(1).getAnnotations();
  expect([note?.getType(), note?.getAuthor(), note?.getContents()]).toEqual([
    'Text',
    supplyLetter.note.author,
    supplyLetter.note.says,
  ]);
  expect([stamp?.getType(), stamp?.getContents()]).toEqual(['Stamp', supplyLetter.stamp]);
});
