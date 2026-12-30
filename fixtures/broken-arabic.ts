import { readFileSync } from 'node:fs';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { arabicLines, visualGlyphs, type Broken } from './arabic.ts';
import { listTable, noNames, numberTable, sfnt, tablesOf } from './font-list.ts';

/** What the font itself still says about its signs, and what a repair can rest on. */
type Says =
  /** Its own list from letters to signs, as in most fonts that a program embeds whole. */
  | 'list'
  /** A name for each sign, in words that only few readers know, as "lamisolated". */
  | 'names'
  /** Its list has a second letter for each sign of lam, so that nobody can tell which is meant. */
  | 'both'
  /** Its list has the digits of Persian too, with one sign for those that look the same: all but 4, 5 and 6. */
  | 'digits'
  /** Nothing. */
  | 'nothing'
  /** Nothing either, and it is a font of one byte for each sign, as LibreOffice writes them. */
  | 'numbers';

export interface BrokenKind {
  readonly name: string;
  readonly title: string;
  readonly says: Says;
  readonly broken: Broken;
}

const letters = (glyph: string) => glyph.normalize('NFKC');
/** Letters with dots, and the sign of the font that stands for the dots. No line has that sign itself. */
const DOTTED = 'بتثنيقفةخذزش';
const DOTS = '\u0652';
/** What the table of Noto Naskh Arabic says of the shapes of these letters, once they are parted from their dots. */
const BARE: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Array.from('بتث', (letter) => [letter, '\u066E'])),
  ن: '\u06BA',
  ي: '\u0649',
  ق: '\u066F',
  ف: '\u06A1',
  ة: '\u06D5',
  خ: 'ح',
  ذ: 'د',
  ز: 'ر',
  ش: 'س',
};
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const isPair = (glyph: string) => Array.from(letters(glyph)).length > 1;

/** One made file for each way in which Arabic text comes out broken (docs/studies/arabic-text.md). */
export const brokenKinds: readonly BrokenKind[] = [
  { name: 'usual', title: 'as programs write it now', says: 'list', broken: {} },
  {
    name: 'one-sign',
    title: 'the same, a pair of letters as one sign',
    says: 'list',
    broken: { maps: (glyph) => (isPair(glyph) ? glyph : letters(glyph)) },
  },
  {
    name: 'shapes',
    title: 'shapes instead of letters',
    says: 'list',
    broken: { maps: (glyph) => glyph },
  },
  { name: 'no-table', title: 'no table', says: 'list', broken: { maps: () => undefined } },
  {
    name: 'no-table-names',
    title: 'no table, but names',
    says: 'names',
    broken: { maps: () => undefined },
  },
  {
    name: 'no-table-nothing',
    title: 'no table, and a font that says nothing',
    says: 'nothing',
    broken: { maps: () => undefined },
  },
  {
    name: 'wrong-letter',
    title: 'a wrong letter in the table',
    says: 'list',
    broken: { maps: (glyph) => (letters(glyph) === 'ل' ? 'ك' : letters(glyph)) },
  },
  {
    name: 'lost-letter',
    title: 'a pair that lost its first letter',
    says: 'names',
    broken: { maps: (glyph) => letters(glyph).slice(-1) },
  },
  {
    name: 'contradiction',
    title: 'a wrong letter, and a font that contradicts itself',
    says: 'both',
    broken: { maps: (glyph) => (letters(glyph) === 'ل' ? 'ك' : letters(glyph)) },
  },
  {
    name: 'digits',
    title: 'digits that the table calls Latin, and the font Arabic and Persian',
    says: 'digits',
    broken: {
      maps: (glyph) => {
        const digit = ARABIC_DIGITS.indexOf(glyph);
        return digit < 0 ? letters(glyph) : String(digit);
      },
    },
  },
  { name: 'apart', title: 'letters apart', says: 'list', broken: { gap: 350 } },
  {
    name: 'from-right',
    title: 'written from the right, letter by letter',
    says: 'list',
    broken: { isFromRight: true },
  },
  { name: 'office', title: 'as LibreOffice writes it', says: 'numbers', broken: {} },
  {
    name: 'office-no-table',
    title: 'as LibreOffice writes it, without its table',
    says: 'numbers',
    broken: { maps: () => undefined },
  },
  {
    name: 'printed',
    title: 'as a browser prints it, with a label around most letters',
    says: 'nothing',
    broken: { maps: (glyph) => glyph, isLabelled: true },
  },
  {
    name: 'printed-dots',
    title: 'as a browser prints a font that draws dots by themselves',
    says: 'nothing',
    // Only the label around both says what they are together. Skia writes 0 for what it does not know.
    broken: { maps: (glyph) => (DOTTED.includes(letters(glyph)) ? '\0' : glyph), dotted: DOTTED },
  },
  {
    name: 'printed-bare',
    title: 'the same, where the table names the shapes without their dots',
    says: 'nothing',
    broken: {
      maps: (glyph) => BARE[letters(glyph)] ?? glyph,
      dotted: DOTTED,
      isLabelled: true,
    },
  },
];

export const brokenKind = (name: string): BrokenKind => {
  const found = brokenKinds.find((kind) => kind.name === name);
  if (found === undefined) throw new Error(`No kind ${name}`);
  return found;
};

/** A made file, opened so that a test can change it. */
export function opened(file: Uint8Array): mupdf.PDFDocument {
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  return document;
}

/**
 * The lines of "arabicLines", drawn with a font that is in the file, on so many pages. The page looks the
 * same whatever the table of the font says.
 */
export function brokenArabicPdf(
  {
    says,
    broken: { maps = letters, gap, isFromRight, dotted = '', isLabelled },
  }: Pick<BrokenKind, 'says' | 'broken'>,
  pages = 1,
): Uint8Array<ArrayBuffer> {
  const document = new mupdf.PDFDocument();
  try {
    const file = readFileSync(fontFiles.arabic);
    const whole = new mupdf.Font('Whole', file);
    const lines = arabicLines.map(visualGlyphs);
    const isDotted = (glyph: string) => dotted.includes(letters(glyph));
    const glyphs = [...new Set([...lines.flat(), ...(dotted === '' ? [] : [DOTS])])];
    const signs = glyphs.map((glyph) => whole.encodeCharacter(glyph));
    const isSimple = says === 'names' || says === 'numbers';
    // Without a list for letters the font still has the same signs in the same places.
    const { cmap, ...tables } = tablesOf(file);
    const hasTwo = says === 'both' || says === 'digits';
    const own = hasTwo
      ? listWithTwo(glyphs, signs, says)
      : signs.map((sign, at) => [0xf001 + at, 0xf001 + at, sign] as const);
    const list = says === 'numbers' ? numberTable(signs) : listTable(own, 4, hasTwo ? 1 : 0);
    const font = new mupdf.Font(
      'Broken',
      cmap === undefined || says === 'list'
        ? file
        : sfnt({ cmap: list, ...tables, ...(says === 'numbers' && { post: noNames }) }),
    );
    const codes = new Map(glyphs.map((glyph, at) => [glyph, isSimple ? at + 1 : (signs[at] ?? 0)]));
    const digits = isSimple ? 2 : 4;
    const code = (glyph: string) => (codes.get(glyph) ?? 0).toString(16).padStart(digits, '0');

    let dictionary = document.addFont(font);
    if (isSimple) {
      const descriptor = dictionary.get('DescendantFonts', 0, 'FontDescriptor');
      dictionary = document.addObject({
        FirstChar: 1,
        LastChar: glyphs.length,
        Widths: signs.map((sign) => font.advanceGlyph(sign) * 1000),
      });
      const names = glyphs.map((glyph) => document.newName(nameOf(glyph)));
      if (says === 'names') dictionary.put('Encoding', { Differences: [1, ...names] });
      for (const [key, name] of [
        ['Type', 'Font'],
        ['Subtype', 'TrueType'],
        ['BaseFont', 'Broken'],
      ] as const)
        dictionary.put(key, document.newName(name));
      // The numbers mean what the font says, not letters.
      descriptor.put('Flags', 4);
      dictionary.put('FontDescriptor', descriptor);
    }
    const entries = glyphs.flatMap((glyph) => {
      const target = glyph === DOTS ? '\0' : maps(glyph);
      return target === undefined ? [] : [`<${code(glyph)}> <${hex(target)}>`];
    });
    if (entries.length === 0) dictionary.delete('ToUnicode');
    else dictionary.put('ToUnicode', document.addStream(tableOf(entries, digits), {}));

    const shows = lines.map((line, index) => {
      const y = String(720 - index * 40);
      if (isFromRight === true) {
        let x = 60;
        const places = line.map((glyph) => {
          const at = x;
          x += whole.advanceGlyph(whole.encodeCharacter(glyph)) * 18;
          return `1 0 0 1 ${at.toFixed(2)} ${y} Tm <${code(glyph)}> Tj`;
        });
        return places.reverse().join('\n');
      }
      if (dotted !== '' || isLabelled === true) {
        const label = (glyph: string) => `/Span <</ActualText <FEFF${hex(letters(glyph))}>>> BDC`;
        // With vowel marks, one label stands around a letter and its marks, which are drawn first.
        if (dotted !== '' && isLabelled === true) {
          const groups = line.join('').match(/\p{M}*\P{M}/gu) ?? [];
          const drawn = groups.map((group) => {
            const glyph = group.slice(-1);
            const signs = isDotted(glyph)
              ? Array.from(group.slice(0, -1) + DOTS + glyph)
              : Array.from(group);
            const shown = signs.map((sign) => `<${code(sign)}> Tj`).join(' ');
            return `${label(Array.from(group).reverse().join(''))}\n${shown}\nEMC`;
          });
          return `1 0 0 1 60 ${y} Tm ${drawn.join('\n')}`;
        }
        const signs = line.map((glyph) => {
          const own = `<${code(glyph)}> Tj`;
          if (isDotted(glyph)) return `${label(glyph)}\n<${code(DOTS)}> Tj ${own}\nEMC`;
          // A letter that stands alone has no other shape, and gets no label.
          const isShape = isLabelled === true && glyph !== letters(glyph);
          return isShape ? `${label(glyph)}\n${own}\nEMC` : own;
        });
        return `1 0 0 1 60 ${y} Tm ${signs.join('\n')}`;
      }
      const between = gap === undefined ? '' : String(-gap);
      return `1 0 0 1 60 ${y} Tm [${line.map((glyph) => `<${code(glyph)}>`).join(between)}] TJ`;
    });
    const resources = document.addObject({ Font: { F: dictionary } });
    for (let at = 0; at < pages; at++)
      document.insertPage(
        -1,
        document.addPage([0, 0, 612, 792], 0, resources, `BT /F 18 Tf ${shows.join('\n')} ET`),
      );
    return new Uint8Array(document.saveToBuffer('garbage,compress').asUint8Array());
  } finally {
    document.destroy();
  }
}

/** A list of these signs, in which those of lam also serve for veh, or most digits for those of Persian. */
function listWithTwo(glyphs: readonly string[], signs: readonly number[], says: 'both' | 'digits') {
  const VEH = 0xfb6a;
  let more = 0;
  const otherOf = (glyph: string) => {
    if (says === 'both') return letters(glyph) === 'ل' ? VEH + more++ : undefined;
    const digit = ARABIC_DIGITS.indexOf(glyph);
    return digit < 0 || (digit >= 4 && digit <= 6) ? undefined : 0x6f0 + digit;
  };
  return glyphs
    .flatMap((glyph, at) => {
      const [code, sign] = [glyph.charCodeAt(0), signs[at] ?? 0];
      const own = [code, code, sign] as const;
      const other = otherOf(glyph);
      return other === undefined ? [own] : [own, [other, other, sign] as const];
    })
    .sort(([one], [other]) => one - other);
}

const hex = (text: string) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).padStart(4, '0'),
  ).join('');

const LETTERS =
  'hamza alefwithmaddaabove alefwithhamzaabove wawwithhamzaabove alefwithhamzabelow yehwithhamzaabove ' +
  'alef beh tehmarbuta teh theh jeem hah khah dal thal reh zain seen sheen sad dad tah zah ain ghain ' +
  // Five numbers that no letter has.
  '- - - - - tatweel feh qaf kaf lam meem noon heh waw alefmaksura yeh fathatan dammatan kasratan fatha ' +
  'damma kasra shadda sukun';
const DIGITS = 'zero one two three four five six seven eight nine'.split(' ');
const OTHERS = new Map([
  [' ', 'space'],
  [',', 'comma'],
  ['.', 'period'],
]);

/** The name of a sign as the constitution of the WHO has them: "tehmarbutafinal". */
function nameOf(glyph: string): string {
  const [own = '', ...more] = Array.from(letters(glyph), (letter) => {
    const code = letter.charCodeAt(0);
    if (letter >= '0' && letter <= '9') return DIGITS[Number(letter)] ?? '';
    if (code >= 0x660 && code <= 0x669) return `arabicindicdigit${DIGITS[code - 0x660] ?? ''}`;
    return LETTERS.split(' ')[code - 0x621] ?? OTHERS.get(letter) ?? letter;
  });
  const shape = glyph.charCodeAt(0);
  if (shape < 0xfe80) return own;
  let form = 0;
  while (letters(String.fromCharCode(shape - form - 1)) === letters(glyph)) form++;
  const name = [own, ...more].join('with');
  return `${name}${['isolated', 'final', 'initial', 'medial'][form] ?? ''}`;
}

function tableOf(entries: readonly string[], digits: number): string {
  if (entries.length > 100) throw new Error('A bfchar block holds at most 100 entries');
  return `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <${'0'.repeat(digits)}> <${'F'.repeat(digits)}> endcodespacerange
${String(entries.length)} beginbfchar\n${entries.join('\n')}\nendbfchar
endcmap end end`;
}
