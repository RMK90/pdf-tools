import * as mupdf from 'mupdf';
import { expect, test, vi } from 'vitest';
import { arabicLines, generateArabicPdf } from '../../../../fixtures/arabic.ts';
import { fixtures } from '../../../../fixtures/index.ts';
import { collect } from '../../../../fixtures/pdf.ts';
import { bytesSource } from '../engine.ts';
import { createMupdfEngine } from '../mupdf-engine.ts';
import { lettersOf } from './letters.ts';
import { readText } from './read-text.ts';

function read(bytes: Uint8Array, password?: string) {
  const engine = createMupdfEngine();
  const onProgress = vi.fn<(share: number) => void>();
  const result = readText(engine, engine.open(bytesSource(bytes), password), onProgress);
  return { ...result, shares: onProgress.mock.calls.map(([share]) => share) };
}
const fixture = (name: string) =>
  fixtures.find((item) => item.name === name)?.make() ?? new Uint8Array();

/** One page with the given content, in Helvetica as F1. */
function pageWith(content: string, more = ''): Uint8Array {
  const pdf = new mupdf.PDFDocument();
  const font = pdf.addObject({ Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica' });
  const resources = pdf.addObject({ Font: { F1: font } });
  pdf.insertPage(-1, pdf.addPage([0, 0, 400, 300], 0, resources, content + more));
  return pdf.saveToBuffer('').asUint8Array().slice();
}

test('every page has its text, and the progress goes up to the end', () => {
  const { pages, shares, unreadable } = read(fixture('plain'));
  expect(pages[1]).toContain('Plain page 2 line 1: synthetic text');
  expect(unreadable).toBe(0);
  expect(shares.at(-1)).toBe(1);
  expect(shares).toEqual(shares.toSorted((one, other) => one - other));
});

test('Arabic comes in the order in which it is read', () => {
  const { pages } = read(collect(generateArabicPdf(arabicLines, 'letters')));
  expect(pages[0]).toContain(arabicLines[0]?.source);
});

test('a page that is only a picture has no text', () => {
  expect(read(fixture('scanned')).pages[0]).toBe('');
});

test('letters that the file gives no meaning to are counted', () => {
  const letters = [{ text: '\uFFFD' }, { text: 'a' }, { text: '\uE001' }].map((own, at) => ({
    ...own,
    left: at * 5,
    right: at * 5 + 5,
    top: 0,
    bottom: 10,
    baseline: 10,
    size: 10,
    turn: 0,
    isFirst: at === 0,
  }));
  const result = readText({ pageCount: () => 1, letters: () => letters }, 1);
  expect(result.unreadable).toBe(2);
});

test('text outside of the page is not read, turned text is', () => {
  const inside = 'BT /F1 12 Tf 50 200 Td (inside) Tj ET ';
  const outside = 'BT /F1 12 Tf 50 900 Td (outside) Tj ET ';
  const turned = 'BT /F1 12 Tf 0 1 -1 0 30 40 Tm (up the side) Tj ET';
  expect(read(pageWith(inside, outside + turned)).pages).toEqual(['inside\nup the side']);
});

test('a page that is a little askew counts as straight', () => {
  const angle = Math.PI / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)].map((value) => value.toFixed(5));
  const bytes = pageWith(
    `BT /F1 12 Tf ${cos ?? ''} ${sin ?? ''} -${sin ?? ''} ${cos ?? ''} 50 200 Tm (askew) Tj ET`,
  );
  const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
  expect(new Set(lettersOf(page).map(({ turn }) => turn))).toEqual(new Set([0]));
});
