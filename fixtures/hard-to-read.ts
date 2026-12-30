import { readFileSync } from 'node:fs';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { shape } from './arabic.ts';

/** Signs that stand beside each other, from left to right as the page shows them. */
interface Piece {
  readonly seen: string;
  readonly x: number;
  readonly y: number;
  readonly size?: number;
}

export interface HardPage {
  readonly name: string;
  readonly pieces: readonly Piece[];
  /** What the table of the font says of a sign, where it is not the letter itself. */
  readonly says?: Readonly<Record<string, string>>;
  /** Signs that the font gives no width. */
  readonly flat?: string;
}

/** An Arabic text as it is seen, in the shapes that its letters have in a word. */
const seen = (text: string) => shape(text).reverse().join('');

/** Pages of public files that were read wrong, made again as small as they can be (docs/tools/pdf-to-text.md). */
export const hardPages: readonly HardPage[] = [
  {
    // As the World Health Organization writes them: the comma of a number has the name of a low quotation mark.
    name: 'low-marks',
    says: { ',': '\u201A' },
    pieces: [
      { seen: `${seen(' مليون')}٢٤,٤${seen('إنقاذ ')}`, x: 60, y: 720 },
      { seen: '١٣٢٨,٩', x: 60, y: 690 },
      { seen: seen('المجموع'), x: 200, y: 690 },
    ],
  },
  {
    // A space between the thousands and the rest, in a sentence and beside another number of a row.
    name: 'thousands',
    pieces: [
      { seen: `${seen(' مليون')}7 027${seen('إلى ')}`, x: 60, y: 720 },
      { seen: '1 468,6 4 968,2', x: 60, y: 690 },
      { seen: seen('المجموع'), x: 200, y: 690 },
      { seen: `+41 22 338 91 11${seen('الهاتف: ')}`, x: 60, y: 660 },
    ],
  },
  {
    // A text and its second drawing, which is a little wider: at the end of the line they are far apart.
    name: 'twice',
    pieces: [
      { seen: 'World liquid fuels production and consumption balance', x: 60, y: 720, size: 12 },
      {
        seen: 'World liquid fuels production and consumption balance',
        x: 61,
        y: 719.6,
        size: 12.4,
      },
      { seen: seen('حالة الأمن الغذائي في العالم'), x: 60, y: 690, size: 14 },
      { seen: seen('حالة الأمن الغذائي في العالم'), x: 60, y: 690, size: 14 },
    ],
  },
  {
    // As the statistics of Jordan have them: the last letter without a width, off the line of its word.
    name: 'off-the-line',
    flat: '\uFEF1',
    pieces: [
      { seen: seen('المملكة'), x: 60, y: 720 },
      { seen: '\uFED1', x: 104, y: 720 },
      { seen: '\uFEF1', x: 108, y: 716.4 },
      { seen: seen('عددها'), x: 119, y: 720 },
      { seen: seen('حوالى'), x: 60, y: 690 },
      { seen: '\uFEF1', x: 61, y: 686.4 },
    ],
  },
];

/** The pieces drawn with a font that is in the file, one after the other. */
export function hardPdf({ pieces, says = {}, flat = '' }: HardPage): Uint8Array<ArrayBuffer> {
  const document = new mupdf.PDFDocument();
  try {
    const font = new mupdf.Font('Hard', readFileSync(fontFiles.arabic));
    const signs = [...new Set(pieces.flatMap((piece) => Array.from(piece.seen)))];
    const code = (sign: string) => font.encodeCharacter(sign).toString(16).padStart(4, '0');
    const entries = signs.map(
      (sign) => `<${code(sign)}> <${hex(says[sign] ?? sign.normalize('NFKC'))}>`,
    );
    const dictionary = document.addFont(font);
    dictionary.put('ToUnicode', document.addStream(tableOf(entries), {}));
    if (flat !== '') {
      const widths = signs
        .map((sign) => [font.encodeCharacter(sign), flat.includes(sign) ? 0 : 1] as const)
        .sort(([one], [other]) => one - other)
        .flatMap(([glyph, isWide]) => [glyph, [font.advanceGlyph(glyph) * 1000 * isWide]]);
      dictionary.get('DescendantFonts', 0).put('W', widths);
    }
    const shows = pieces.map(
      ({ seen: text, x, y, size = 12 }) =>
        `/F ${String(size)} Tf 1 0 0 1 ${String(x)} ${String(y)} Tm <${Array.from(text, code).join('')}> Tj`,
    );
    const resources = document.addObject({ Font: { F: dictionary } });
    const content = `BT ${shows.join('\n')} ET`;
    document.insertPage(-1, document.addPage([0, 0, 595, 842], 0, resources, content));
    return new Uint8Array(document.saveToBuffer('garbage,compress').asUint8Array());
  } finally {
    document.destroy();
  }
}

const hex = (text: string) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).padStart(4, '0'),
  ).join('');

const tableOf = (entries: readonly string[]) => `/CIDInit /ProcSet findresource begin
12 dict begin begincmap /CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${String(entries.length)} beginbfchar\n${entries.join('\n')}\nendbfchar
endcmap end end`;
