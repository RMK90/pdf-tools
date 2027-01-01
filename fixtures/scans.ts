import { readFileSync } from 'node:fs';
import { bytesSource, createMupdfEngine, fontFiles, type Engine } from '@pdf-tools/pdf-core/node';

/**
 * Pages that hold only a picture of text, as a scanner makes them. All of the text is made up. What stands
 * on them is known word for word, so they show what text recognition gets right and wrong.
 */
export interface Scan {
  readonly name: string;
  /** Of the text, the first is that of the page. */
  readonly languages: readonly string[];
  readonly text: readonly string[];
  /** How far the sheet lay crooked, clockwise in degrees. */
  readonly slant?: number;
  /** The picture lies on its side, and the page says that it is to be turned. */
  readonly isTurned?: boolean;
}

const arabicText = [
  'تقرير عن أعمال المكتبة العامة',
  'فتحت المكتبة أبوابها للزوار في بداية العام بعد أن انتهت أعمال الصيانة التي استمرت أربعة أشهر.',
  'ويستطيع القارئ أن يبحث عن أي كتاب من خلال البرنامج الجديد، ثم يطلبه من موظف القاعة.',
  'نظمت المكتبة سبع ندوات، وكانت أكثرها إقبالا ندوة عن تاريخ الخط العربي.',
];

export const scans: readonly Scan[] = [
  { name: 'arabic', languages: ['ar'], text: arabicText },
  {
    name: 'mixed',
    languages: ['ar', 'en'],
    text: [
      'افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده',
      'تضم المكتبة الآن أكثر من 48,000 كتاب، منها 6,150 كتابا للأطفال.',
      'يعمل البرنامج على كل جهاز فيه متصفح مثل Firefox أو Chrome.',
      'The library is open to everyone, and reading is free.',
      'للأسئلة يمكن الاتصال بالرقم 555-0142 قبل نهاية شهر آذار.',
    ],
  },
  {
    name: 'english',
    languages: ['en'],
    text: [
      'Report on the work of the public library',
      'The library opened its doors to visitors on 15 January 2025, after four months of repairs.',
      'It holds more than 48,000 books, of which 6,150 are for children. A year costs $12.50.',
      'Questions? Call 555-0142 or write to library@example.org.',
    ],
  },
  { name: 'arabic-slanted', languages: ['ar'], text: arabicText, slant: 2.5 },
  {
    name: 'arabic-digits',
    languages: ['ar'],
    text: [
      'افتتحت المكتبة يوم ١٥/٠١/٢٠١٤ وزارها ٣٤٨٢ شخصا في عام ٢٠١٤ وحده',
      'المادة ٢٧ من القانون رقم ٦٩ لسنة ١٩٥٨',
      'بلغ عدد الكتب ٤٨٠٠٠ كتاب، منها ٦١٥٠ كتابا للأطفال.',
      'تفتح القاعة من الساعة ٩ حتى الساعة ٢١ في كل أيام الأسبوع.',
    ],
  },
  {
    // Read with Arabic alone, whose data has no Latin letter.
    name: 'arabic-latin',
    languages: ['ar'],
    text: [
      'أرسل قسم Finance كتابا إلى Islamic Bank في بداية العام.',
      'كان موضوع التقرير COVID-19 كما ورد في الوثيقة A76/4 نفسها.',
      'يمكن الكتابة إلى العنوان library@example.org أو زيارة المكتبة.',
      'يعمل الموظفون على Microsoft Word وعلى نظام Koha منذ عام 2014 وحده.',
      'هل قرأت الكتاب، والتقرير؛ والرسالة؟ بلغ العدد 3,482 كتابا، وزاد في عام 2015، ثم نقص.',
    ],
  },
  {
    // With every vowel mark, as in books of poetry and for children. The engine is unsure of all of it.
    name: 'arabic-vowelled',
    languages: ['ar'],
    text: [
      'فَتَحَتِ الْمَكْتَبَةُ أَبْوَابَهَا لِلزُّوَّارِ فِي بِدَايَةِ الْعَامِ، بَعْدَ أَنِ انْتَهَتْ أَعْمَالُ الصِّيَانَةِ الَّتِي اسْتَمَرَّتْ أَرْبَعَةَ أَشْهُرٍ.',
      'وَيَسْتَطِيعُ الْقَارِئُ أَنْ يَبْحَثَ عَنْ أَيِّ كِتَابٍ، ثُمَّ يَطْلُبُهُ مِنْ مُوَظَّفِ الْقَاعَةِ.',
      'نَظَّمَتِ الْمَكْتَبَةُ سَبْعَ نَدَوَاتٍ، وَكَانَتْ أَكْثَرُهَا إِقْبَالًا نَدْوَةً عَنْ تَارِيخِ الْخَطِّ الْعَرَبِيِّ.',
    ],
  },
  { name: 'arabic-turned', languages: ['ar'], text: arabicText, isTurned: true },
];

/** Text at a place of a page. It begins at the left, or at the right if it is Arabic, and wraps. */
interface Placed {
  readonly text: string;
  readonly at: readonly [x: number, y: number];
  readonly size?: number;
  readonly width?: number;
}

/** A report of two pages with what a Word file has: headings, paragraphs, a list and two columns. */
export interface ScannedReport {
  readonly name: string;
  readonly languages: readonly string[];
  readonly headings: readonly string[];
  readonly items: readonly string[];
  readonly columns: readonly [first: string, second: string];
  readonly pages: readonly (readonly Placed[])[];
}

function report(
  name: string,
  language: string,
  words: {
    readonly title: string;
    readonly begins: string;
    readonly heading: string;
    readonly says: string;
    readonly items: readonly string[];
    readonly columns: readonly [string, string];
  },
): ScannedReport {
  const isRtl = language === 'ar';
  const [start, second] = isRtl ? [525, 285] : [70, 310];
  const { title, begins, heading, says, items, columns } = words;
  return {
    name,
    languages: [language],
    headings: [title, heading],
    items,
    columns,
    pages: [
      [
        { text: title, at: [start, 70], size: 24 },
        { text: begins, at: [start, 125] },
        { text: heading, at: [start, 230], size: 17 },
        { text: says, at: [start, 265] },
        ...items.map((item, at): Placed => ({
          text: `${String(at + 1)}. ${item}`,
          at: [start, 345 + at * 22],
        })),
      ],
      columns.map((text, at): Placed => ({
        text,
        at: [at === 0 ? start : second, 80],
        width: 215,
      })),
    ],
  };
}

export const reports: readonly ScannedReport[] = [
  report('report-english', 'en', {
    title: 'The library in spring',
    begins:
      'The library opened its new rooms in the first week of March, and more people came than in any month before. Most of them stayed for longer than an hour, and many came back within the same week.',
    heading: 'What visitors need',
    says: 'A visit is free for everyone who lives in the city. Whoever wants to take a book home needs these things, which the desk at the entrance looks at.',
    items: ['A card with a photo', 'A letter that shows the address', 'Ten minutes at the desk'],
    columns: [
      'The oldest book of the library was printed in the year 1602 and came from a house at the harbour that no longer stands. Its owner gave it to the people of the city shortly before he died, and asked that everyone may read it. For many years nobody did, because the key of the cupboard was lost.',
      'It can be seen on the last Friday of every month, when the rooms in the cellar are open to all people who ask for them at the desk. Children come with their teachers in the morning, and the afternoon is kept for those who work during the day. A guide tells the story of the harbour and of its houses.',
    ],
  }),
  report('report-arabic', 'ar', {
    title: 'المكتبة في الربيع',
    begins:
      'افتتحت المكتبة قاعاتها الجديدة في الأسبوع الأول من شهر آذار، وزارها عدد من الناس أكبر من أي شهر سابق. وبقي معظمهم أكثر من ساعة، وعاد كثير منهم في الأسبوع نفسه مع أفراد من العائلة.',
    heading: 'ما يحتاج إليه الزائر',
    says: 'الزيارة مجانية لكل من يسكن المدينة. ومن أراد أن يأخذ كتابا إلى البيت احتاج إلى هذه الأشياء التي ينظر فيها الموظف عند المدخل.',
    items: ['بطاقة عليها صورة', 'رسالة تبين العنوان', 'عشر دقائق عند المدخل'],
    columns: [
      'طبع أقدم كتاب في المكتبة سنة 1602 وجاء من بيت قريب من الميناء لم يعد قائما اليوم. وقد أهداه صاحبه إلى أهل المدينة قبل وفاته بقليل، وطلب أن يقرأه الجميع. ومرت سنوات طويلة لم يقرأه فيها أحد لأن مفتاح الخزانة ضاع ولم يبحث عنه أحد من الموظفين.',
      'يمكن للجميع رؤية هذا الكتاب في يوم الجمعة الأخير من كل شهر، حين تفتح القاعات القديمة لكل من يطلب ذلك من موظف الاستقبال. ويأتي الأطفال مع المعلمين في الصباح، أما المساء فهو لمن يعمل في النهار. ويحكي المرشد قصة الميناء وبيوته لكل من يسأل عنها.',
    ],
  }),
];

/** A report as a PDF file whose pages are pictures. */
export const reportPdf = ({ languages, pages }: ScannedReport): Blob =>
  drawnPdf(pages, languages[0] === 'ar', {});

/** A list of prices on paper, with lines around its columns that are broken here and there. */
export interface ScannedTable {
  readonly name: string;
  readonly languages: readonly string[];
  readonly title: string;
  /** From the side where the text begins. */
  readonly rows: readonly (readonly string[])[];
}
export const tables: readonly ScannedTable[] = [
  {
    name: 'table-english',
    languages: ['en'],
    title: 'Paper and ink for the public library',
    rows: [
      ['Month', 'Paper', 'Ink'],
      ['January', '1,204.50', '316.20'],
      ['February', '987.10', '285.75'],
      ['March', '1,450.00', '402.30'],
      ['April', '1,118.40', '297.60'],
    ],
  },
  {
    name: 'table-arabic',
    languages: ['ar'],
    title: 'مصاريف المكتبة العامة',
    rows: [
      ['الشهر', 'الورق', 'الطباعة'],
      ['محرم', '1204.50', '316.20'],
      ['صفر', '987.10', '285.75'],
      ['رجب', '1450.00', '402.30'],
      ['شعبان', '1118.40', '297.60'],
    ],
  },
];

export const tablePdf = (table: ScannedTable): Blob => tablesPdf([table]);

/** One below the other on the same page, which begins where the first one does. */
export function tablesPdf(all: readonly ScannedTable[]): Blob {
  const isRtl = all[0]?.languages[0] === 'ar';
  let top = 70;
  const drawn = all.map((table) => {
    const own = drawnTable(table, isRtl, top);
    top += 60 + (table.rows.length + 2) * ROW;
    return own;
  });
  return drawnPdf(
    [drawn.flatMap(({ placed }) => placed)],
    isRtl,
    {},
    drawn.flatMap(({ rules }) => rules),
  );
}

const ROW = 30;
function drawnTable({ title, rows }: ScannedTable, isRtl: boolean, from: number) {
  const [start, end, top, step] = [70, 525, from + 60, ROW];
  const width = (end - start) / (rows[0]?.length ?? 1);
  const x = (column: number) => (isRtl ? end - column * width : start + column * width);
  const bottom = top + rows.length * step;
  const placed = rows.flatMap((row, at) =>
    row.map((text, column): Placed => ({
      text,
      at: [x(column) + (isRtl ? -10 : 10), top + 6 + at * step],
    })),
  );
  const inner = rows[0]?.slice(1).map((_, at) => x(at + 1)) ?? [];
  const rules: Rule[] = [
    ...[top, top + step, bottom].map((y): Rule => [start, y, end - 4, y + 0.8]),
    ...inner.flatMap((at): Rule[] => [
      [at, top + 3, at + 0.8, top + 2 * step],
      [at + 0.5, top + 2 * step + 7, at + 1.3, bottom - 2],
    ]),
  ];
  return { placed: [{ text: title, at: [x(0), from], size: 18 }, ...placed] as Placed[], rules };
}

/** A page as people scan it: quarters, dates of which one has a name, and a table in another language. */
export const mixedTables: readonly ScannedTable[] = [
  {
    name: 'quarters',
    languages: ['en'],
    title: 'Sales by quarter',
    rows: [
      ['Year 2026', 'Q1', 'Q2', 'Q3', 'Q4'],
      ['Paper', '1,204', '316', '402', '118'],
      ['Ink', '98', '85', '77', '64'],
      ['Pens', '450', '402', '297', '120'],
    ],
  },
  {
    name: 'dates',
    languages: ['en'],
    title: 'Deliveries',
    rows: [
      ['Delivery', 'Date', 'Amount'],
      ['Paper', '12/01/2026', '204.00'],
      ['Ink', '30/01/2026', '98.50'],
      ['Pens', '15 Jan 2026', '450.00'],
    ],
  },
  {
    name: 'german',
    languages: ['de'],
    title: 'Ausgaben der Bibliothek',
    rows: [
      ['Monat', 'Einnahmen', 'Ausgaben'],
      ['Januar', '204.50', '316.20'],
      ['Februar', '987.10', '285.75'],
      ['März', '450.00', '402.30'],
    ],
  },
];

/** In points, from the top left corner. */
type Rule = readonly [left: number, top: number, right: number, bottom: number];

function withRules(page: Pixels, rules: readonly Rule[], scale: number): Pixels {
  const pixels = page.pixels.slice();
  for (const rule of rules) {
    const [left = 0, top = 0, right = 0, bottom = 0] = rule.map((one) => Math.round(one * scale));
    for (let y = top; y < bottom; y++)
      pixels.fill(0, 4 * (y * page.width + left), 4 * (y * page.width + right));
    for (let y = top; y < bottom; y++)
      for (let at = left; at < right; at++) pixels[4 * (y * page.width + at) + 3] = 255;
  }
  return { ...page, pixels };
}

/** The scan as a PDF file of one page. The fonts are those that our tools write with. */
export const scanPdf = (scan: Scan): Blob =>
  drawnPdf([scan.text.map((text) => ({ text }))], scan.languages[0] === 'ar', scan);

/** What has no place stands below what was before it. */
function drawnPdf(
  pages: readonly (readonly (Pick<Placed, 'text'> & Partial<Placed>)[])[],
  isRtl: boolean,
  how: Pick<Scan, 'slant' | 'isTurned'>,
  rules: readonly Rule[] = [],
): Blob {
  const engine = createMupdfEngine();
  const font = (file: string) => bytesSource(readFileSync(file));
  engine.useFonts({ arabic: font(fontFiles.arabic), latin: font(fontFiles.latin) });
  try {
    const document = engine.newDocument();
    for (const page of pages) {
      const contents = page.map(({ text, size = 14, width = 450 }) => ({
        type: 'text' as const,
        text,
        color: [0, 0, 0] as const,
        size,
        direction: 'auto' as const,
        align: 'start' as const,
        maxWidth: width,
      }));
      let y = 70;
      const places = contents.map((one, content) => {
        const at = page[content]?.at ?? ([isRtl ? 525 : 70, y] as const);
        y += engine.measureText(one.text, one)[1] + 12;
        return { content, page: 0, at, anchor: [isRtl ? 1 : 0, 0] as const };
      });
      const written = engine.stamp(blankPage(engine), contents, places);
      const scale = 200 / 72;
      const drawn = rotated(withRules(engine.renderPage(written, 0, scale), rules, scale), how);
      engine.addPicture(
        document,
        { ...drawn, isPhoto: false },
        { page: 'a4', orientation: 'auto', margin: 'none' },
      );
    }
    const shown =
      how.isTurned === true ? engine.assemble([{ document, page: 0, rotation: 90 }]) : document;
    return engine.save(shown, { pack: true });
  } finally {
    engine.closeAll();
  }
}

/** Several scans as one file, and pages of other files between them. */
export async function filePdf(parts: readonly (Scan | Blob)[]): Promise<Blob> {
  const engine = createMupdfEngine();
  try {
    const bytes = parts.map(async (part) =>
      (part instanceof Blob ? part : scanPdf(part)).arrayBuffer(),
    );
    const ids = (await Promise.all(bytes)).map((one) =>
      engine.open(bytesSource(new Uint8Array(one))),
    );
    return engine.save(engine.merge(ids), { pack: true });
  } finally {
    engine.closeAll();
  }
}

/** The page of a scan as a picture by itself, as a phone or a scanner also saves it. */
export async function scanPicture(scan: Scan): Promise<Blob> {
  const engine = createMupdfEngine();
  try {
    const id = engine.open(bytesSource(new Uint8Array(await scanPdf(scan).arrayBuffer())));
    return engine.renderPicture(id, 0, { format: 'jpg', dpi: 200 });
  } finally {
    engine.closeAll();
  }
}

/** White paper of A4: a picture of one colour. */
function blankPage(engine: Engine): number {
  const document = engine.newDocument();
  const pixels = new Uint8ClampedArray(4 * 595 * 842).fill(255);
  engine.addPicture(
    document,
    { width: 595, height: 842, pixels, isPhoto: false },
    { page: 'a4', orientation: 'portrait', margin: 'none' },
  );
  return document;
}

export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** The same picture on a sheet that lay crooked, or on its side. Both turn around the middle. */
function rotated(
  from: Pixels,
  { slant = 0, isTurned = false }: Pick<Scan, 'slant' | 'isTurned'>,
): Pixels {
  if (slant === 0 && !isTurned) return from;
  // On its side the top is at the left, which a rotation of the page by 90 degrees makes right.
  const [width, height] = isTurned ? [from.height, from.width] : [from.width, from.height];
  const angle = ((isTurned ? -90 : slant) * Math.PI) / 180;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const pixels = new Uint8ClampedArray(4 * width * height).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [across, down] = [x + 0.5 - width / 2, y + 0.5 - height / 2];
      const u = from.width / 2 + across * cos + down * sin - 0.5;
      const v = from.height / 2 - across * sin + down * cos - 0.5;
      for (let colour = 0; colour < 3; colour++)
        pixels[4 * (y * width + x) + colour] = between(from, u, v, colour);
    }
  }
  return { width, height, pixels };
}

/** The colour at a place between dots, from the four around it. Outside is paper. */
function between({ width, height, pixels }: Pixels, u: number, v: number, colour: number): number {
  const [left, top] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [u - left, v - top];
  const dot = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height
      ? 255
      : (pixels[4 * (y * width + x) + colour] ?? 255);
  return (
    (1 - b) * ((1 - a) * dot(left, top) + a * dot(left + 1, top)) +
    b * ((1 - a) * dot(left, top + 1) + a * dot(left + 1, top + 1))
  );
}

/** A sheet with nothing but specks, some hundred thousand of them, as from a copy of a copy. */
export function speckled(width: number, height: number): Pixels {
  const pixels = new Uint8ClampedArray(4 * width * height).fill(255);
  const specks = new Uint32Array(pixels.buffer);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) if (x % 5 < 2 && y % 5 < 2) specks[y * width + x] = 0xff000000;
  return { width, height, pixels };
}

/** That sheet as a PDF file. Reading it would take for ever, so no tool does (docs/tools/recognition.md). */
export function speckledPdf(): Blob {
  const engine = createMupdfEngine();
  try {
    const document = engine.newDocument();
    engine.addPicture(
      document,
      { ...speckled(2480, 3508), isPhoto: false },
      { page: 'a4', orientation: 'portrait', margin: 'none' },
    );
    return engine.save(document, { pack: true });
  } finally {
    engine.closeAll();
  }
}

/** How pale the ink of a page is, how grey its paper, and how much noise a scanner put over both. */
export interface Paleness {
  readonly ink: number;
  readonly paper: number;
  readonly noise: number;
}

/** The same page in pale print. The noise is the same in every run. */
export function pale<P extends Pixels>(page: P, { ink, paper, noise }: Paleness): P {
  let state = 7;
  const dice = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const pixels = new Uint8ClampedArray(page.pixels.length).fill(255);
  for (let at = 0; at < pixels.length; at += 4) {
    // Three dice make noise that is nearly normal.
    const grain = noise === 0 ? 0 : (dice() + dice() + dice() - 1.5) * 2 * noise;
    for (let colour = at; colour < at + 3; colour++)
      pixels[colour] = ink + ((page.pixels[colour] ?? 255) / 255) * (paper - ink) + grain;
  }
  return { ...page, pixels };
}
