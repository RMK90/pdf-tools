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

/** Text in Helvetica at a place, measured from the lower left corner. */
const at = (x: number, y: number, size: number, words: string) =>
  `BT /F1 ${String(size)} Tf ${String(x)} ${String(y)} Td (${words}) Tj ET `;

test('large letters behind the text do not mix its lines', () => {
  const lines = Array.from({ length: 12 }, (_, line) => `Line ${String(line + 1)} of the text`);
  const text = lines.map((words, line) => at(40, 240 - line * 14, 10, words)).join('');
  // As in WIPO 450, where letters of 372 points stand behind the text for decoration.
  const { pages } = read(pageWith(at(60, 120, 300, 'A'), text));
  expect(pages[0]?.split('\n').filter((line) => line !== 'A')).toEqual(lines);
  expect(pages[0]).toContain('A');
});

test('a word for an index, too small to be seen, stays with its line', () => {
  // Forms of the IRS have such words, of a hundredth of a point, before the ones that people read.
  const row =
    at(40, 200, 0.01, '505 ') + at(40, 200, 8, '505 Tax') + at(200, 201, 8, 'Next column');
  expect(read(pageWith(row)).pages).toEqual(['505 505 Tax\tNext column']);
});

test('small raised numbers stay with their line', () => {
  const row = at(40, 200, 12, 'Hunger') + at(82, 204, 4, '7') + at(90, 200, 12, 'grew');
  expect(read(pageWith(row)).pages).toEqual(['Hunger 7 grew']);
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

test('text that the page slants keeps its spaces', () => {
  const slanted = (slant: number, y: number) =>
    `BT /F1 12 Tf 1 0 ${String(slant)} 1 50 ${String(y)} Tm (It is a slanted line, 1.5 of it) Tj ET `;
  // As browsers slant a font that has no italics, and as far as some covers do, to either side.
  const { pages } = read(
    pageWith([0.25, 0.6, -0.4].map((own, at) => slanted(own, 200 - at * 40)).join('')),
  );
  expect(pages[0]).toBe(Array(3).fill('It is a slanted line, 1.5 of it').join('\n'));
});
