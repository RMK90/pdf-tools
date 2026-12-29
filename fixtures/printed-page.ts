import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { visualGlyphs, type Run } from './arabic.ts';

/** What Chrome writes on A4, digit by digit: the box of the page, and the size of a dot. */
const [WIDTH, HEIGHT, DOT] = ['594.95996', '841.91998', '.23999999'];

type Font = 'cairo' | 'vazirmatn';
interface Text {
  readonly text: string;
  readonly size: number;
  /** Where the line ends on the right, and how far down it stands, in the pixels of a web page. */
  readonly right: number;
  readonly top: number;
  readonly font: Font;
}
interface PrintedPage {
  readonly name: string;
  readonly texts: readonly Text[];
  /** Lines of a table: left, top, width and height. */
  readonly rules: readonly (readonly [number, number, number, number])[];
}

const body = (lines: readonly string[], top: number, font: Font): Text[] =>
  lines.map((text, at) => ({ text, size: 16, right: 700, top: top + at * 34, font }));
const cells = (rows: readonly (readonly [string, string])[], top: number): Text[] =>
  rows.flatMap(([name, count], at) =>
    [name, count].map((text, column): Text => ({
      text,
      size: 14,
      right: column === 0 ? 690 : 440,
      top: top + at * 30,
      font: 'vazirmatn',
    })),
  );

export const printedPages: readonly PrintedPage[] = [
  {
    name: 'cairo',
    texts: body(
      [
        'تقرير الإدارة عن أعمال المكتبة العامة خلال السنة الماضية',
        'زار المكتبة أكثر من 48250 شخصا، وهو عدد أكبر مما كان متوقعا',
        'لا يمكن استعارة أكثر من ثلاثة كتب في وقت واحد',
        'افتتحت القاعة الجديدة بتاريخ 14/03/2025 بحضور الطلاب والآباء',
        'بلغت تكلفة الأثاث والأجهزة 7,600 دينار على ثلاث مراحل',
        'يستطيع الزائر أن يتصل بشبكة Internet مجانا طوال ساعات العمل',
      ],
      60,
      'cairo',
    ),
    rules: [],
  },
  {
    name: 'mixed',
    texts: [
      { text: 'تقرير المكتبة', size: 30, right: 700, top: 70, font: 'cairo' },
      ...body(
        ['زار المكتبة أكثر من 48250 شخصا', 'لا يمكن استعارة أكثر من ثلاثة كتب'],
        130,
        'cairo',
      ),
      ...cells(
        [
          ['البند', 'العدد'],
          ['كتب الأطفال', '1,250'],
          ['لوازم المكتبة', '300'],
        ],
        220,
      ),
      ...body(['• الأول', '• الثلاثاء 14/03/2025', '• Internet مجانا'], 340, 'vazirmatn'),
    ],
    rules: [0, 1, 2, 3].flatMap((at) => [[300, 200 + at * 30, 400, 1] as const]),
  },
];

const letters = (glyph: string) => glyph.normalize('NFKC');
const hex = (text: string) =>
  Array.from({ length: text.length }, (_, at) =>
    text.charCodeAt(at).toString(16).toUpperCase().padStart(4, '0'),
  ).join('');

/** Numbers and Latin words run from the left, all else from the right. */
const runsOf = (text: string): Run[] =>
  (text.match(/[\dA-Za-z][\dA-Za-z/,.]*|[^\dA-Za-z]+/g) ?? []).map((run) => ({
    text: run,
    dir: /^[\dA-Za-z]/.test(run) ? 'ltr' : 'rtl',
  }));

/**
 * A page as Chrome prints it to a file on A4: sign by sign from the left, a label for copying around each
 * letter whose table names its shape, and numbers with more digits than MuPDF writes back.
 */
export function printedPdf({ texts, rules }: PrintedPage): Uint8Array<ArrayBuffer> {
  const document = new mupdf.PDFDocument();
  try {
    const files: Record<Font, string> = {
      cairo: createRequire(import.meta.url).resolve(
        '@expo-google-fonts/cairo/400Regular/Cairo_400Regular.ttf',
      ),
      vazirmatn: fontFiles.arabic,
    };
    const fonts = new Map<
      Font,
      { readonly font: mupdf.Font; readonly codes: Map<string, number> }
    >();
    const fontOf = (name: Font) => {
      const known = fonts.get(name);
      if (known !== undefined) return known;
      const font = new mupdf.Font(name, readFileSync(files[name]));
      const own = { font, codes: new Map<string, number>() };
      fonts.set(name, own);
      return own;
    };
    const shows = texts.map(({ text, size, right, top, font: name }, at) => {
      const { font, codes } = fontOf(name);
      const signs = visualGlyphs({ base: 'rtl', runs: runsOf(text) }).map((glyph) => {
        const sign = font.encodeCharacter(glyph) || font.encodeCharacter(letters(glyph));
        codes.set(glyph, sign);
        return { glyph, sign, width: font.advanceGlyph(sign) * size };
      });
      const left = right - signs.reduce((sum, { width }) => sum + width, 0);
      let before = 0;
      const operators = signs.map(({ glyph, sign, width }, place) => {
        const move =
          place === 0
            ? `1 0 0 -1 ${left.toFixed(6)} ${String(top)} Tm`
            : `${before.toFixed(7)} 0 Td`;
        before = width;
        const show = `${move} <${sign.toString(16).toUpperCase().padStart(4, '0')}> Tj`;
        return glyph === letters(glyph)
          ? show
          : `/Span<</ActualText <FEFF${hex(letters(glyph))}> >> BDC\n${show}\nEMC`;
      });
      return `/NonStruct <</MCID ${String(at)} >>BDC\nBT\n/ReversedChars BMC\n/${name} ${String(size)} Tf\n${operators.join('\n')}\nEMC\nET\nEMC`;
    });
    const resources = { Font: document.newDictionary() };
    for (const [name, { font, codes }] of fonts) {
      const own = document.addFont(font);
      // One entry for each sign, the shape before the letter, as Skia takes it from the list of the font.
      const entries = new Map([...codes].map(([glyph, sign]) => [sign, glyph]));
      own.put('ToUnicode', document.addStream(tableOf(entries), {}));
      resources.Font.put(name, own);
    }
    const lines = rules.map((rule) => `${rule.join(' ')} re\nf`);
    const content = `${DOT} 0 0 -${DOT} 0 ${HEIGHT} cm\nq\n3.125 0 0 3.125 0 0 cm\n${[...lines, ...shows].join('\n')}\nQ\n`;
    document.insertPage(
      -1,
      document.addPage(
        [0, 0, Number(WIDTH), Number(HEIGHT)],
        0,
        document.addObject(resources),
        content,
      ),
    );
    const page = document.findPage(0);
    // A name of as many letters, to be found in the saved file: the engine would round the numbers.
    const box = `[0 0 ${WIDTH} ${HEIGHT}]`;
    page.put('MediaBox', document.newName('B'.repeat(box.length - 1)));
    const file = document.saveToBuffer('compress').asUint8Array().slice();
    const at = Buffer.from(file).indexOf(`/${'B'.repeat(box.length - 1)}`);
    if (at < 0) throw new Error('The box of the page is not in the file');
    file.set(Buffer.from(box), at);
    return new Uint8Array(file);
  } finally {
    document.destroy();
  }
}

function tableOf(entries: ReadonlyMap<number, string>): string {
  const all = [...entries].sort(([one], [other]) => one - other);
  const blocks: string[] = [];
  for (let at = 0; at < all.length; at += 100) {
    const some = all
      .slice(at, at + 100)
      .map(
        ([sign, glyph]) => `<${sign.toString(16).toUpperCase().padStart(4, '0')}> <${hex(glyph)}>`,
      );
    blocks.push(`${String(some.length)} beginbfchar\n${some.join('\n')}\nendbfchar`);
  }
  return `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
${blocks.join('\n')}
endcmap end end`;
}
