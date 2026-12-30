import { readFileSync } from 'node:fs';
import * as mupdf from 'mupdf';
import { fontFiles } from '@pdf-tools/pdf-core/node';
import { visualGlyphs, type Run } from './arabic.ts';

/**
 * Files whose look matters: what stands at the top and at the foot of every page, shades and lines of tables,
 * columns, places. For the yardstick of PDF to Word (docs/tools/pdf-to-word.md, "How alike the pages are").
 * All of it is made up.
 */
export const layouts = {
  /** A table of benefits over five pages, as a company gives it to its people. */
  benefits: () => benefitsPdf(),
  /** Two pages with a letterhead, a striped table and a total under a line. */
  letter: () => letterPdf(english),
  'letter-arabic': () => letterPdf(arabic),
  /** Two pages with what Word cannot draw: a mark of curves, boxes to tick, bars. A number beside the footer. */
  bill: () => billPdf(),
  /** Two pages in two columns, under a title that runs over both. */
  paper: () => paperPdf(),
} as const;
export type LayoutName = keyof typeof layouts;

const [WIDTH, HEIGHT] = [595, 842];
type Colour = readonly [red: number, green: number, blue: number];
const BLACK: Colour = [0, 0, 0];
const WHITE: Colour = [1, 1, 1];
const BLUE: Colour = [0.12, 0.31, 0.47];
const GREY: Colour = [0.85, 0.85, 0.85];

const latinFonts = {
  sans: 'Helvetica',
  sansBold: 'Helvetica-Bold',
  serif: 'Times-Roman',
  serifBold: 'Times-Bold',
  serifItalic: 'Times-Italic',
} as const;
type FontName = keyof typeof latinFonts | 'arabic' | 'arabicBold';

interface Style {
  readonly font?: FontName;
  readonly size?: number;
  readonly colour?: Colour;
  /** Which part of the text stands at "x". */
  readonly align?: 'left' | 'center' | 'right';
  /** Spaces are made wider until the line is as wide as this. */
  readonly fill?: number;
}

const isArabic = (font: FontName): font is 'arabic' | 'arabicBold' => font.startsWith('arabic');
const letters = (glyph: string) => glyph.normalize('NFKC');
const n = (value: number) => String(Math.round(value * 1000) / 1000);
/** Numbers and Latin words run from the left, all else from the right. */
const arabicRuns = (text: string): Run[] =>
  (text.match(/[\dA-Za-z+][\dA-Za-z/,.@-]*|[^\dA-Za-z+]+/g) ?? []).map((run) => ({
    text: run,
    dir: /^[\dA-Za-z+]/.test(run) ? 'ltr' : 'rtl',
  }));

/** Writes pages by hand. "y" is counted from the top, and is where the letters stand. */
class Sheets {
  readonly #document = new mupdf.PDFDocument();
  readonly #fonts = new Map<FontName, { font: mupdf.Font; ref: mupdf.PDFObject }>();
  readonly #pages: string[][] = [];
  readonly #logo = this.#document.addImage(logo());

  get count() {
    return this.#pages.length;
  }

  page() {
    this.#pages.push([]);
  }

  put(content: string, page = this.#pages.length - 1) {
    this.#pages[page]?.push(content);
  }

  #font(name: FontName) {
    const known = this.#fonts.get(name);
    if (known !== undefined) return known;
    const font = isArabic(name)
      ? new mupdf.Font(name, readFileSync(fontFiles[name]))
      : new mupdf.Font(latinFonts[name]);
    const ref = isArabic(name) ? this.#document.addFont(font) : this.#document.addSimpleFont(font);
    const own = { font, ref };
    this.#fonts.set(name, own);
    return own;
  }

  #signs(text: string, name: FontName) {
    const { font } = this.#font(name);
    const glyphs = isArabic(name)
      ? visualGlyphs({ base: 'rtl', runs: arabicRuns(text) })
      : Array.from(text);
    return glyphs.map((glyph) => {
      const sign = font.encodeCharacter(glyph) || font.encodeCharacter(letters(glyph));
      return { glyph, sign, width: font.advanceGlyph(sign) };
    });
  }

  width(text: string, { font = 'sans', size = 10 }: Style = {}) {
    return this.#signs(text, font).reduce((sum, { width }) => sum + width, 0) * size;
  }

  say(text: string, x: number, y: number, style: Style = {}, page?: number) {
    const { font = 'sans', size = 10, colour = BLACK, align = 'left', fill } = style;
    const own = this.width(text, style);
    const left = x - { left: 0, center: own / 2, right: own }[align];
    const spaces = text.split(' ').length - 1;
    const room = fill === undefined || spaces === 0 ? 0 : (fill - own) / spaces;
    const shown = isArabic(font)
      ? `<${this.#signs(text, font)
          .map(({ sign }) => sign.toString(16).padStart(4, '0'))
          .join('')}>`
      : `(${text.replace(/[\\()]/g, '\\$&').replaceAll('•', '\\225')})`;
    this.put(
      `BT ${colour.map(n).join(' ')} rg /${font} ${n(size)} Tf ${n(room)} Tw ${n(left)} ${n(HEIGHT - y)} Td ${shown} Tj ET`,
      page,
    );
  }

  /** The lines of a text in a room of this width. */
  lines(text: string, width: number, style: Style, indent = 0): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line === '' ? word : `${line} ${word}`;
      if (line !== '' && this.width(longer, style) > width - (lines.length === 0 ? indent : 0)) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    return line === '' ? lines : [...lines, line];
  }

  box(left: number, top: number, right: number, bottom: number, colour: Colour, page?: number) {
    this.put(
      `${colour.map(n).join(' ')} rg ${n(left)} ${n(HEIGHT - bottom)} ${n(right - left)} ${n(bottom - top)} re f`,
      page,
    );
  }

  line(left: number, y: number, right: number, width = 0.75, colour = BLACK, page?: number) {
    this.put(
      `${colour.map(n).join(' ')} RG ${n(width)} w ${n(left)} ${n(HEIGHT - y)} m ${n(right)} ${n(HEIGHT - y)} l S`,
      page,
    );
  }

  logo(left: number, top: number, width: number, page?: number) {
    const height = width / 3;
    this.put(
      `q ${n(width)} 0 0 ${n(height)} ${n(left)} ${n(HEIGHT - top - height)} cm /Logo Do Q`,
      page,
    );
  }

  file(): Uint8Array<ArrayBuffer> {
    try {
      const fonts = this.#document.newDictionary();
      for (const [name, { ref }] of this.#fonts) fonts.put(name, ref);
      const resources = this.#document.addObject({ Font: fonts, XObject: { Logo: this.#logo } });
      for (const content of this.#pages)
        this.#document.insertPage(
          -1,
          this.#document.addPage([0, 0, WIDTH, HEIGHT], 0, resources, content.join('\n')),
        );
      return this.#document.saveToBuffer('compress').asUint8Array().slice();
    } finally {
      this.#document.destroy();
    }
  }
}

/** A mark of 300 by 100 dots: a ring and three bars. */
function logo(): mupdf.Image {
  const [width, height] = [300, 100];
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  const pixels = pixmap.getPixels();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const far = Math.hypot(x - 50, y - 50);
      const isBar = x > 115 && x < 285 - (y > 60 ? 60 : 0) && y > 15 && y < 85 && y % 25 < 15;
      const colour =
        far < 45 && far > 22 ? [31, 78, 121] : isBar ? [210, 105, 30] : [255, 255, 255];
      pixels.set(colour, (y * width + x) * 3);
    }
  return new mupdf.Image(pixmap);
}

/* ---- The table of benefits ---- */

type Item = string | { readonly text: string; readonly inner: readonly string[] };
type Row = readonly [name: string, value: string];

const benefits: readonly { readonly name: string; readonly rows: readonly Row[] }[] = [
  {
    name: 'General',
    rows: [
      ['Yearly limit for each person', '1,000,000'],
      ['Area of cover', 'Worldwide, but for the countries named in part 7'],
      ['Room in a hospital', 'Single room with a bath'],
      ['Share that the person pays for a visit', '10%, at most 25 for each visit'],
      ['Age at which cover ends', '65, or 70 when it began before 50'],
    ],
  },
  {
    name: 'In hospital',
    rows: [
      ['Fees of surgeons and anaesthetists', 'Paid in full'],
      ['Intensive care', 'Paid in full, for 30 days at most'],
      [
        'Tests, pictures and treatment by machine that a doctor of the hospital asks for in writing',
        'Paid in full',
      ],
      ['A parent who stays with a child under 16', '75 a day, for 20 days at most'],
      ['Treatment of a new kidney, heart or liver', 'Up to 250,000 in a lifetime'],
      ['Going home by ambulance', 'Up to 500 for each stay'],
    ],
  },
  {
    name: 'Without a stay',
    rows: [
      ['Visits to a doctor in general practice', 'Up to 80 for each visit'],
      ['Visits to a specialist', 'Up to 120 for each visit'],
      ['Medicines on prescription', '90%, at most 3,000 a year'],
      [
        'Physiotherapy after an accident, when a doctor has asked for it before the first visit',
        '15 visits a year',
      ],
      ['Vaccinations of children', 'Paid in full until the age of 6'],
    ],
  },
  {
    name: 'Teeth and eyes',
    rows: [
      ['A look at the teeth, twice a year', 'Paid in full'],
      ['Fillings, roots and gums', '80%, at most 1,000 a year'],
      ['Crowns and bridges', '50%, at most 1,500 a year'],
      ['Glasses or lenses', '200 every two years'],
    ],
  },
];
const conditions: readonly Item[] = [
  'Cover begins on the first day of the month after the application came in.',
  {
    text: 'These need a yes from us before they begin:',
    inner: [
      'a stay in a hospital that is planned,',
      'treatment outside of the country in which the person lives, unless it cannot wait,',
      'any treatment that is likely to cost more than 2,000.',
    ],
  },
  'A bill reaches us within 90 days after the treatment, with the name of the doctor and the day.',
  {
    text: 'We do not pay for:',
    inner: ['treatment that only changes how somebody looks,', 'medicines without a prescription.'],
  },
];

function benefitsPdf(): Uint8Array<ArrayBuffer> {
  const sheets = new Sheets();
  const [left, right, middle] = [56, 539, 330];
  sheets.page();
  sheets.logo(147, 230, 300);
  sheets.say('Table of benefits', WIDTH / 2, 400, {
    font: 'sansBold',
    size: 26,
    colour: BLUE,
    align: 'center',
  });
  sheets.say('Group plan, valid from 1 January 2027', WIDTH / 2, 430, {
    size: 13,
    align: 'center',
  });

  let y = 0;
  const begin = () => {
    sheets.page();
    y = 92;
  };
  /** A row whose two cells are filled, with a little of the page between them and no line around. */
  const row = ([name, value]: Row) => {
    const style: Style = { size: 7.5 };
    const names = sheets.lines(name, middle - left - 14, style);
    const values = sheets.lines(value, right - middle - 14, style);
    const height = Math.max(names.length, values.length) * 9.5 + 7;
    if (y + height > 770) begin();
    sheets.box(left, y, middle - 1, y + height, GREY);
    sheets.box(middle + 1, y, right, y + height, GREY);
    for (const [at, line] of names.entries())
      sheets.say(line, left + 6, y + 10.5 + at * 9.5, style);
    const first = y + 10.5 + ((names.length - values.length) * 9.5) / 2;
    for (const [at, line] of values.entries())
      sheets.say(line, (middle + right) / 2, first + at * 9.5, { ...style, align: 'center' });
    y += height + 2;
  };
  const section = (name: string) => {
    if (y > 730) begin();
    sheets.box(left, y, right, y + 17, BLUE);
    sheets.say(name, left + 6, y + 12, { font: 'sansBold', size: 8.5, colour: WHITE });
    y += 19;
  };
  const say = (text: string, from: number, label: string) => {
    const style: Style = { size: 8 };
    for (const [at, line] of sheets.lines(text, right - from - 12, style).entries()) {
      if (at === 0) sheets.say(label, from, y, style);
      sheets.say(line, from + 12, y, style);
      y += 11;
    }
    y += 2;
  };
  for (const plan of ['Plan A', 'Plan B']) {
    begin();
    sheets.say(`Benefits of ${plan}`, left, y, { font: 'sansBold', size: 13, colour: BLUE });
    y += 12;
    for (const { name, rows } of benefits) {
      section(name);
      for (const own of rows) row(own);
      if (plan === 'Plan B')
        for (const [own, value] of rows.slice(0, 3)) row([`${own}, for a child`, value]);
    }
    y += 16;
  }
  begin();
  sheets.say('Conditions', left, y, { font: 'sansBold', size: 13, colour: BLUE });
  y += 20;
  for (const [at, item] of conditions.entries()) {
    say(typeof item === 'string' ? item : item.text, left, `${String(at + 1)}.`);
    if (typeof item !== 'string') for (const inner of item.inner) say(inner, left + 16, '•');
  }
  y += 40;
  const style: Style = { size: 9 };
  sheets.say('Signature: ______________________________    Date: ________________', left, y, style);

  // At the top and at the foot of every page but the first.
  for (let page = 1; page < sheets.count; page++) {
    sheets.logo(left, 28, 84, page);
    sheets.line(left, 64, right, 1, BLUE, page);
    sheets.line(left, 794, right, 0.5, BLUE, page);
    sheets.say(`Page ${String(page + 1)}`, right, 806, { size: 7.5, align: 'right' }, page);
  }
  return sheets.file();
}

/* ---- The letter ---- */

interface Letter {
  readonly isRtl: boolean;
  readonly from: readonly string[];
  readonly foot: string;
  readonly to: readonly string[];
  readonly date: string;
  readonly title: string;
  readonly text: readonly string[];
  readonly head: readonly string[];
  readonly rows: readonly (readonly string[])[];
  readonly total: readonly [name: string, sum: string];
  readonly after: readonly string[];
  readonly end: readonly string[];
}
const prices = [
  ['12', '310.00', '3,720.00'],
  ['4', '1,250.00', '5,000.00'],
  ['30', '42.50', '1,275.00'],
  ['8', '96.25', '770.00'],
  ['2', '1,890.00', '3,780.00'],
  ['15', '64.00', '960.00'],
  ['6', '277.50', '1,665.00'],
  ['7', '176.07', '1,232.50'],
] as const;
const rowsOf = (names: readonly string[]) => names.map((name, at) => [name, ...(prices[at] ?? [])]);

const english: Letter = {
  isRtl: false,
  from: ['Harbour Joinery', '14 Quay Street, Northport', 'office@example.org, +1 555 0142'],
  foot: 'Harbour Joinery, registered in Northport under 20417. Bank: 0042 1177 9080',
  to: ['The Public Library of Northport', 'Attn. the building office', '3 Market Square'],
  date: '14 October 2026',
  title: 'Offer 2026-118 for the new reading room',
  text: [
    'Thank you for showing us the reading room last week. We have measured the walls and the floor again, and this letter says what the work would cost and how long it would take.',
    'All shelves are made of oak from the region. They come with a finish that does not smell, so that the room can be open again on the day after the last shelf is in its place. The prices hold until the end of the year.',
  ],
  head: ['What', 'Number', 'Each', 'Together'],
  rows: rowsOf([
    'Shelves along the wall, 2.40 m',
    'Reading tables for eight people',
    'Lamps for the tables',
    'Chairs with arms',
    'Desk for the entrance',
    'Boards for the notices',
    'Glass doors for old books',
    'Days of work in the room',
  ]),
  total: ['Total', '18,402.50'],
  after: [
    'We would need the room for nine working days. The heavy pieces come through the door at the harbour side, so nobody has to carry them through the hall. If you like, we can begin with the wall at the window and leave the tables where they are until the second week.',
    'A third of the sum is due when we begin, and the rest within 30 days after the last day of work. Should anything be broken within five years, we mend it without asking for money.',
    'Please tell us by the end of November whether we may order the wood. It takes about four weeks to arrive, and it should lie in the room for some days before it is cut.',
  ],
  end: ['Yours sincerely,', 'Mira Holt', 'Harbour Joinery'],
};
const arabic: Letter = {
  isRtl: true,
  from: ['نجارة الميناء', 'شارع الرصيف 14، المدينة الشمالية', 'office@example.org'],
  foot: 'نجارة الميناء، مسجلة في المدينة الشمالية برقم 20417',
  to: ['المكتبة العامة في المدينة الشمالية', 'عناية مكتب الأبنية', 'ساحة السوق 3'],
  date: '14/10/2026',
  title: 'عرض رقم 118 لقاعة القراءة الجديدة',
  text: [
    'نشكركم على زيارة قاعة القراءة في الأسبوع الماضي. لقد قسنا الجدران والأرض مرة ثانية، وتجدون في هذه الرسالة تكلفة العمل والوقت اللازم له.',
    'تصنع جميع الرفوف من خشب البلوط من هذه المنطقة، وهي مطلية بمادة لا رائحة لها، ولذلك يمكن فتح القاعة في اليوم التالي لتركيب آخر رف. تبقى الأسعار كما هي حتى نهاية العام.',
  ],
  head: ['الصنف', 'العدد', 'السعر', 'المجموع'],
  rows: rowsOf([
    'رفوف على طول الجدار',
    'طاولات قراءة لثمانية أشخاص',
    'مصابيح للطاولات',
    'كراسي بمساند',
    'مكتب للمدخل',
    'لوحات للإعلانات',
    'أبواب زجاجية للكتب القديمة',
    'أيام عمل في القاعة',
  ]),
  total: ['المجموع الكلي', '18,402.50'],
  after: [
    'نحتاج إلى القاعة تسعة أيام عمل. تدخل القطع الثقيلة من الباب المطل على الميناء، فلا يحملها أحد عبر الصالة. وإذا أردتم بدأنا بالجدار القريب من النافذة وتركنا الطاولات في مكانها حتى الأسبوع الثاني.',
    'يدفع ثلث المبلغ عند بداية العمل، والباقي خلال 30 يوما بعد انتهائه. وإذا انكسر شيء خلال خمس سنوات أصلحناه بلا مقابل.',
    'نرجو إبلاغنا قبل نهاية شهر نوفمبر إن كان بإمكاننا طلب الخشب، فهو يحتاج إلى أربعة أسابيع حتى يصل، ثم يبقى في القاعة بضعة أيام قبل قصه.',
  ],
  end: ['مع خالص التحية،', 'ميرا هولت', 'نجارة الميناء'],
};

function letterPdf(words: Letter): Uint8Array<ArrayBuffer> {
  const { isRtl } = words;
  const sheets = new Sheets();
  const [left, right] = [64, 531];
  const [font, bold]: [FontName, FontName] = isRtl
    ? ['arabic', 'arabicBold']
    : ['sans', 'sansBold'];
  const start = isRtl ? right : left;
  /** So far from the side at which a line begins. */
  const from = (distance: number) => (isRtl ? right - distance : left + distance);
  const begins: Style['align'] = isRtl ? 'right' : 'left';
  const ends: Style['align'] = isRtl ? 'left' : 'right';
  const leading = isRtl ? 18 : 14.5;
  const page = () => {
    sheets.page();
    sheets.logo(isRtl ? left : right - 105, 34, 105);
    const [name = '', ...rest] = words.from;
    sheets.say(name, start, 48, { font: bold, size: 15, colour: BLUE, align: begins });
    for (const [at, line] of rest.entries())
      sheets.say(line, start, 62 + at * 11, { font, size: 8, align: begins });
    sheets.line(left, 84, right, 1.5, BLUE);
    sheets.line(left, 792, right, 0.5, BLUE);
    sheets.say(words.foot, WIDTH / 2, 806, { font, size: 7.5, align: 'center' });
  };
  let y = 124;
  const says = (text: string, more: Style = {}) => {
    const style: Style = { font, size: 10.5, align: begins, ...more };
    for (const line of sheets.lines(text, right - left, style)) {
      sheets.say(line, start, y, style);
      y += leading;
    }
    y += 7;
  };
  page();
  for (const line of words.to) {
    sheets.say(line, start, y, { font, size: 10.5, align: begins });
    y += leading;
  }
  sheets.say(words.date, isRtl ? left : right, y + 6, { font, size: 10.5, align: ends });
  y += 36;
  says(words.title, { font: bold, size: 13 });
  for (const text of words.text) says(text);

  // The columns after the first end where they are said to.
  const columns = [6, 290, 378, 461];
  const high = 20;
  const cells = (all: readonly string[], more: Style = {}) => {
    for (const [at, cell] of all.entries())
      if (cell !== '')
        sheets.say(cell, from(columns[at] ?? 0), y + 13.5, {
          ...{ font, size: 9.5, align: at === 0 ? begins : ends },
          ...more,
        });
    y += high;
  };
  sheets.box(left, y, right, y + high, BLUE);
  cells(words.head, { font: bold, colour: WHITE });
  for (const [at, row] of words.rows.entries()) {
    if (at % 2 === 1) sheets.box(left, y, right, y + high, [0.91, 0.94, 0.97]);
    cells(row);
  }
  sheets.line(left, y, right, 1, BLACK);
  cells(['', '', ...words.total], { font: bold });
  page();
  y = 124;
  for (const text of words.after) says(text);
  y += 10;
  const [first = '', ...rest] = words.end;
  says(first);
  y += 34;
  for (const line of rest) {
    sheets.say(line, start, y, { font, size: 10.5, align: begins });
    y += leading;
  }
  return sheets.file();
}

/* ---- The paper ---- */

const paper = {
  title: 'How long readers stay in rooms with a window',
  authors: 'A. Lindqvist, P. Okafor and R. Haddad',
  place: 'Institute for Public Rooms, Northport',
  abstract:
    'We counted how long 4,210 visitors stayed in twelve reading rooms of the same size, six of them with a window and six without. Visitors stayed 23 minutes longer in rooms with a window. The difference was largest in the morning, and it was gone after dark. We say what this may mean for whoever plans a library, and what it cannot mean.',
  parts: [
    {
      name: '1  Introduction',
      text: [
        'People who plan libraries have to choose between shelves and windows. A wall with a window holds no books, and a wall with books lets in no light. Both cost about the same to build, and nobody has measured what each does to the people in the room.',
        'Earlier work asked readers what they like. Most of them say that they want light. What people say and what they do is not always the same, so we counted minutes and asked no questions.',
      ],
    },
    {
      name: '2  Rooms and visitors',
      text: [
        'The twelve rooms belong to four libraries. Each is between 48 and 52 square metres and has 20 chairs. We changed nothing in them. A counter at the door wrote down when somebody came in and when somebody went out, without a name and without a picture.',
        'We left out visits of less than two minutes, since most of them were people who had opened the wrong door. That left 4,210 visits on 60 days. Table 1 says how they are spread over the day.',
      ],
    },
    {
      name: '3  Results',
      text: [
        'Visitors stayed for 71 minutes in rooms with a window and for 48 minutes in the others. The difference is there in each of the four libraries, and it is between 17 and 29 minutes.',
        'In the morning it is 31 minutes. In the afternoon it falls to 20, and after dark we found none. The weather made less of a difference than we had thought: on days with rain it was 21 minutes, on dry days 24.',
        'The number of visitors was about the same in both kinds of rooms. So the rooms with a window were fuller at any one time, and in two of them the chairs were not enough on most afternoons.',
      ],
    },
    {
      name: '4  What it may mean',
      text: [
        'A window keeps readers in a room for longer, at least as long as there is light behind it. Whether they read more in that time we cannot say. Nor can we say that the window alone is the reason, since rooms with a window also lie further from the entrance.',
        'Whoever has to choose may think of the time of day at which a library is full. One that is open mostly in the evening gains little from a window. One that is full of children in the morning gains a lot.',
        'We would like to repeat the count in winter, and in rooms where the shelves can be moved.',
      ],
    },
  ],
  table: [
    ['Time', 'Window', 'None', 'Difference'],
    ['Morning', '79', '48', '31'],
    ['Afternoon', '68', '48', '20'],
    ['Evening', '47', '47', '0'],
    ['All', '71', '48', '23'],
  ],
  caption: 'Table 1. Minutes that visitors stayed, by the time of day.',
} as const;

function paperPdf(): Uint8Array<ArrayBuffer> {
  const sheets = new Sheets();
  const [left, wide, gap] = [54, 232, 23];
  let [column, y, top] = [0, 0, 0];
  const at = () => left + column * (wide + gap);
  const page = () => {
    sheets.page();
    sheets.say(String(sheets.count), WIDTH / 2, 806, { font: 'serif', size: 9, align: 'center' });
    if (sheets.count > 1)
      sheets.say('Lindqvist, Okafor and Haddad', left, 40, { font: 'serifItalic', size: 9 });
    [column, top] = [0, 72];
    y = top;
  };
  const need = (height: number) => {
    if (y + height <= 772) return;
    if (column === 0) [column, y] = [1, top];
    else page();
  };
  const body: Style = { font: 'serif', size: 10 };
  const says = (text: string, isFirst: boolean) => {
    const indent = isFirst ? 0 : 12;
    const lines = sheets.lines(text, wide, body, indent);
    for (const [nth, line] of lines.entries()) {
      need(12);
      const more = nth === 0 ? indent : 0;
      const fill = nth < lines.length - 1 ? { fill: wide - more } : {};
      sheets.say(line, at() + more, y, { ...body, ...fill });
      y += 12;
    }
  };
  page();
  sheets.say(paper.title, WIDTH / 2, 86, { font: 'serifBold', size: 17, align: 'center' });
  sheets.say(paper.authors, WIDTH / 2, 110, { font: 'serif', size: 11, align: 'center' });
  sheets.say(paper.place, WIDTH / 2, 124, { font: 'serifItalic', size: 10, align: 'center' });
  sheets.say('Abstract', WIDTH / 2, 150, { font: 'serifBold', size: 10, align: 'center' });
  const small: Style = { font: 'serif', size: 9 };
  for (const [nth, line] of sheets.lines(paper.abstract, 400, small).entries())
    sheets.say(line, (WIDTH - 400) / 2, 164 + nth * 11, small);
  [top, y] = [240, 240];
  // Three times over, so that it fills its pages.
  for (const round of [0, 1, 2])
    for (const [nth, { name, text }] of paper.parts.entries()) {
      need(40);
      y += y === top ? 0 : 8;
      const number = round * paper.parts.length + nth + 1;
      sheets.say(name.replace(/^\d+/, String(number)), at(), y, { font: 'serifBold', size: 11.5 });
      y += 16;
      for (const [own, part] of text.entries()) says(part, own === 0);
      if (nth !== 1 || round > 0) continue;
      need(112);
      y += 8;
      for (const [row, cells] of paper.table.entries()) {
        if (row < 2) sheets.line(at(), y - 10, at() + wide, row === 0 ? 1 : 0.5);
        for (const [place, cell] of cells.entries())
          sheets.say(cell, at() + (place === 0 ? 4 : 60 + place * 56), y, {
            ...{ font: row === 0 ? 'serifBold' : 'serif', size: 9 },
            ...{ align: place === 0 ? 'left' : 'right' },
          });
        y += 13;
      }
      sheets.line(at(), y - 10, at() + wide, 1);
      sheets.say(paper.caption, at() + wide / 2, y + 2, {
        font: 'serifItalic',
        size: 9,
        align: 'center',
      });
      y += 20;
    }
  return sheets.file();
}

/* ---- The bill ---- */

const bill = {
  from: ['Quay Street Bakery', 'Quay Street 8, Northport', 'office@example.org'],
  title: 'Bill 2026-0417',
  text: [
    'Thank you for your order. We delivered it in the morning on the days that are named below, and the driver left the empty boxes for the next week at the back door.',
    'Please pay within 20 days and name the number of the bill. The price of bread stays the same until the end of the year.',
  ],
  rows: [
    ['Bread, sliced', '48', '3.10', '148.80'],
    ['Rolls with seeds', '320', '0.45', '144.00'],
    ['Cakes for the opening', '6', '21.50', '129.00'],
  ],
  ticks: ['Paid in cash', 'Paid with a card', 'Not paid yet'],
  bars: [
    ['July', 38],
    ['August', 64],
    ['September', 52],
    ['October', 81],
  ],
  foot: ['Quay Street Bakery, registered in Northport under 51 204', 'Bank: 0077 3140 2256'],
} as const;

const TAN: Colour = [0.82, 0.41, 0.12];

function billPdf(): Uint8Array<ArrayBuffer> {
  const sheets = new Sheets();
  const [left, right] = [64, 531];
  const colour = (own: Colour, how: 'rg' | 'RG') => `${own.map(n).join(' ')} ${how}`;
  /** A square with round corners and a curve on it, as a program for drawing writes it. */
  const mark = (x: number, top: number, side: number) => {
    const scale = `q ${n(side / 100)} 0 0 ${n(-side / 100)} ${n(x)} ${n(HEIGHT - top)} cm`;
    const square =
      '20 0 m 80 0 l 91 0 100 9 100 20 c 100 80 l 100 91 91 100 80 100 c 20 100 l 9 100 0 91 0 80 c 0 20 l 0 9 9 0 20 0 c f';
    const loaf = '20 70 m 20 30 45 20 50 45 c 55 20 80 30 80 70 c h f';
    sheets.put(`${scale} ${colour(BLUE, 'rg')} ${square} ${colour(TAN, 'rg')} ${loaf} Q`);
  };
  const page = () => {
    sheets.page();
    mark(left, 34, 40);
    const [name, ...rest] = bill.from;
    sheets.say(name, right, 48, { font: 'sansBold', size: 15, colour: BLUE, align: 'right' });
    for (const [at, line] of rest.entries())
      sheets.say(line, right, 62 + at * 11, { size: 8, align: 'right' });
    sheets.line(left, 788, right, 0.5, BLUE);
    for (const [at, line] of bill.foot.entries())
      sheets.say(line, left, 800 + at * 10, { size: 8 });
    sheets.say(`Page ${String(sheets.count)}`, right, 805, { size: 8, align: 'right' });
  };
  let y = 124;
  const says = (text: string) => {
    for (const line of sheets.lines(text, right - left, {})) {
      sheets.say(line, left, y);
      y += 14;
    }
    y += 8;
  };
  page();
  sheets.say(bill.title, left, y, { font: 'sansBold', size: 14 });
  y += 26;
  for (const text of bill.text) says(text);
  y += 6;
  for (const row of bill.rows) {
    for (const [at, cell] of row.entries())
      sheets.say(cell, [left + 4, 320, 420, right - 4][at] ?? 0, y, {
        align: at === 0 ? 'left' : 'right',
      });
    y += 8;
    sheets.line(left, y, right, 0.5);
    y += 14;
  }
  y += 14;
  for (const tick of bill.ticks) {
    sheets.put(`${colour(BLACK, 'RG')} 0.75 w ${n(left)} ${n(HEIGHT - y - 1)} 10 10 re S`);
    sheets.say(tick, left + 18, y);
    y += 20;
  }
  sheets.put(
    `1.5 w ${n(left + 2)} ${n(HEIGHT - y + 25)} m ${n(left + 4)} ${n(HEIGHT - y + 22)} l ${n(left + 8)} ${n(HEIGHT - y + 28)} l S`,
  );
  page();
  y = 124;
  sheets.say('What you ordered since July, in boxes', left, y, { font: 'sansBold', size: 11 });
  const ground = y + 130;
  sheets.line(left, ground, left + 300, 1);
  for (const [at, [name, count]] of bill.bars.entries()) {
    const x = left + 20 + at * 70;
    sheets.box(x, ground - count, x + 40, ground, at === 3 ? TAN : BLUE);
    sheets.say(String(count), x + 20, ground - count - 5, { size: 8, align: 'center' });
    sheets.say(name, x + 20, ground + 12, { size: 8, align: 'center' });
  }
  y = ground + 44;
  for (const text of bill.text) says(text);
  return sheets.file();
}
