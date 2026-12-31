import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { linePages, linesPdf } from '../../../../fixtures/letters-invoices.ts';
import { officePdf, paragraph, type Run } from '../../../../fixtures/office.ts';
import { Fonts } from './font.ts';
import { linesOf } from './page-lines.ts';
import { alignmentOf } from './paragraph.ts';

const kindsOn = (bytes: Uint8Array, at = 0) => {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  const { lines } = linesOf(document.findPage(at), new Fonts(mupdf));
  return new Map(lines.map((line) => [line.text, alignmentOf(line, lines, [0, 595])]));
};
const page = (runs: readonly Run[]) => officePdf([{ runs }], 'word');
const kindsIn = (runs: readonly Run[]) => [...kindsOn(page(runs)).values()].map(({ kind }) => kind);
const text =
  'The meeting begins at nine and ends at noon. Please bring the list of all rooms and the names of ' +
  'the people who will use them in the coming year, so that we can plan the week in good time.';

describe('which edge of a line stays where it is', () => {
  it('is the left one in a letter, and the right one for what stands at the right margin', () => {
    const kinds = kindsOn(linesPdf(), linePages.letter);
    expect(kinds.get('27 Mill Road')?.kind).toBe('start');
    expect(kinds.get('Yours sincerely,')?.kind).toBe('start');
    expect(kinds.get('14 Green Lane')?.kind).toBe('end');
    expect(kinds.get('12 March 2026')?.kind).toBe('end');
  });
  it('is the right one in a column of figures, also when all are as wide', () => {
    const kinds = kindsOn(linesPdf(), linePages.invoice);
    expect(kinds.get('192.00')?.kind).toBe('end');
    expect(kinds.get('Mowing the lawn')?.kind).toBe('start');
    const even = ['12.50', '18.00', '33.75'].map((figure, nth) => ({
      text: figure,
      x: 300,
      y: 700 - nth * 20,
    }));
    expect(kindsIn(even)).toEqual(['end', 'end', 'end']);
  });
  it('are both in a block with even edges, but for its last line', () => {
    const runs = paragraph(text, { x: 70, y: 700, width: 300, align: 'both' });
    const kinds = kindsIn(runs);
    expect(kinds.slice(0, -1).every((kind) => kind === 'both')).toBe(true);
    expect(kinds.at(-1)).toBe('start');
  });
  it('are both also where the first line is set in', () => {
    const [first, ...others] = paragraph(text, { x: 70, y: 700, width: 300, align: 'both' });
    if (first === undefined) throw new Error('There is no line');
    const indented = {
      ...first,
      x: 90,
      spread: (first.spread ?? 0) - 20 / (first.text.split(' ').length - 1),
    };
    expect(kindsIn([indented, ...others])[1]).toBe('both');
  });
  it('are both in two lines, if the spaces of the first are wider than the font has them', () => {
    const runs = paragraph(text.slice(0, 70), { x: 70, y: 700, width: 240, align: 'both' });
    expect(kindsIn(runs)).toEqual(['both', 'start']);
    expect(kindsIn(runs.map((run) => ({ ...run, spread: 0 })))).toEqual(['start', 'start']);
  });
  it('is none for a title in the middle', () => {
    expect(kindsOn(linesPdf(), linePages.even).get('A block with even edges')?.kind).toBe('middle');
  });
});

it('takes a line that stands alone on its page for the start of one, unless it is in the middle', () => {
  expect(kindsIn([{ text: 'Alone', x: 70, y: 700 }])).toEqual(['start']);
  expect(kindsIn([{ text: 'Alone', x: 297.5, y: 700, align: 'middle' }])).toEqual(['middle']);
});

it('keeps a line of running text inside of its column', () => {
  const runs = paragraph(text, { x: 70, y: 700, width: 220 });
  const [first] = kindsOn(page([...runs, { text: 'The other column', x: 320, y: 600 }])).values();
  expect(first?.kind).toBe('start');
  expect(first?.limit).toBeLessThan(291);
});
