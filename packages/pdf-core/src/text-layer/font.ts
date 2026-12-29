import type * as mupdf from 'mupdf';

/** The width of every sign, in shares of its height. Vowel marks have none. */
export const SIGN_WIDTH = 0.5;
/** How far a sign reaches above the line it stands on, and below it. Together they are its height. */
export const [ABOVE, BELOW] = [0.8, 0.2];
/** Units of the font in the height of a sign. */
const UNITS = 1000;
/** Of the two empty signs, the first is for letters. The second, for marks, has no width. */
const MARK = 1;

export const isMark = (letter: string): boolean => /^\p{M}$/u.test(letter);

/**
 * The font of the text layer. Its signs are empty, since nobody sees them: the page shows its picture, and
 * the font only says which letters stand where. A code is the letter itself, as UTF-16 has it. Letters that
 * need two units there get one of the codes that UTF-16 leaves free for such halves.
 */
export class UnseenFont {
  readonly #codes = new Map<string, number>();
  #free = 0xd800;

  /** The codes of these letters, as they stand in the content of a page. */
  codes(letters: string): string {
    return Array.from(letters, (letter) => hex(this.#codeOf(letter))).join('');
  }

  #codeOf(letter: string): number {
    const known = this.#codes.get(letter);
    if (known !== undefined) return known;
    const code = letter.length === 1 ? letter.charCodeAt(0) : this.#free++;
    if (code > 0xdfff && letter.length > 1) throw new Error('Too many rare letters');
    this.#codes.set(letter, code);
    return code;
  }

  /** Writes the font into the document, with the letters that were asked for until now. */
  addTo(document: mupdf.PDFDocument): mupdf.PDFObject {
    const entries = [...this.#codes].sort(([, one], [, other]) => one - other);
    const marks = entries.filter(([letter]) => isMark(letter));
    const signs = new Uint8Array(0x10000 * 2);
    for (const [, code] of marks) signs[code * 2 + 1] = MARK;
    const descriptor = document.addObject({
      Type: 'FontDescriptor',
      FontName: 'Unseen',
      // Symbolic: its letters are not those of a standard list.
      Flags: 4,
      FontBBox: [0, -BELOW * UNITS, SIGN_WIDTH * UNITS, ABOVE * UNITS],
      ItalicAngle: 0,
      Ascent: ABOVE * UNITS,
      Descent: -BELOW * UNITS,
      CapHeight: ABOVE * UNITS,
      StemV: 80,
      FontFile2: document.addStream(fontFile(), {}),
    });
    const inner = document.addObject({
      Type: 'Font',
      Subtype: 'CIDFontType2',
      BaseFont: 'Unseen',
      CIDSystemInfo: {
        Registry: document.newString('Adobe'),
        Ordering: document.newString('Identity'),
        Supplement: 0,
      },
      CIDToGIDMap: document.addStream(signs, {}),
      DW: SIGN_WIDTH * UNITS,
      W: marks.flatMap(([, code]) => [code, code, 0]),
      FontDescriptor: descriptor,
    });
    return document.addObject({
      Type: 'Font',
      Subtype: 'Type0',
      BaseFont: 'Unseen',
      Encoding: 'Identity-H',
      DescendantFonts: [inner],
      ToUnicode: document.addStream(tableOf(entries), {}),
    });
  }
}

const hex = (unit: number) => unit.toString(16).padStart(4, '0');

/** Which letter each code stands for. */
function tableOf(entries: readonly (readonly [string, number])[]): string {
  const lines = entries.map(([letter, code]) => {
    const units = Array.from({ length: letter.length }, (_, at) => hex(letter.charCodeAt(at)));
    return `<${hex(code)}> <${units.join('')}>`;
  });
  const parts = [
    '/CIDInit /ProcSet findresource begin',
    '12 dict begin',
    'begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
    '/CMapName /Adobe-Identity-UCS def',
    '/CMapType 2 def',
    '1 begincodespacerange',
    '<0000> <ffff>',
    'endcodespacerange',
  ];
  // A list may have a hundred lines at most.
  for (let at = 0; at < lines.length; at += 100) {
    const some = lines.slice(at, at + 100);
    parts.push(`${String(some.length)} beginbfchar`, ...some, 'endbfchar');
  }
  parts.push('endcmap', 'CMapName currentdict /CMap defineresource pop', 'end', 'end');
  return parts.join('\n');
}

/** A TrueType file with the two empty signs, and no table that a reader could do without. */
function fontFile(): Uint8Array {
  const [width, above, below] = [SIGN_WIDTH, ABOVE, -BELOW].map((share) => share * UNITS) as [
    number,
    number,
    number,
  ];
  const zeros = (count: number) => Array<number>(count).fill(0);
  // Each in units of 16 bits, in the order of their names, as the format wants.
  const tables: readonly (readonly [name: string, units: readonly number[]])[] = [
    ['cmap', [0, 1, 3, 1, 0, 12, 4, 24, 0, 2, 0, 0, 0, 0xffff, 0, 0xffff, 1, 0]],
    // One line there and back. It has no area, so nothing of it can ever show, but it has a height: PDFium
    // leaves out text whose signs have none on a page that is turned by a quarter.
    ['glyf', [1, 0, below, width, above, 1, 0, 0x0101, 0, width, below, above - below]],
    [
      'head',
      [
        ...[1, 0, 1, 0, 0, 0, 0x5f0f, 0x3cf5, 0, UNITS, ...zeros(8)],
        ...[0, below, width, above],
        ...[0, 8, 2, 0, 0],
      ],
    ],
    ['hhea', [1, 0, above, below, 0, width, 0, 0, width, 1, ...zeros(7), 2]],
    ['hmtx', [width, 0, 0, 0]],
    // In units of two bytes: the sign for letters, and nothing for marks.
    ['loca', [0, 12, 12]],
    ['maxp', [1, 0, 2, 2, 1, ...zeros(11)]],
  ];
  const head = 12 + tables.length * 16;
  const lengths = tables.map(([, units]) => units.length * 2);
  const padded = lengths.map((length) => Math.ceil(length / 4) * 4);
  const file = new DataView(new ArrayBuffer(padded.reduce((sum, one) => sum + one, head)));
  file.setUint32(0, 0x00010000);
  file.setUint16(4, tables.length);
  // How a reader halves its way through the list of tables: 4 is the largest power of 2 in 7.
  file.setUint16(6, 4 * 16);
  file.setUint16(8, 2);
  file.setUint16(10, (tables.length - 4) * 16);
  let offset = head;
  for (const [at, [name, units]] of tables.entries()) {
    const entry = 12 + at * 16;
    for (const [index, letter] of Array.from(name).entries())
      file.setUint8(entry + index, letter.charCodeAt(0));
    for (const [index, unit] of units.entries()) file.setUint16(offset + index * 2, unit & 0xffff);
    let sum = 0;
    for (let byte = 0; byte < (padded[at] ?? 0); byte += 4)
      sum = (sum + file.getUint32(offset + byte)) >>> 0;
    file.setUint32(entry + 4, sum);
    file.setUint32(entry + 8, offset);
    file.setUint32(entry + 12, lengths[at] ?? 0);
    offset += padded[at] ?? 0;
  }
  return new Uint8Array(file.buffer);
}
