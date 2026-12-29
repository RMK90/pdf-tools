import * as mupdf from 'mupdf';
import type { FontName } from './font-set.ts';
import { fontNamed, type TextFont, type TextFonts } from './fonts.ts';
import type { ShapedText } from './shape.ts';

/** A code of the font in the document: which glyph it draws, and which letters it stands for. */
interface Entry {
  readonly code: number;
  readonly glyph: number;
  readonly text: string;
}

interface Used {
  readonly reference: mupdf.PDFObject;
  readonly entries: Map<string, Entry>;
}

/** How far from the end of a letter the next one of its piece can begin, as a share of the size. */
const NEXT = 0.05;

/** The names of the fonts in the resources. Unlikely to be taken on a page that has its own. */
const RESOURCE = {
  arabic: 'StampArabic',
  latin: 'StampLatin',
  arabicBold: 'StampArabicBold',
  latinBold: 'StampLatinBold',
} as const satisfies Record<FontName, string>;

/**
 * The fonts of one document that text is added to. A code is made for every pair of glyph and
 * letters, so that what is copied from the page is what was typed. Call "finish" once at the end:
 * only then is it known which glyphs have to go into the file.
 */
export class FontSheet {
  readonly #document: mupdf.PDFDocument;
  readonly #fonts: TextFonts;
  readonly #used = new Map<FontName, Used>();

  constructor(document: mupdf.PDFDocument, fonts: TextFonts) {
    this.#document = document;
    this.#fonts = fonts;
  }

  /** The operators that draw shaped text with its box at the origin. */
  draw({ glyphs }: ShapedText, size: number): string {
    const byLine = Map.groupBy(glyphs, ({ line }) => line);
    return [...byLine.values()].map((own) => this.#line(own, size)).join('\n');
  }

  /**
   * In the order in which it is read. What goes on to the right, as numbers and Latin words do, is one
   * piece: placed letter by letter in a line of Arabic, the viewer of Chrome breaks numbers apart. No
   * "ActualText": Chrome turns each word of it around, and Xpdf numbers and Latin words (docs/tools/stamps.md).
   */
  #line(glyphs: ShapedText['glyphs'], size: number): string {
    const lines = ['BT'];
    let piece: { readonly y: number; codes: string; end: number } | undefined;
    let current: FontName | undefined;
    const end = () => {
      if (piece !== undefined) lines.push(`${piece.codes}] TJ`);
      piece = undefined;
    };
    for (const { font, glyph, text, x, y } of glyphs) {
      const code = hex(this.#codeOf(font, glyph, text));
      const gap = x - (piece?.end ?? Infinity);
      if (font !== current || piece?.y !== y || Math.abs(gap) > size * NEXT) {
        end();
        if (font !== current) lines.push(`/${RESOURCE[font]} ${number(size)} Tf`);
        piece = { y, codes: `1 0 0 1 ${number(x)} ${number(y)} Tm [<${code}>`, end: x };
      } else {
        const back = Math.round((-gap * 1000) / size);
        piece.codes += `${back === 0 ? '' : String(back)}<${code}>`;
        piece.end -= (back * size) / 1000;
      }
      current = font;
      piece.end += (widthOf(fontNamed(this.#fonts, font), glyph) * size) / 1000;
    }
    end();
    return [...lines, 'ET'].join('\n');
  }

  /** The fonts used so far, for the resources of what was drawn. */
  dictionary(): mupdf.PDFObject {
    const dictionary = this.#document.newDictionary();
    for (const [name, { reference }] of this.#used) dictionary.put(RESOURCE[name], reference);
    return dictionary;
  }

  finish(): void {
    for (const [name, { reference, entries }] of this.#used) {
      const font = fontObject(this.#document, fontNamed(this.#fonts, name), [...entries.values()]);
      reference.writeObject(font);
    }
  }

  #codeOf(name: FontName, glyph: number, text: string): number {
    let used = this.#used.get(name);
    if (used === undefined) {
      used = { reference: this.#document.createObject(), entries: new Map() };
      this.#used.set(name, used);
    }
    const key = `${String(glyph)} ${text}`;
    const known = used.entries.get(key);
    if (known !== undefined) return known.code;
    // Code 0 is the glyph for what is missing.
    const code = used.entries.size + 1;
    used.entries.set(key, { code, glyph, text });
    return code;
  }
}

function fontObject(
  document: mupdf.PDFDocument,
  source: TextFont,
  entries: readonly Entry[],
): object {
  const { file, title, stem } = source;
  const glyphs = [...new Set(entries.map(({ glyph }) => glyph))].sort((a, b) => a - b);
  // Plain strings become names of the PDF.
  const name = `${tagOf(glyphs)}+${title}`;
  const packed = (text: string | Uint8Array) => document.addStream(text, {});
  const [x0, y0, x1, y1] = fontBox(file);

  const map = new Uint8Array((entries.length + 1) * 2);
  for (const { code, glyph } of entries) map.set([glyph >> 8, glyph & 255], code * 2);

  const descriptor = document.addObject({
    Type: 'FontDescriptor',
    FontName: name,
    // Symbolic: the codes are our own.
    Flags: 4,
    FontBBox: [x0, y0, x1, y1],
    ItalicAngle: 0,
    Ascent: y1,
    Descent: y0,
    CapHeight: 700,
    StemV: stem,
    FontFile2: packed(onlyGlyphs(source, glyphs)),
  });
  const descendant = document.addObject({
    Type: 'Font',
    Subtype: 'CIDFontType2',
    BaseFont: name,
    CIDSystemInfo: {
      Registry: document.newString('Adobe'),
      Ordering: document.newString('Identity'),
      Supplement: 0,
    },
    FontDescriptor: descriptor,
    CIDToGIDMap: packed(map),
    W: [1, entries.map(({ glyph }) => widthOf(source, glyph))],
  });
  return {
    Type: 'Font',
    Subtype: 'Type0',
    BaseFont: name,
    Encoding: 'Identity-H',
    DescendantFonts: [descendant],
    ToUnicode: packed(lettersOf(entries)),
  };
}

/** In thousandths of the size, as the file has it. */
const widthOf = ({ font }: TextFont, glyph: number) => Math.round(font.advanceGlyph(glyph) * 1000);

/** The file of a font with nothing but these glyphs in it, under the numbers they have. */
function onlyGlyphs({ font }: TextFont, glyphs: readonly number[]): Uint8Array {
  // MuPDF takes glyphs out of the fonts of a document, so one is made that uses these.
  const document = new mupdf.PDFDocument();
  try {
    const resources = document.newDictionary();
    const fonts = document.newDictionary();
    fonts.put('F', document.addFont(font));
    resources.put('Font', fonts);
    const content = `BT /F 1 Tf <${glyphs.map(hex).join('')}> Tj ET`;
    document.insertPage(-1, document.addPage([0, 0, 1, 1], 0, resources, content));
    document.subsetFonts();
    const added = document.findPage(0).get('Resources', 'Font', 'F', 'DescendantFonts', 0);
    const file = added.get('FontDescriptor', 'FontFile2').readStream();
    try {
      return file.asUint8Array().slice();
    } finally {
      file.destroy();
    }
  } finally {
    document.destroy();
  }
}

/** The box around every letter, from the "head" table of the font, in thousandths of its size. */
function fontBox(file: Uint8Array): readonly [number, number, number, number] {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const tables = Array.from({ length: view.getUint16(4) }, (_, index) => 12 + index * 16);
  const head = tables.find((at) => view.getUint32(at) === 0x68656164);
  if (head === undefined) throw new Error('The font has no "head" table');
  const start = view.getUint32(head + 8);
  const unit = view.getUint16(start + 18);
  const at = (offset: number) => Math.round((view.getInt16(start + offset) * 1000) / unit);
  return [at(36), at(38), at(40), at(42)];
}

/** Says for every code which letters it stands for (ISO 32000-2, 9.10.3). */
function lettersOf(entries: readonly Entry[]): string {
  const lines = entries
    .filter(({ text }) => text !== '')
    .map(({ code, text }) => `<${hex(code)}> <${codesOf(text)}>`);
  // A block may hold 100 entries.
  const blocks = Array.from({ length: Math.ceil(lines.length / 100) }, (_, index) => {
    const block = lines.slice(index * 100, (index + 1) * 100);
    return `${String(block.length)} beginbfchar\n${block.join('\n')}\nendbfchar`;
  });
  return `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Stamp def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${blocks.join('\n')}
endcmap end end`;
}

/** Six letters that tell this selection of glyphs from others of the same font. */
function tagOf(glyphs: readonly number[]): string {
  let sum = glyphs.reduce((hash, glyph) => (hash * 31 + glyph) % 26 ** 6, 7);
  return Array.from({ length: 6 }, () => {
    const letter = String.fromCharCode(65 + (sum % 26));
    sum = Math.floor(sum / 26);
    return letter;
  }).join('');
}

/** In UTF-16, as a PDF writes text between angle brackets. */
const codesOf = (text: string) =>
  Array.from({ length: text.length }, (_, at) => hex(text.charCodeAt(at))).join('');
const hex = (value: number) => value.toString(16).padStart(4, '0');
export const number = (value: number) => String(Number(value.toFixed(3)));
