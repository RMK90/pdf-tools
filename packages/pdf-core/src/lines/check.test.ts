import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { officePdf } from '../../../../fixtures/office.ts';
import { isSameLook, lookOf } from './check.ts';

const pageWith = (...texts: string[]) => {
  const runs = texts.map((text, nth) => ({ text, x: 80, y: 700 - nth * 100 }));
  const document = mupdf.Document.openDocument(officePdf([{ runs }], 'writer'), 'application/pdf');
  const pdf = document.asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf.loadPage(0);
};
/** The first line, in shares of a page of 842 points. */
const line = { x: 0, y: 0.1, width: 1, height: 0.1 };

describe('how a page looks before and after a change', () => {
  it('is the same but for the line', () => {
    const [before, after] = [pageWith('Monday', 'at nine'), pageWith('Friday', 'at nine')];
    expect(isSameLook(lookOf(mupdf, before), lookOf(mupdf, after), [line])).toBe(true);
    expect(isSameLook(lookOf(mupdf, before), lookOf(mupdf, after), [])).toBe(false);
  });
  it('is another one when something changed beside the line', () => {
    const [before, after] = [pageWith('Monday', 'at nine'), pageWith('Friday', 'at one')];
    expect(isSameLook(lookOf(mupdf, before), lookOf(mupdf, after), [line])).toBe(false);
  });
  it('is kept as it was when the page is written and drawn again', () => {
    const page = pageWith('Monday');
    const before = lookOf(mupdf, page);
    const again = pageWith('Monday', 'More');
    lookOf(mupdf, again);
    expect(isSameLook(before, lookOf(mupdf, page), [])).toBe(true);
  });
});
