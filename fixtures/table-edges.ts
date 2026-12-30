import { visualGlyphs, type Run } from './arabic.ts';
import { fontObject, hex4 } from './blocks.ts';
import { PdfBuilder } from './builder.ts';

/**
 * Tables whose edges say less than a person sees (docs/tools/pdf-to-blocks.md, "Tables"), in both directions:
 *
 * 1. A bill with lines around every row but the last, the total, and a loss in brackets. Below it a sentence.
 * 2. A table of words between lines across the page, whose head has one below it, and one of figures whose
 *    first column has no name.
 * 3. Tags that do not say that a heading stands over two columns, once with lines and names that stand
 *    upright below it, and once without.
 */
export function tableEdgesPdf(isArabic: boolean): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  const words = isArabic ? arabic : english;
  const glyphs: string[] = [];
  const codeOf = (glyph: string) => {
    if (!glyphs.includes(glyph)) glyphs.push(glyph);
    return hex4(glyphs.indexOf(glyph) + 1);
  };
  const glyphsOf = (text: string) =>
    visualGlyphs({ base: isArabic ? 'rtl' : 'ltr', runs: runsOf(text) });
  const widthOf = (text: string) => (glyphsOf(text).length * SIZE) / 2;
  /** Places are counted from the side at which lines begin. */
  const at = (from: number) => (isArabic ? RIGHT - from : LEFT + from);
  const show = (text: string, matrix: string, font: string) =>
    `BT /${font} ${String(SIZE)} Tf ${matrix} Tm <${glyphsOf(text).map(codeOf).join('')}> Tj ET`;
  /** At "from", or so that it ends there. */
  const say = (text: string, y: number, from: number, { font = 'F', isEnd = false } = {}) => {
    const begin = isEnd ? from - widthOf(text) : from;
    const x = isArabic ? at(begin) - widthOf(text) : at(begin);
    return show(text, `1 0 0 1 ${String(x)} ${String(HEIGHT - y)}`, font);
  };
  /** From the bottom up, in the middle of a column. */
  const upright = (text: string, bottom: number, from: number) =>
    show(text, `0 1 -1 0 ${String(at(from) + SIZE / 3)} ${String(HEIGHT - bottom)}`, 'F');
  const line = (from: number, y: number, to: number, toY: number) =>
    `${String(at(from))} ${String(HEIGHT - y)} m ${String(at(to))} ${String(HEIGHT - toY)} l S`;
  const isFigure = (text: string) => /^[-(]?[\d٠-٩]/.test(text);
  /** Figures end where their column ends, and words begin where it begins. */
  const cellAt = (text: string, y: number, column: Column, font = 'F') =>
    isFigure(text)
      ? say(text, y, column[1] - 8, { font, isEnd: true })
      : say(text, y, column[0] + 6, { font });

  const pages = [pdf.add(''), pdf.add(''), pdf.add('')];
  const contents: string[] = [];

  // The bill: every row in lines, and the total below them.
  const bill: string[] = [];
  const columns = columnsOf([215, 80, 80, 100]);
  const top = 130;
  bill.push(say(words.before, 100, 0));
  for (const [row, cells] of words.bill.entries())
    for (const [nth, text] of cells.entries())
      bill.push(cellAt(text, top + row * ROW + 16, columns[nth] ?? [0, 0], row === 0 ? 'B' : 'F'));
  const rows = words.bill.length - 1;
  for (let row = 0; row <= rows; row++) bill.push(line(0, top + row * ROW, WIDE, top + row * ROW));
  for (const x of [0, ...columns.map(([, end]) => end)])
    bill.push(line(x, top, x, top + rows * ROW));
  bill.push(say(words.after, top + (rows + 1) * ROW + 40, 0));
  contents.push(bill.join('\n'));

  // Between lines across the page, and with a first column that has no name.
  const between: string[] = [];
  const three = columnsOf([70, 130, 275]);
  const step = 15;
  for (const [row, cells] of words.kinds.entries())
    for (const [nth, text] of cells.entries())
      if (text !== '') between.push(say(text, 130 + row * step, (three[nth] ?? [0, 0])[0]));
  for (const y of [116, 134.5, 135 + (words.kinds.length - 1) * step])
    between.push(line(-4, y, 404, y));
  const four = columnsOf([200, 90, 90, 95]);
  for (const [row, cells] of words.loops.entries())
    for (const [nth, text] of cells.entries())
      if (text !== '')
        between.push(
          say(text, 330 + row * step, four[nth]?.[nth === 0 ? 0 : 1] ?? 0, { isEnd: nth > 0 }),
        );
  contents.push(between.join('\n'));

  // The tags of the last page.
  const root = pdf.add('');
  const marked: string[] = [];
  const own: string[] = [];
  const [, , page = ''] = pages;
  const hold = (name: string, parent: string, make: (self: string) => string[]) => {
    const self = pdf.add('');
    pdf.set(self, `<< /Type /StructElem /S /${name} /P ${parent} /K [${make(self).join(' ')}] >>`);
    return self;
  };
  const draw = (name: string, parent: string, content: string) => {
    const number = String(marked.length);
    own.push(`/${name} << /MCID ${number} >> BDC ${content} EMC`);
    const element = pdf.add(
      `<< /Type /StructElem /S /${name} /P ${parent} /Pg ${page} /K ${number} >>`,
    );
    marked.push(element);
    return element;
  };
  const besides = (content: string) => own.push(`/Artifact BMC ${content} EMC`);
  /** The middle of a heading, over one column or two. */
  const middle = (text: string, from: number, to: number) => (from + to - widthOf(text)) / 2;
  const five = columnsOf([155, 80, 80, 80, 80]);
  const span = (nth: number): Column => [five[nth * 2 + 1]?.[0] ?? 0, five[nth * 2 + 2]?.[1] ?? 0];
  const [first = '', ...years] = words.years;
  const headed = (y: number, table: string) =>
    hold('TR', table, (tr) => [
      draw('TH', tr, say(first, y, 6, { font: 'B' })),
      ...years.map((year, nth) =>
        draw('TH', tr, say(year, y, middle(year, ...span(nth)), { font: 'B' })),
      ),
    ]);
  const body = (from: number, table: string) =>
    words.halves.map((cells, row) =>
      hold('TR', table, (tr) =>
        cells.map((text, nth) =>
          draw('TD', tr, cellAt(text, from + row * ROW + 16, five[nth] ?? [0, 0])),
        ),
      ),
    );
  const [head, names, bottom] = [100, 124, 194];
  const drawn = hold('Table', root, (table) => [
    headed(head + 16, table),
    hold('TR', table, (tr) =>
      five
        .slice(1)
        .map(([from, to], nth) =>
          draw('TH', tr, upright(words.upright[nth % 2] ?? '', bottom - 6, (from + to) / 2)),
        ),
    ),
    ...body(bottom, table),
  ]);
  const end = bottom + words.halves.length * ROW;
  besides(
    [
      line(0, head, WIDE, head),
      line(five[1]?.[0] ?? 0, names, WIDE, names),
      ...[0, 1, 2, 3].map((row) => line(0, bottom + row * ROW, WIDE, bottom + row * ROW)),
      ...[0, five[1]?.[0] ?? 0, five[3]?.[0] ?? 0, WIDE].map((x) => line(x, head, x, end)),
      ...[2, 4].map((nth) => line(five[nth]?.[0] ?? 0, names, five[nth]?.[0] ?? 0, end)),
    ].join('\n'),
  );
  const plain = hold('Table', root, (table) => [headed(400, table), ...body(410, table)]);
  contents.push(own.join('\n'));

  const fonts = `/F ${fontObject(pdf, glyphs, 'Synthetic')} /B ${fontObject(pdf, glyphs, 'Synthetic-Bold')}`;
  for (const [nth, ref] of pages.entries()) {
    const stream = pdf.add('', Buffer.from(contents[nth] ?? '', 'latin1'));
    pdf.set(
      ref,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${String(HEIGHT)}] /Contents ${stream} ` +
        `${nth === 2 ? '/StructParents 0 ' : ''}/Resources << /Font << ${fonts} >> >> >>`,
    );
  }
  pdf.setPages(pages);
  pdf.set(
    root,
    `<< /Type /StructTreeRoot /K [${drawn} ${plain}] /ParentTree << /Nums [0 [${marked.join(' ')}]] >> >>`,
  );
  pdf.catalogue.push(`/StructTreeRoot ${root} /MarkInfo << /Marked true >>`);
  return pdf.build();
}

type Column = readonly [from: number, to: number];
type Rows = readonly (readonly string[])[];

const [LEFT, RIGHT, HEIGHT, SIZE, ROW] = [60, 535, 842, 11, 24];
const WIDE = RIGHT - LEFT;

function columnsOf(widths: readonly number[]): Column[] {
  let from = 0;
  return widths.map((width) => [from, (from += width)]);
}

/** Figures with their signs run from the left, also in Arabic. */
const runsOf = (text: string): Run[] =>
  (/\p{Lo}/u.test(text) ? (text.match(/[\d٠-٩]+|[^\d٠-٩]+/g) ?? []) : [text]).map((part) => ({
    text: part,
    dir: /\p{Lo}/u.test(part) ? 'rtl' : 'ltr',
  }));

interface Words {
  readonly before: string;
  readonly bill: Rows;
  readonly after: string;
  readonly kinds: Rows;
  readonly loops: Rows;
  readonly years: readonly string[];
  readonly upright: readonly string[];
  readonly halves: Rows;
}

const english: Words = {
  before: 'What the house on the hill costs for one week.',
  bill: [
    ['Item', 'Days', 'Each', 'Sum'],
    ['Hall', '5', '120.00', '600.00'],
    ['Garden', '2', '80.50', '161.00'],
    ['Less for members', '1', '150.25', '(150.25)'],
    ['Meals', '5', '48.10', '240.50'],
    ['', '', 'Total', '851.25'],
  ],
  after: 'Please pay within 30 days after the end of your stay.',
  kinds: [
    ['Sign', 'Kind', 'What it is'],
    ['xx1', 'number', 'a whole number'],
    ['000', 'object', 'points to a thing'],
    ['010', 'number', 'points to one with decimals'],
    ['100', 'string', 'points to some text'],
    ['110', 'yes, no,', 'one of a few words'],
    ['', 'or nothing', ''],
  ],
  loops: [
    ['', 'Loops', 'Trees', 'Time'],
    ['cube', '25', '27', '2.20'],
    ['morph', '5', '8', '2.86'],
    ['access-nbody', '8', '16', '4.19'],
    ['math-cordic', '2', '4', '4.92'],
  ],
  years: ['Region', '2025', '2026'],
  upright: ['Summer', 'Winter'],
  halves: [
    ['North', '1,210', '1,340', '1,225', '1,410'],
    ['South', '2,115', '1,980', '2,240', '2,035'],
    ['Coast', '3,020', '2,870', '3,105', '2,990'],
  ],
};

const arabic: Words = {
  before: 'ما يكلفه البيت على التل لأسبوع واحد.',
  bill: [
    ['البند', 'الأيام', 'السعر', 'المبلغ'],
    ['القاعة', '٥', '١٢٠٫٠٠', '٦٠٠٫٠٠'],
    ['الحديقة', '٢', '٨٠٫٥٠', '١٦١٫٠٠'],
    ['خصم الأعضاء', '١', '١٥٠٫٢٥', '(١٥٠٫٢٥)'],
    ['الوجبات', '٥', '٤٨٫١٠', '٢٤٠٫٥٠'],
    ['', '', 'المجموع', '٨٥١٫٢٥'],
  ],
  after: 'يرجى الدفع خلال 30 يوما بعد نهاية الإقامة.',
  kinds: [
    ['الرمز', 'النوع', 'المعنى'],
    ['xx1', 'رقم', 'عدد صحيح'],
    ['000', 'شيء', 'يشير إلى شيء'],
    ['010', 'رقم', 'يشير إلى عدد له كسور'],
    ['100', 'نص', 'يشير إلى نص ما'],
    ['110', 'نعم أو لا', 'كلمة من بضع كلمات'],
    ['', 'أو فارغ', ''],
  ],
  loops: [
    ['', 'الحلقات', 'الأشجار', 'الزمن'],
    ['المكعب', '25', '27', '2.20'],
    ['التحول', '5', '8', '2.86'],
    ['الأجسام', '8', '16', '4.19'],
    ['الحساب', '2', '4', '4.92'],
  ],
  years: ['المنطقة', '2025', '2026'],
  upright: ['صيف', 'شتاء'],
  halves: [
    ['الشمال', '1,210', '1,340', '1,225', '1,410'],
    ['الجنوب', '2,115', '1,980', '2,240', '2,035'],
    ['الساحل', '3,020', '2,870', '3,105', '2,990'],
  ],
};
