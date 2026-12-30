import * as mupdf from 'mupdf';
import { describe, expect, test, vi } from 'vitest';
import { arabicLines, generateArabicPdf } from '../../../../fixtures/arabic.ts';
import { brokenArabicPdf, brokenKind } from '../../../../fixtures/broken-arabic.ts';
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

test('a text that is drawn twice, a little apart, comes once', () => {
  const drawn = (text: string, x: number, y: number) =>
    `1 0 0 1 ${String(x)} ${String(y)} Tm (${text}) Tj`;
  const twice = [
    drawn('dollars per gallon', 50, 200),
    drawn('dollars per gallon', 53, 199),
    // Two labels of a chart that only cover each other in part are two.
    drawn('1213', 50, 150),
    drawn('2413', 50.7, 149.3),
  ];
  const file = pageWith(`BT /F1 12 Tf ${twice.join(' ')} ET`);
  const { pages } = read(file);
  expect(pages[0]?.split('\n')[0]).toBe('dollars per gallon');
  // What is taken out of a file has to be what is in it: every drawing.
  const page = mupdf.Document.openDocument(file, 'application/pdf').loadPage(0);
  const all = lettersOf(page).map(({ text }) => text);
  expect(all.join('').match(/dollars/g)).toHaveLength(2);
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

describe('labels for copying', () => {
  /** A font whose table knows the letters from a to m, and says nothing of the others, as Skia writes it. */
  function labelled(content: string, says: Readonly<Record<string, string>> = {}): Uint8Array {
    const pdf = new mupdf.PDFDocument();
    const file = new mupdf.Font('Helvetica');
    const codeOf = (letter: string) => file.encodeCharacter(letter).toString(16).padStart(4, '0');
    const entries = Array.from(
      'abcdefghijklm nopqrstuvwxyz',
      (letter, at) => `<${codeOf(letter)}> <${at < 14 ? hex(says[letter] ?? letter) : '0000'}>`,
    );
    const table = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
1 begincodespacerange <0000> <FFFF> endcodespacerange
${String(entries.length)} beginbfchar\n${entries.join('\n')}\nendbfchar
endcmap end end`;
    const font = pdf.addFont(file);
    font.put('ToUnicode', pdf.addStream(table, {}));
    const resources = pdf.addObject({ Font: { F1: font } });
    const shown = content.replace(
      /\(([a-z ]+)\)/g,
      (_, letters: string) => `<${Array.from(letters, codeOf).join('')}>`,
    );
    const text = `BT /F1 12 Tf 50 200 Td ${shown} ET`;
    pdf.insertPage(-1, pdf.addPage([0, 0, 400, 300], 0, resources, text));
    return pdf.saveToBuffer('').asUint8Array().slice();
  }
  const hex = (text: string) =>
    Array.from({ length: text.length }, (_, at) =>
      text.charCodeAt(at).toString(16).padStart(4, '0'),
    ).join('');
  const label = (letters: string, shown: string) =>
    `/Span <</ActualText <FEFF${hex(letters)}>>> BDC (${shown}) Tj EMC`;
  const textOf = (content: string) => read(labelled(content)).pages[0];

  test('name letters that a font draws as a shape and dots, and that no table can name', () => {
    // The third line is left out: the engine moves vowel marks beside signs that it does not know.
    const linesOf = (kind: string) => {
      const { pages, unreadable } = read(brokenArabicPdf(brokenKind(kind)));
      expect(unreadable).toBe(0);
      return pages[0]?.split('\n').filter((_, at) => at !== 2);
    };
    const lines = linesOf('printed-dots');
    expect(lines?.[0]).toBe(arabicLines[0]?.source);
    expect(lines).toHaveLength(6);
    expect(lines).toEqual(linesOf('usual'));
  });

  test('count where the table says nothing, for one sign and for several', () => {
    expect(textOf(`(abc) Tj ${label('X', 'z')} (def) Tj`)).toBe('abcXdef');
    expect(textOf(`(abc) Tj ${label('X', 'zy')} (def) Tj`)).toBe('abcXdef');
    expect(textOf(`(a b) Tj ${label('Quo', 'z')} (d e) Tj`)).toBe('a bQuod e');
    expect(textOf(`${label('Quo', 'xyz')} ( abc ) Tj ${label('Ta', 'zz')}`)).toBe('Quo abc Ta');
    expect(textOf(`${label('لا', 'z')} ( ) Tj ${label('سلام', 'xyz')}`)).toBe('سلام لا');
  });

  test('give a letter the dots that its table leaves out, and leave vowel marks where they are', () => {
    const { pages, unreadable } = read(brokenArabicPdf(brokenKind('printed-bare')));
    expect(unreadable).toBe(0);
    const [whole] = read(brokenArabicPdf(brokenKind('usual'))).pages;
    expect(pages[0]?.split('\n')).toEqual(whole?.split('\n'));
  });

  test('change no letter into one of another shape', () => {
    const shown = (letters: string, table: string) =>
      read(labelled(label(letters, 'dz'), { d: table })).pages[0];
    expect(shown('ج', 'ح')).toBe('ج');
    expect(shown('خ', '\uFEA3')).toBe('خ');
    expect(shown('ي', '\u066E')).toBe('ي');
    for (const [letters, table] of [
      ['ب', 'ح'],
      ['ح', 'ج'],
      ['ث', 'ب'],
      ['جا', 'ح'],
    ] as const)
      expect(shown(letters, table)).toContain(table);
  });

  test('never overrule a table, also where only some of their signs have an entry', () => {
    expect(textOf(`(abc) Tj ${label('X', 'd')} (ef) Tj`)).toBe('abcdef');
    expect(textOf(`(abc) Tj ${label('XY', 'dz')} (ef) Tj`)).toBe('abcd\uFFFDef');
    expect(textOf(`(abc) Tj ${label('XY', 'zd')} (ef) Tj`)).toBe('abc\uFFFDdef');
    expect(textOf(`(abc) Tj ${label('X', 'dz')} (ef) Tj`)).toBe('abcd\uFFFDef');
    // What the label and the table both say leaves one sign that only the label names.
    expect(textOf(`(abc) Tj ${label('dXe', 'dze')} (f) Tj`)).toBe('abcdXef');
  });

  test('find their signs wherever on the page these stand', () => {
    // The engine works out a place in two ways, which can differ behind the comma. As Chrome writes a page.
    const start =
      'ET .23999999 0 0 -.23999999 0 300 cm 3.125 0 0 3.125 115.625 115.625 cm BT /F1 16 Tf';
    const lines = Array.from({ length: 12 }, (_, line) => {
      // Each at half a hundredth, where a hair decides which hundredth it is.
      const signs = Array.from({ length: 40 }, (_, at) => {
        const x = (10 + at * 7.03 + line * 0.01 + 0.005) / 0.75;
        return `1 0 0 -1 ${x.toFixed(5)} ${String(20 + line * 24)} Tm ${label('X', 'z')}`;
      });
      return signs.join(' ');
    });
    const text = textOf(`${start} ${lines.join(' ')}`)?.replace(/ /g, '');
    expect(text).toBe(Array(12).fill('X'.repeat(40)).join('\n'));
  });

  test('with a letter and its mark count for the one that has no entry', () => {
    // A label is in reading order, and signs from right to left are often drawn from the left.
    expect(textOf(`(ab) Tj ${label('cX', 'cz')} (d) Tj`)).toBe('abcXd');
    expect(textOf(`(ab) Tj ${label('cX', 'zc')} (d) Tj`)).toBe('abXcd');
  });

  test('count nothing on a page where the engine leaves signs out', () => {
    const file = mupdf.Document.openDocument(
      labelled(`/OC /Off BDC (ab) Tj EMC ${label('X', 'z')} (cd) Tj`),
      'application/pdf',
    ).asPDF();
    if (file === null) throw new Error('Not a PDF');
    expect(read(file.saveToBuffer('').asUint8Array().slice()).pages[0]).toBe('abXcd');
    const layer = file.addObject({ Type: 'OCG', Name: file.newString('Off') });
    file.findPage(0).get('Resources').put('Properties', { Off: layer });
    file
      .getTrailer()
      .get('Root')
      .put('OCProperties', { OCGs: [layer], D: { OFF: [layer] } });
    expect(read(file.saveToBuffer('').asUint8Array().slice()).pages[0]).toBe('\uFFFDcd');
  });

  test('that name nothing leave the sign unknown', () => {
    expect(textOf(`(abc) Tj ${label('\u0009', 'z')} (def) Tj`)).toBe('abc\uFFFDdef');
    expect(textOf(`(abc) Tj ${label('\uE001', 'z')} (def) Tj`)).toBe('abc\uFFFDdef');
    expect(textOf('(abczdef) Tj')).toBe('abc\uFFFDdef');
  });
});
