import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';

/**
 * How wide the letters of the fonts are that come with Word, for "fonts.ts" of the writer that keeps the
 * layout (docs/tools/docx.md, "Fonts"). Only these numbers are taken: no font is copied, embedded or shipped.
 * Needs a computer with these fonts, and is run by hand after a change of the list.
 *
 *   node scripts/word/font-widths.ts [folder of the fonts]
 */
const folder = process.argv[2] ?? 'C:/Windows/Fonts';
const target = path.resolve(
  import.meta.dirname,
  '../../packages/pdf-core/src/docx/layout/font-widths.ts',
);

/** The file of the regular, the bold and the italic letters. The digits and signs are in all of them. */
const FONTS = {
  Arial: ['arial.ttf', 'arialbd.ttf', 'ariali.ttf'],
  Calibri: ['calibri.ttf', 'calibrib.ttf', 'calibrii.ttf'],
  Verdana: ['verdana.ttf', 'verdanab.ttf', 'verdanai.ttf'],
  Tahoma: ['tahoma.ttf', 'tahomabd.ttf', 'tahoma.ttf'],
  'Trebuchet MS': ['trebuc.ttf', 'trebucbd.ttf', 'trebucit.ttf'],
  'Times New Roman': ['times.ttf', 'timesbd.ttf', 'timesi.ttf'],
  Cambria: ['cambria.ttc', 'cambriab.ttf', 'cambriai.ttf'],
  Georgia: ['georgia.ttf', 'georgiab.ttf', 'georgiai.ttf'],
  'Courier New': ['cour.ttf', 'courbd.ttf', 'couri.ttf'],
  Consolas: ['consola.ttf', 'consolab.ttf', 'consolai.ttf'],
} as const;
const LETTERS =
  Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join('') +
  '\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026€£§©®°·×«»ßæøœÆØŒłŁđıαβγδεμπσωΔΣΩабвгдежзийклмнопрстуфхцчшщъыьэюя';
/** Letters as they stand alone, at the end, at the beginning and in the middle of a word. */
const [FIRST_SHAPE, LAST_SHAPE] = [0xfe80, 0xfefc];
const ARABIC_SIGNS = '،؛؟ـ٠١٢٣٤٥٦٧٨٩٪٫٬';

function widthsOf(file: string, signs: readonly number[]): number[] {
  const font = new mupdf.Font(file, readFileSync(path.join(folder, file)));
  try {
    return signs.map((sign) => {
      const glyph = font.encodeCharacter(sign);
      return glyph === 0 ? 0 : Math.round(font.advanceGlyph(glyph) * 1000);
    });
  } finally {
    font.destroy();
  }
}
const codes = (text: string) => Array.from(text, (sign) => sign.codePointAt(0) ?? 0);
const shapes = [
  ...Array.from({ length: LAST_SHAPE - FIRST_SHAPE + 1 }, (_, at) => FIRST_SHAPE + at),
  ...codes(ARABIC_SIGNS),
];
const WITH_ARABIC = ['Arial', 'Times New Roman', 'Tahoma'] as const;
const line = (name: string, all: readonly number[][]) =>
  `  '${name}': [${all.map((one) => `'${one.join(' ')}'`).join(', ')}],`;

writeFileSync(
  target,
  `/** Written by "scripts/word/font-widths.ts". Do not edit. In thousandths of the size; 0: the font lacks it. */
/* prettier-ignore */
export const LETTERS = ${JSON.stringify(LETTERS)};
/** After the shapes of Arabic letters, U+FE80 to U+FEFC. */
export const ARABIC_SIGNS = ${JSON.stringify(ARABIC_SIGNS)};
/** Regular, bold and italic, each letter as in LETTERS. */
/* prettier-ignore */
export const latinWidths = {
${Object.entries(FONTS)
  .map(([name, files]) =>
    line(
      name,
      files.map((file) => widthsOf(file, codes(LETTERS))),
    ),
  )
  .join('\n')}
} as const;
/** Regular and bold, each shape from U+FE80 on, then the signs. */
/* prettier-ignore */
export const arabicWidths = {
${WITH_ARABIC.map((name) =>
  line(
    name,
    FONTS[name].slice(0, 2).map((file) => widthsOf(file, shapes)),
  ),
).join('\n')}
} as const;
`,
);
