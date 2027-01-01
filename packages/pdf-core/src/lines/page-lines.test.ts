import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import { officePdf, widthOf } from '../../../../fixtures/office.ts';
import { Fonts } from './font.ts';
import { linesOf } from './page-lines.ts';

const opened = (bytes: Uint8Array) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
};
const linesOn = (bytes: Uint8Array, page = 0) =>
  linesOf(opened(bytes).findPage(page), new Fonts(mupdf)).lines;
const texts = (bytes: Uint8Array, page = 0) => linesOn(bytes, page).map(({ text }) => text);

describe.each(['word', 'writer'] as const)('the lines of a page in the style "%s"', (style) => {
  const file = linesPdf(style);
  it('are read as they are written', () => {
    expect(texts(file, linePages.letter)).toEqual(
      expect.arrayContaining(['12 March 2026', 'Mr and Mrs Harper', 'Yours sincerely,']),
    );
  });
  it('are one for every cell of a table', () => {
    const lines = texts(file, linePages.invoice);
    for (const cell of ['Cutting the hedge', '6', '32.00', '192.00']) expect(lines).toContain(cell);
  });
  it('hold their words with wide spaces between even edges', () => {
    expect(texts(file, linePages.even)[1]).toBe(
      'Thank you for your letter about the school trip. We are pleased to tell you that there is',
    );
  });
  it('take a small raised sign with them', () => {
    expect(texts(file, linePages.linked)).toContain('The hall measures 120 m2');
  });
});

describe('what is no part of a line', () => {
  const page = (runs: Parameters<typeof officePdf>[0][number]['runs']) =>
    officePdf([{ runs }], 'writer');
  it('is a row of dots between a title and its page', () => {
    const file = page([{ text: 'First chapter ........................ 5', x: 70, y: 700 }]);
    expect(texts(file)).toEqual(['First chapter', '5']);
  });
  it('is the number of a note in the line below', () => {
    const file = page([
      { text: 'All of it is on the table', x: 70, y: 700 },
      { text: 'and the rest', x: 70, y: 687 },
      { text: '6', x: 70 + widthOf('and the rest'), y: 691, size: 7 },
    ]);
    expect(texts(file)).toEqual(['All of it is on the table', 'and the rest6']);
  });
  it('is the sign before a point of a list', () => {
    expect(texts(page([{ text: '• Bring a warm coat', x: 70, y: 700 }]))).toEqual([
      'Bring a warm coat',
    ]);
  });
  it('is the second drawing of a text that is drawn twice to look bold', () => {
    const run = { text: 'Drawn twice', y: 700 };
    const [line, ...more] = linesOn(
      page([
        { ...run, x: 70 },
        { ...run, x: 70.3 },
      ]),
    );
    expect(more).toEqual([]);
    expect(line?.text).toBe('Drawn twice');
    expect(line?.letters.every(({ twins }) => twins.length === 1)).toBe(true);
  });
});

it('says where a line begins and ends', () => {
  const [line] = linesOn(officePdf([{ runs: [{ text: 'A line', x: 70, y: 700 }] }], 'word'));
  expect(line?.left).toBeCloseTo(70, 1);
  expect(line?.right).toBeCloseTo(70 + widthOf('A line'), 1);
  expect(line?.across).toBeCloseTo(700, 1);
});
