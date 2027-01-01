import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { PdfBuilder, type Ref } from './builder.ts';

/**
 * Pages with text as word processors write them. "word" is the way of Microsoft Word: a font by the usual
 * list of the format, or by numbers of the font where a letter is not in that list, the widths of used
 * letters alone, a mark around each paragraph, and small steps between letters. "writer" is the way of
 * LibreOffice: the letters of a font numbered from 1 in the order they come, with a table that says what they are.
 * In both, the font holds the drawings of the letters that the file uses and of no others.
 */
export type OfficeStyle = 'word' | 'writer';

export interface Run {
  readonly text: string;
  /** From the lower left corner of the page. */
  readonly x: number;
  readonly y: number;
  readonly size?: number;
  readonly isBold?: boolean;
  /** Where x is: at the start of the text, its end or its middle. */
  readonly align?: 'start' | 'end' | 'middle';
  /** How much wider than usual every space is, in points. */
  readonly spread?: number;
  readonly colour?: string;
}

export interface OfficePage {
  readonly runs: readonly Run[];
  /** Operators drawn before the text. */
  readonly drawing?: string;
  /** Operators drawn after the text. */
  readonly over?: string;
  readonly mediaBox?: readonly number[];
  /** Anything else for the page dictionary. */
  readonly entries?: string | ((pdf: PdfBuilder) => string);
}

const SIZE = 11;
/** A usual and a bold one. */
type Pair = readonly [regular: string, bold: string];
const loaded = new Map<string, { readonly file: Buffer; readonly font: mupdf.Font }>();
const load = (path: string) => {
  const known = loaded.get(path);
  if (known !== undefined) return known;
  const file = readFileSync(path);
  const own = { file, font: new mupdf.Font(`Office${path}`, file) };
  loaded.set(path, own);
  return own;
};
let files: readonly Buffer[] = [];
let drawn: readonly mupdf.Font[] = [];
const choose = (pair: Pair) => {
  const own = pair.map(load);
  [files, drawn] = [own.map(({ file }) => file), own.map(({ font }) => font)];
};
const USUAL: Pair = [fontFiles.latin, fontFiles.latinBold];
choose(USUAL);

/** One line in a font that the file names and does not hold, as many simple programs write it. */
export function namedFontPdf(text: string): Uint8Array<ArrayBuffer> {
  const document = new mupdf.PDFDocument();
  const [fonts, resources] = [document.newDictionary(), document.newDictionary()];
  fonts.put('F', document.addSimpleFont(new mupdf.Font('Helvetica')));
  resources.put('Font', fonts);
  const content = `BT /F 12 Tf 50 100 Td (${text}) Tj ET`;
  document.insertPage(-1, document.addPage([0, 0, 300, 200], 0, resources, content));
  return new Uint8Array(document.saveToBuffer('').asUint8Array());
}

const packaged = (name: string): Pair => {
  const { resolve } = createRequire(new URL('../packages/pdf-core/package.json', import.meta.url));
  const from = (file: string) =>
    resolve(`@expo-google-fonts/${name.toLowerCase()}/${file}/${name}_${file}.ttf`);
  return [from('400Regular'), from('700Bold')];
};
/** As wide as Calibri and as Georgia. */
export const officeFonts = { carlito: packaged('Carlito'), gelasio: packaged('Gelasio') };

/** What is made meanwhile is set in other fonts, by the paths of their TrueType files. */
export function inFonts<Result>(pair: Pair, work: () => Result): Result {
  choose(pair);
  try {
    return work();
  } finally {
    choose(USUAL);
  }
}

const fontOf = (isBold = false) => drawn[isBold ? 1 : 0] as mupdf.Font;
const advance = (letter: string, isBold?: boolean) => {
  const font = fontOf(isBold);
  return font.advanceGlyph(font.encodeCharacter(letter));
};

export const widthOf = (text: string, size = SIZE, isBold = false): number =>
  Array.from(text).reduce((sum, letter) => sum + advance(letter, isBold) * size, 0);

/** Breaks a text into lines, and in a block of even edges makes the spaces of all but the last one wider. */
export function paragraph(
  text: string,
  {
    x,
    y,
    width,
    size = SIZE,
    leading = size * 1.35,
    align = 'start',
  }: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly size?: number;
    readonly leading?: number;
    readonly align?: 'start' | 'both';
  },
): Run[] {
  const lines: string[][] = [[]];
  for (const word of text.split(' ')) {
    const line = lines.at(-1) ?? [];
    if (line.length > 0 && widthOf([...line, word].join(' '), size) > width) lines.push([word]);
    else line.push(word);
  }
  return lines.map((words, nth) => {
    const own = words.join(' ');
    const isSpread = align === 'both' && nth < lines.length - 1 && words.length > 1;
    const spread = isSpread ? (width - widthOf(own, size)) / (words.length - 1) : 0;
    return { text: own, x, y: y - nth * leading, size, spread };
  });
}

/** What the usual list of the format has besides the first 127 letters, as far as these texts need it. */
const MORE: Readonly<Record<string, number>> = {
  '€': 128,
  '„': 132,
  '…': 133,
  '‘': 145,
  '’': 146,
  '“': 147,
  '”': 148,
  '•': 149,
  '–': 150,
  '—': 151,
};
const usualCode = (letter: string): number | undefined => {
  const point = letter.codePointAt(0) ?? 0;
  return MORE[letter] ?? (point < 127 || (point >= 161 && point < 256) ? point : undefined);
};

interface Face {
  readonly ref: Ref;
  readonly step: 1 | 2;
  readonly codeOf: (letter: string) => number;
}

export function officePdf(
  pages: readonly OfficePage[],
  style: OfficeStyle,
): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  if (style === 'word') pdf.catalogue.push('/MarkInfo << /Marked true >>');
  const faces = [false, true].map((isBold) => {
    const used = new Set(
      pages.flatMap(({ runs }) =>
        runs
          .filter((run) => (run.isBold ?? false) === isBold)
          .flatMap(({ text }) => Array.from(text)),
      ),
    );
    return faceOf(pdf, [...used], isBold, style);
  });
  const refs = pages.map(({ runs, drawing = '', over = '', mediaBox, entries = '' }) => {
    const shown = runs.map((run, nth) => showRun(run, nth, faces[run.isBold ? 1 : 0], style));
    const content = [drawing, ...shown, over].join('\n');
    const contents = pdf.add('/Filter /FlateDecode', deflateSync(Buffer.from(content, 'latin1')));
    return pdf.add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [${(mediaBox ?? [0, 0, 595, 842]).join(' ')}] ` +
        `/Contents ${contents} /Resources << /Font << /F0 ${faces[0]?.ref ?? ''} ` +
        `/F1 ${faces[1]?.ref ?? ''} >> >> ${typeof entries === 'string' ? entries : entries(pdf)} >>`,
    );
  });
  pdf.setPages(refs);
  const document = mupdf.Document.openDocument(pdf.build(), 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  // Those of the other style are cut down already.
  if (style === 'word') document.subsetFonts();
  const bytes = document.saveToBuffer('garbage=compact,compress').asUint8Array().slice();
  document.destroy();
  return new Uint8Array(bytes);
}

function faceOf(pdf: PdfBuilder, used: string[], isBold: boolean, style: OfficeStyle): Face {
  const font = fontOf(isBold);
  const file = files[isBold ? 1 : 0] ?? Buffer.alloc(0);
  const name = `/ABCDEF+NotoSans${isBold ? '-Bold' : ''}`;
  const data = pdf.add(`/Length1 ${String(file.length)} /Filter /FlateDecode`, deflateSync(file));
  const isUsual = style === 'word' && used.every((letter) => usualCode(letter) !== undefined);
  const descriptor = pdf.add(
    `<< /Type /FontDescriptor /FontName ${name} /Flags ${isUsual ? '32' : '4'} ` +
      `/FontBBox [-500 -300 1500 1100] /ItalicAngle 0 /Ascent 1000 /Descent -300 /CapHeight 700 ` +
      `/StemV ${isBold ? '140' : '80'} /FontFile2 ${data} >>`,
  );
  const wide = (letter: string) => String(Math.round(advance(letter, isBold) * 1000));
  if (isUsual) {
    const byCode = new Map(used.map((letter) => [usualCode(letter) ?? 0, letter]));
    const [first, last] = [Math.min(32, ...byCode.keys()), Math.max(32, ...byCode.keys())];
    const widths = Array.from({ length: last - first + 1 }, (_, at) => {
      const letter = byCode.get(first + at);
      return letter === undefined ? '0' : wide(letter);
    });
    const ref = pdf.add(
      `<< /Type /Font /Subtype /TrueType /BaseFont ${name} /Encoding /WinAnsiEncoding ` +
        `/FirstChar ${String(first)} /LastChar ${String(last)} /Widths [${widths.join(' ')}] ` +
        `/FontDescriptor ${descriptor} >>`,
    );
    return { ref, step: 1, codeOf: (letter) => usualCode(letter) ?? 32 };
  }
  if (style === 'word') {
    const codeOf = (letter: string) => font.encodeCharacter(letter);
    const inner = pdf.add(
      `<< /Type /Font /Subtype /CIDFontType2 /BaseFont ${name} /DW 1000 /CIDToGIDMap /Identity ` +
        `/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> ` +
        `/FontDescriptor ${descriptor} ` +
        `/W [${used.map((letter) => `${String(codeOf(letter))} [${wide(letter)}]`).join(' ')}] >>`,
    );
    const ref = pdf.add(
      `<< /Type /Font /Subtype /Type0 /BaseFont ${name} /Encoding /Identity-H ` +
        `/DescendantFonts [${inner}] /ToUnicode ${table(pdf, used, codeOf, 2)} >>`,
    );
    return { ref, step: 2, codeOf };
  }
  // The font lists its drawings by the numbers that the file made up, and nothing else says what they are.
  const codeOf = (letter: string) => used.indexOf(letter) + 1;
  const cut = withList(
    cutDown(file, used),
    used.map((letter) => font.encodeCharacter(letter)),
  );
  const own = pdf.add(`/Length1 ${String(cut.length)} /Filter /FlateDecode`, deflateSync(cut));
  const about = pdf.add(
    `<< /Type /FontDescriptor /FontName ${name} /Flags 4 /FontBBox [-500 -300 1500 1100] ` +
      `/ItalicAngle 0 /Ascent 1000 /Descent -300 /CapHeight 700 /StemV 80 /FontFile2 ${own} >>`,
  );
  const ref = pdf.add(
    `<< /Type /Font /Subtype /TrueType /BaseFont ${name} /FirstChar 0 ` +
      `/LastChar ${String(used.length)} /Widths [${['600', ...used.map(wide)].join(' ')}] ` +
      `/FontDescriptor ${about} /ToUnicode ${table(pdf, used, codeOf, 1)} >>`,
  );
  return { ref, step: 1, codeOf };
}

/** The font with the drawings of these letters alone. Each keeps its number in the font. */
function cutDown(file: Buffer, letters: readonly string[]): Buffer {
  const document = new mupdf.PDFDocument();
  const font = new mupdf.Font('office', file);
  const fonts = document.newDictionary();
  fonts.put('F', document.addFont(font));
  const resources = document.newDictionary();
  resources.put('Font', fonts);
  const codes = letters.map((letter) => hex(font.encodeCharacter(letter), 2)).join('');
  document.insertPage(
    -1,
    document.addPage([0, 0, 9, 9], 0, resources, `BT /F 9 Tf <${codes}> Tj ET`),
  );
  document.subsetFonts();
  return Buffer.from(
    document
      .findPage(0)
      .get('Resources', 'Font', 'F', 'DescendantFonts', 0)
      .get('FontDescriptor', 'FontFile2')
      .readStream()
      .asUint8Array(),
  );
}

/** The font with one list, from 1, 2, 3 and so on to these drawings. */
function withList(file: Buffer, signs: readonly number[]): Buffer {
  const count = file.readUInt16BE(4);
  const tables = new Map<string, Buffer>();
  for (let at = 12; at < 12 + count * 16; at += 16) {
    const [from, length] = [file.readUInt32BE(at + 8), file.readUInt32BE(at + 12)];
    tables.set(file.toString('latin1', at, at + 4), file.subarray(from, from + length));
  }
  // Format 6: numbers that follow each other, for the platform that old fonts use.
  const list = Buffer.alloc(12 + 10 + signs.length * 2);
  for (const [at, value] of [
    0,
    1,
    1,
    0,
    0,
    12,
    6,
    10 + signs.length * 2,
    0,
    1,
    signs.length,
  ].entries())
    list.writeUInt16BE(value, at * 2);
  for (const [at, sign] of signs.entries()) list.writeUInt16BE(sign, 22 + at * 2);
  tables.set('cmap', list);
  const names = [...tables.keys()].sort();
  const head = Buffer.alloc(12 + names.length * 16);
  file.copy(head, 0, 0, 12);
  head.writeUInt16BE(names.length, 4);
  const pieces: Buffer[] = [head];
  let place = head.length;
  for (const [at, name] of names.entries()) {
    const own = tables.get(name) ?? Buffer.alloc(0);
    head.write(name, 12 + at * 16, 'latin1');
    head.writeUInt32BE(place, 12 + at * 16 + 8);
    head.writeUInt32BE(own.length, 12 + at * 16 + 12);
    pieces.push(own, Buffer.alloc((4 - (own.length % 4)) % 4));
    place += own.length + ((4 - (own.length % 4)) % 4);
  }
  return Buffer.concat(pieces);
}

const hex = (value: number, bytes: number) =>
  value
    .toString(16)
    .toUpperCase()
    .padStart(bytes * 2, '0');

function table(
  pdf: PdfBuilder,
  used: readonly string[],
  codeOf: (letter: string) => number,
  step: 1 | 2,
): Ref {
  const lines = used.map(
    (letter) => `<${hex(codeOf(letter), step)}> <${hex(letter.codePointAt(0) ?? 0, 2)}>`,
  );
  const blocks: string[] = [];
  for (let at = 0; at < lines.length; at += 100) {
    const own = lines.slice(at, at + 100);
    blocks.push(`${String(own.length)} beginbfchar\n${own.join('\n')}\nendbfchar`);
  }
  const text =
    '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n' +
    '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n' +
    `<${hex(0, step)}> <${'FF'.repeat(step)}>\nendcodespacerange\n${blocks.join('\n')}\n` +
    'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  return pdf.add('', Buffer.from(text, 'latin1'));
}

const written = (value: number) => String(Number(value.toFixed(3)));

function showRun(run: Run, nth: number, face: Face | undefined, style: OfficeStyle): string {
  if (face === undefined) return '';
  const { text, y, size = SIZE, isBold = false, align = 'start', spread = 0, colour = '0' } = run;
  const spaces = text.split(' ').length - 1;
  const width = widthOf(text, size, isBold) + spaces * spread;
  const x = run.x - (align === 'end' ? width : align === 'middle' ? width / 2 : 0);
  const code = (letter: string) => hex(face.codeOf(letter), face.step);
  const font = `/F${isBold ? '1' : '0'} ${written(size)} Tf`;
  const paint = colour === '0' ? '0 g' : colour;
  if (style === 'word') {
    // Word writes a line in a few pieces, and corrects the place by a hair here and there.
    const pieces = text.split(/(?<=[ .,])/).map((piece) => `<${Array.from(piece, code).join('')}>`);
    const step = spread === 0 ? 0 : -(spread * 1000) / size;
    const steps = pieces.map((piece, at) => {
      const isSpaced = text.split(/(?<=[ .,])/)[at]?.endsWith(' ') === true;
      return `${piece}${isSpaced && step !== 0 ? written(step) : ''}`;
    });
    return (
      `/P <</MCID ${String(nth)}>> BDC q\nBT\n${font}\n1 0 0 1 ${written(x)} ${written(y)} Tm\n` +
      `${paint}\n[${steps.join('')}] TJ\nET\nQ\nEMC`
    );
  }
  const letters = Array.from(text, (letter) =>
    letter === ' ' && spread !== 0
      ? `${code(letter)}>${written(-(spread * 1000) / size)}<`
      : code(letter),
  ).join('');
  return `BT ${font} ${paint} ${written(x)} ${written(y)} Td [<${letters}>] TJ ET`;
}
