import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import { officePdf, widthOf, type OfficePage } from '../../../../fixtures/office.ts';
import { PdfLines } from './pdf-lines.ts';

const opened = (bytes: Uint8Array) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
};
const numberOf = (lines: PdfLines, page: number, text: string) => {
  const found = lines.linesOn(page).lines.find((one) => one.text === text);
  if (found === undefined) throw new Error(`There is no line "${text}"`);
  return found.line;
};
/** Changes lines, saves the file and opens it again. */
function changed(bytes: Uint8Array, wishes: readonly (readonly [number, string, string])[]) {
  const lines = new PdfLines(mupdf, opened(bytes));
  const changes = wishes.map(([page, from, text]) => ({
    page,
    line: numberOf(lines, page, from),
    text,
  }));
  for (const change of changes) expect(lines.tryLine(change, changes)).toEqual({ outcome: 'fits' });
  const copy = opened(bytes);
  lines.change(copy, changes);
  const saved = copy.saveToBuffer('garbage').asUint8Array().slice();
  return { lines, changes, saved, after: opened(saved) };
}
const textOn = (document: mupdf.PDFDocument, page: number) =>
  document.loadPage(page).toStructuredText('').asText();
/** Where the letters of a line begin and end, as the engine reads them. */
function placeOf(document: mupdf.PDFDocument, page: number, text: string) {
  const found = new PdfLines(mupdf, document).linesOn(page).lines.find((one) => one.text === text);
  if (found === undefined) throw new Error(`There is no line "${text}"`);
  return { left: found.box.x * 595, right: (found.box.x + found.box.width) * 595 };
}
const tried = (page: OfficePage | Uint8Array, from: string, text: string) => {
  const bytes = page instanceof Uint8Array ? page : officePdf([page], 'writer');
  const lines = new PdfLines(mupdf, opened(bytes));
  return lines.tryLine({ page: 0, line: numberOf(lines, 0, from), text });
};

describe.each(['word', 'writer'] as const)('a changed line in the style "%s"', (style) => {
  const file = linesPdf(style);
  it('says the new words and no longer the old ones', () => {
    const { after } = changed(file, [[linePages.letter, '27 Mill Road', '84 Mill Road']]);
    expect(textOn(after, 0)).toContain('84 Mill Road');
    expect(textOn(after, 0)).not.toContain('27 Mill Road');
  });
  it('keeps its end where it is in a column of figures', () => {
    const { after } = changed(file, [[linePages.invoice, '192.00', '1192.00']]);
    const { left, right } = placeOf(after, 1, '1192.00');
    expect(right).toBeCloseTo(515, 0);
    expect(right - left).toBeCloseTo(widthOf('1192.00'), 0);
  });
  it('keeps both ends in a block with even edges', () => {
    const line =
      'Thank you for your letter about the school trip. We are pleased to tell you that there is';
    const to = line.replace('school trip', 'school trips');
    const { after } = changed(file, [[linePages.even, line, to]]);
    expect(placeOf(after, linePages.even, to).right).toBeCloseTo(524, 0);
  });
  it('takes the rule under a word and the link on it along', () => {
    const { after } = changed(file, [
      [
        linePages.linked,
        'The opening times are on our website and at the door.',
        'The new opening times are on our website and at the door.',
      ],
    ]);
    const by = widthOf('new ');
    const [link] = after.loadPage(linePages.linked).getLinks();
    expect(link?.getBounds()[0]).toBeCloseTo(71 + widthOf('The opening times are ') + by, 0);
    const content = Buffer.from(
      after.findPage(linePages.linked).get('Contents').readStream().asUint8Array(),
    ).toString('latin1');
    const [, x = '', width = ''] = /([\d.]+) 698 ([\d.]+) 0?\.6 re/.exec(content) ?? [];
    expect(Number(x)).toBeCloseTo(71 + widthOf('The opening times are ') + by, 0);
    expect(Number(width)).toBeCloseTo(widthOf('on our website'), 0);
  });
  it('is right on a page that is turned, and on one that is cropped', () => {
    const { after } = changed(file, [
      [linePages.turned, 'The page is turned in the file', 'The page is not turned in the file'],
      [linePages.cropped, 'Only a part of the page is seen', 'Only a part of it is seen'],
    ]);
    expect(textOn(after, linePages.turned)).toContain('is not turned');
    expect(textOn(after, linePages.cropped)).toContain('part of it is');
  });
  it('can be one of several on a page, and empty', () => {
    const { after } = changed(file, [
      [linePages.letter, '12 March 2026', '16 March 2026'],
      [linePages.letter, 'Dear Mr and Mrs Harper,', 'Dear Mrs Harper,'],
      [linePages.letter, 'Bristol BS3 4QT', ''],
    ]);
    const text = textOn(after, 0);
    expect(text).toContain('16 March 2026');
    expect(text).toContain('Dear Mrs Harper,');
    expect(text).not.toContain('BS3 4QT');
  });
});

describe('a line that cannot be changed as wished', () => {
  it('names the letters that its font lacks, each once', () => {
    expect(
      tried({ runs: [{ text: 'A short line', x: 70, y: 700 }] }, 'A short line', 'A quick quiz'),
    ).toEqual({
      outcome: 'missing',
      letters: ['q', 'u', 'c', 'k', 'z'],
    });
  });
  it('says how many letters have room', () => {
    const page = {
      runs: [
        { text: 'Name', x: 70, y: 700 },
        { text: 'Name', x: 130, y: 700 },
      ],
    };
    const found = tried(page, 'Name', 'NameNameName');
    expect(found.outcome).toBe('too-long');
    expect(found.outcome === 'too-long' && found.fitting).toBeGreaterThanOrEqual(4);
    expect(found.outcome === 'too-long' && found.fitting).toBeLessThan(8);
  });
  it('stops at the rule of a table', () => {
    const page = { runs: [{ text: 'Name', x: 70, y: 700 }], drawing: '110 680 0.5 40 re f' };
    expect(tried(page, 'Name', 'NameName').outcome).toBe('too-long');
  });
  it('stops at a field, which shows nothing while it is empty', () => {
    const lines = new PdfLines(mupdf, opened(linesPdf()));
    const page = linePages.fields;
    const line = numberOf(lines, page, 'Name of the child');
    expect(lines.tryLine({ page, line, text: 'Name of the child' }).outcome).toBe('fits');
    const text = 'Name of the youngest child';
    expect(lines.tryLine({ page, line, text }).outcome).toBe('too-long');
  });
  it('takes the apostrophe that the font has', () => {
    const page = { runs: [{ text: 'the school’s house', x: 70, y: 700 }] };
    expect(tried(page, 'the school’s house', "the house's school").outcome).toBe('fits');
  });
});

it('draws the line as the saved file will show it, and leaves the open file as it was', () => {
  const document = opened(linesPdf());
  const lines = new PdfLines(mupdf, document);
  const before = document.loadPage(0).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB);
  const change = { page: 0, line: numberOf(lines, 0, '27 Mill Road'), text: '84 Mill Road' };
  const [picture] = lines.drawLines(0, [change], 2);
  expect(picture?.png.size).toBeGreaterThan(100);
  expect(textOn(document, 0)).toContain('27 Mill Road');
  const again = document.loadPage(0).toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB);
  expect(Buffer.compare(Buffer.from(before.getPixels()), Buffer.from(again.getPixels()))).toBe(0);
});

describe('the finished file', () => {
  const wish = [[linePages.letter, '27 Mill Road', '84 Mill Road']] as const;
  it('is as promised, also when its pages stand in another order', () => {
    const { lines, changes, after } = changed(linesPdf(), wish);
    expect(lines.isAsPromised(after, [{ page: 0, from: 0, changes }])).toBe(true);
    after.rearrangePages([1, 0]);
    expect(lines.isAsPromised(after, [{ page: 1, from: 0, changes }])).toBe(true);
  });
  it('is refused if it still has the old line', () => {
    const { lines, changes } = changed(linesPdf(), wish);
    expect(lines.isAsPromised(opened(linesPdf()), [{ page: 0, from: 0, changes }])).toBe(false);
  });
});
