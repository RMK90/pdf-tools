import type * as mupdf from 'mupdf';

/** A font that letters are written with, and what other programs are told about it. */
export interface FontSource {
  readonly font: mupdf.Font;
  /** As other programs show it in a list of fonts. */
  readonly title: string;
  /** How thick its stems are, in thousandths of its size. For programs that have to replace it. */
  readonly stem: number;
  /** In degrees, below 0 for letters that lean to the right. */
  readonly slant?: number;
}

/** A code of the font in the document: which glyph it draws, and which letters it stands for. */
export interface Entry {
  readonly code: number;
  readonly glyph: number;
  readonly text: string;
}

/**
 * A font for a document with nothing but these glyphs in it. In one of the engine, each code has to be the number
 * of its glyph, since the format of those has no list from one to the other.
 */
export function fontObject(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  source: FontSource,
  entries: readonly Entry[],
): object {
  const { title, stem, slant = 0 } = source;
  const glyphs = [...new Set(entries.map(({ glyph }) => glyph))].sort((a, b) => a - b);
  const { file, isCompact, box } = onlyGlyphs(mu, source, glyphs);
  // Plain strings become names of the PDF.
  const name = `${tagOf(glyphs)}+${title}`;
  const packed = (text: string | Uint8Array, entry = {}) => document.addStream(text, entry);
  const [x0, y0, x1, y1] = box;

  const descriptor = document.addObject({
    Type: 'FontDescriptor',
    FontName: name,
    // Symbolic: the codes are our own. 64 is for letters that lean.
    Flags: slant === 0 ? 4 : 68,
    FontBBox: [x0, y0, x1, y1],
    ItalicAngle: slant,
    Ascent: y1,
    Descent: y0,
    CapHeight: 700,
    StemV: stem,
    ...(isCompact
      ? { FontFile3: packed(file, { Subtype: 'CIDFontType0C' }) }
      : { FontFile2: packed(file) }),
  });
  const descendant = document.addObject({
    Type: 'Font',
    Subtype: isCompact ? 'CIDFontType0' : 'CIDFontType2',
    BaseFont: name,
    CIDSystemInfo: {
      Registry: document.newString('Adobe'),
      Ordering: document.newString('Identity'),
      Supplement: 0,
    },
    FontDescriptor: descriptor,
    ...(isCompact ? {} : { CIDToGIDMap: packed(placesOf(entries)) }),
    W: isCompact
      ? entries.flatMap(({ code, glyph }) => [code, [widthOf(source, glyph)]])
      : [1, entries.map(({ glyph }) => widthOf(source, glyph))],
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

/** From codes, which count up from 1, to glyphs. */
function placesOf(entries: readonly Entry[]): Uint8Array {
  const map = new Uint8Array((entries.length + 1) * 2);
  for (const { code, glyph } of entries) map.set([glyph >> 8, glyph & 255], code * 2);
  return map;
}

/** In thousandths of the size, as the file has it. */
export const widthOf = ({ font }: Pick<FontSource, 'font'>, glyph: number) =>
  Math.round(font.advanceGlyph(glyph) * 1000);

interface Cut {
  /** The file of the font with nothing but the glyphs in it, under the numbers they have. */
  readonly file: Uint8Array;
  /** CFF, and not TrueType. */
  readonly isCompact: boolean;
  /** Around every letter of the font, in thousandths of its size. */
  readonly box: readonly [number, number, number, number];
}

function onlyGlyphs(
  mu: typeof mupdf,
  { font }: Pick<FontSource, 'font'>,
  glyphs: readonly number[],
): Cut {
  // MuPDF takes glyphs out of the fonts of a document, so one is made that uses these.
  const document = new mu.PDFDocument();
  try {
    const resources = document.newDictionary();
    const fonts = document.newDictionary();
    fonts.put('F', document.addFont(font));
    resources.put('Font', fonts);
    const content = `BT /F 1 Tf <${glyphs.map(hex).join('')}> Tj ET`;
    document.insertPage(-1, document.addPage([0, 0, 1, 1], 0, resources, content));
    document.subsetFonts();
    const descriptor = document
      .findPage(0)
      .get('Resources', 'Font', 'F', 'DescendantFonts', 0)
      .get('FontDescriptor');
    const compact = descriptor.get('FontFile3');
    const isCompact = compact.isStream();
    const stream = (isCompact ? compact : descriptor.get('FontFile2')).readStream();
    const numbers = descriptor.get('FontBBox');
    const at = (nth: number) => Math.round(numbers.get(nth).asNumber());
    try {
      return {
        file: stream.asUint8Array().slice(),
        isCompact,
        box: [at(0), at(1), at(2), at(3)],
      };
    } finally {
      stream.destroy();
    }
  } finally {
    document.destroy();
  }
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
export const hex = (value: number) => value.toString(16).padStart(4, '0');
