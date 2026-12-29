import { deflateSync } from 'node:zlib';
import type {
  Block,
  Cell,
  Direction,
  DocumentBlocks,
  Heading,
  ItemNumber,
  List,
  LeftOut,
  PageBlocks,
  Paragraph,
  Picture,
  Run,
  Section,
  Table,
} from '@pdf-tools/reading';

/** Documents with every kind of block, written by hand, for the tests and for a look in Word. */
type Said = string | (Partial<Run> & { readonly text: string });

export const makerOf = (direction: Direction) => {
  const run = (said: Said): Run => {
    const own = typeof said === 'string' ? { text: said } : said;
    const isLatin = /\p{Script=Latin}/u.test(own.text) && !/\p{Script=Arabic}/u.test(own.text);
    return {
      direction: isLatin ? 'ltr' : direction,
      size: 11,
      isBold: false,
      isItalic: false,
      colour: '000000',
      ...own,
    };
  };
  const runs = (said: readonly Said[]) => said.map(run);
  const says = (...said: Said[]): Paragraph => ({
    kind: 'paragraph',
    direction,
    align: 'start',
    runs: runs(said),
  });
  const cell = (said: Said, columnSpan = 1, rowSpan = 1): Cell => ({
    columnSpan,
    rowSpan,
    blocks: said === '' ? [] : [says(said)],
  });
  return {
    run,
    says,
    cell,
    title: (level: Heading['level'], text: string, more: Partial<Run> = {}): Heading => ({
      kind: 'heading',
      level,
      direction,
      align: 'start',
      runs: runs([{ text, size: 22 - level * 3, isBold: true, colour: '1f4e79', ...more }]),
    }),
    /** Each as label, text, and of a numbered one its kind and value. */
    list: (
      ...items: (readonly [
        label: string,
        text: Said,
        style?: ItemNumber['style'] | undefined,
        value?: number | undefined,
        depth?: number,
      ])[]
    ): List => ({
      kind: 'list',
      direction,
      items: items.map(([label, text, style, value, depth]) => ({
        direction,
        align: 'start',
        runs: runs([text]),
        depth: depth ?? 0,
        label,
        ...(style === undefined ? {} : { number: { style, value: value ?? 1 } }),
      })),
    }),
    table: (columns: readonly number[], headRows: number, ...rows: (Said | Cell)[][]): Table => ({
      kind: 'table',
      direction,
      columns,
      headRows,
      rows: rows.map((cells) =>
        cells.map((own) => (typeof own === 'object' && 'blocks' in own ? own : cell(own))),
      ),
    }),
    section: (columns: number, ...blocks: Block[]): Section => ({ columns, direction, blocks }),
  };
};

export const pageOf = (
  page: number,
  sections: readonly Section[],
  more: Partial<PageBlocks> = {},
): PageBlocks => ({
  page,
  width: 595,
  height: 842,
  source: 'places',
  sections,
  leftOut: [],
  notes: [],
  ...more,
});

export const documentOf = (
  pages: readonly PageBlocks[],
  pictures: ReadonlyMap<number, Picture> = new Map(),
): DocumentBlocks => ({ pages, pictures });

/** A PNG of two colours, darker at the right, so that a picture that is turned round can be seen. */
export function madePicture(width: number, height: number): Picture {
  const crcs = Array.from({ length: 256 }, (_, at) => {
    let value = at;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
  });
  const chunk = (type: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    let crc = 0xffffffff;
    for (const byte of body) crc = (crcs[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
    const [size, end] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(data.length);
    end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([size, body, end]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const rows = Array.from({ length: height }, () =>
    Buffer.from([
      0,
      ...Array.from({ length: width }, (_, x) =>
        x < width * 0.7 ? [0x9d, 0xc3, 0xe6] : [0x1f, 0x4e, 0x79],
      ).flat(),
    ]),
  );
  const bytes = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', new Uint8Array()),
  ]);
  return { type: 'image/png', bytes: new Uint8Array(bytes), width, height };
}

const header = (text: string): LeftOut => ({ text, why: 'header' });

const ar = makerOf('rtl');
const en = makerOf('ltr');

export const arabicDocument: DocumentBlocks = documentOf(
  [
    pageOf(
      0,
      [
        ar.section(
          1,
          { ...ar.title(1, 'تقرير المبيعات السنوي'), align: 'center' },
          ar.says(
            'بلغت المبيعات في عام 2025 نحو 1,250.75 دينار، أي بزيادة 12.5% عن العام السابق. وقد أعدت هذا التقرير إدارة ',
            { text: 'Finance', isBold: true },
            ' في الشركة بتاريخ 15/06/2026، وراجعه ',
            { text: 'ثلاثة من المدققين', isBold: true },
            ' قبل ',
            { text: 'نشره', isItalic: true, colour: 'c00000' },
            '.',
          ),
          {
            ...ar.says(
              'ارتفع عدد العملاء (الأفراد والشركات) إلى ٤٬٨٠٠ عميل، ولا يشمل ذلك الطلبات التي ألغيت. وتستخدم الشركة نظام Windows 11 وخدمة Online في كل فروعها، ولن تتغير الأرقام بعد الآن إلا إذا طلبت الإدارة مراجعة جديدة لها.',
            ),
            align: 'justify',
          },
          { ...ar.says('عمان، ١٥ حزيران ٢٠٢٦'), align: 'end' },
          ar.title(2, 'النتائج حسب الربع'),
          ar.table(
            [0.4, 0.2, 0.2, 0.2],
            2,
            [
              ar.cell({ text: 'الفرع', isBold: true }, 1, 2),
              ar.cell({ text: 'المبيعات بالدينار', isBold: true }, 2),
              ar.cell({ text: 'النمو', isBold: true }, 1, 2),
            ],
            [
              { text: 'الربع الأول', isBold: true },
              { text: 'الربع الثاني', isBold: true },
            ],
            ['عمان', '310.20', '295.10', '8%'],
            [ar.cell('إربد والزرقاء', 1, 2), '120.00', '98.50', '11%'],
            ['115.40', '101.75', ''],
            [ar.cell('المجموع', 3), '9.5%'],
          ),
          ar.title(2, 'الخطوات القادمة'),
          ar.list(
            ['•', 'فتح فرع جديد في الإسكندرية قبل نهاية العام'],
            ['–', 'اختيار المبنى', undefined, undefined, 1],
            ['–', 'توظيف 12 شخصا', undefined, undefined, 1],
            ['•', 'إطلاق خدمة Online للعملاء الجدد'],
          ),
          ar.says('وتنفذ هذه الخطوات بالترتيب التالي:'),
          ar.list(
            ['1.', 'إعداد الميزانية', 'decimal', 1],
            ['2.', 'اختيار الموقع المناسب', 'decimal', 2],
            ['(أ)', 'زيارة الموقع', 'abjad', 1, 1],
            ['(ب)', 'مقارنة الأسعار', 'abjad', 2, 1],
            ['(ج)', 'اختيار الأنسب منها', 'abjad', 3, 1],
          ),
        ),
      ],
      { leftOut: [header('الشركة الوطنية 2026')] },
    ),
    pageOf(1, [
      ar.section(
        1,
        ar.list(['3.', 'توقيع العقد مع المالك', 'decimal', 3], ['4.', 'بدء العمل', 'decimal', 4]),
        ar.says('أما المستندات المطلوبة فهي:'),
        ar.list(
          ['١-', 'صورة عن الهوية', 'arabic-indic', 1],
          ['٢-', 'كشف حساب لثلاثة أشهر', 'arabic-indic', 2],
          ['٣-', 'عقد الإيجار', 'arabic-indic', 3],
        ),
        ar.list(
          ['أ.', 'الاسم الكامل', 'alifbata', 1],
          ['ب.', 'العنوان', 'alifbata', 2],
          ['ت.', 'رقم الهاتف', 'alifbata', 3],
        ),
        { kind: 'picture', picture: 1, box: [400, 300, 540, 370], description: 'شعار "الشركة"' },
        ar.title(2, 'عن المدينة'),
      ),
      ar.section(
        2,
        ar.says(
          'تقع المدينة على ساحل البحر المتوسط، ويعيش فيها أكثر من خمسة ملايين نسمة. وهي من أقدم مدن المنطقة، وقد أسست قبل أكثر من 2300 سنة لتكون ميناء للتجارة بين الشرق والغرب.',
        ),
        ar.says(
          'اشتهرت المدينة بمكتبتها القديمة التي ضمت كتبا من بلدان كثيرة. وقد افتتحت مكتبة جديدة في عام 2002 في المكان نفسه تقريبا، وتضم اليوم قاعات للقراءة ومتاحف ومركزا للمؤتمرات.',
        ),
        ar.says(
          'يعمل كثير من السكان في الميناء والصناعة والسياحة. وتمر بالميناء أغلب واردات البلاد، ولذلك فإن الطرق المؤدية إليه مزدحمة في معظم أيام ',
        ),
      ),
    ]),
    pageOf(2, [
      ar.section(
        2,
        { ...ar.says('الأسبوع، ولا سيما في الصباح.'), continues: true },
        ar.says('المناخ معتدل طوال السنة، فالصيف حار قليلا والشتاء ممطر.'),
      ),
      ar.section(1, ar.says('انتهى التقرير.')),
    ]),
  ],
  new Map([[1, madePicture(140, 70)]]),
);

export const englishDocument: DocumentBlocks = documentOf(
  [
    pageOf(0, [
      en.section(
        1,
        en.title(1, 'Annual sales report'),
        en.says(
          'Sales in 2025 came to about 1,250.75 dinars. This report was written by ',
          { text: 'Finance', isBold: true },
          ' on 15/06/2026. The word ',
          { text: 'مبيعات', direction: 'rtl' },
          ' means ',
          { text: 'sales', isItalic: true },
          ', and R&D is <not> in it.',
        ),
        { ...en.says('Centred, with 2 < 3 & "quotes".'), align: 'center' },
        en.title(2, 'Rules'),
        en.list(
          ['1.', 'Prepare the budget', 'decimal', 1],
          ['1.1', 'Ask every branch', 'decimal', 1, 1],
          ['1.2', 'Add it all up', 'decimal', 2, 1],
          ['2.', 'Choose a suitable place', 'decimal', 2],
          ['2.1', 'Look at five of them', 'decimal', 1, 1],
          ['(a)', 'near the port', 'a', 1, 2],
          ['(b)', 'near the station', 'a', 2, 2],
        ),
        en.says('A paragraph stands between, and the list goes on:'),
        en.list(
          ['3.', 'Sign the contract', 'decimal', 3],
          ['iv.', 'A Roman four on its own', 'i', 4],
        ),
        en.list(['•', 'A dot'], ['o', 'A ring that is a letter', undefined, undefined, 1]),
        en.table(
          [0.5, 0.25, 0.25],
          1,
          [
            { text: 'Quarter', isBold: true, colour: 'ffffff' },
            { text: 'Sales', isBold: true, colour: 'ffffff' },
            { text: 'Growth', isBold: true, colour: 'ffffff' },
          ],
          ['First', '310.20', '8%'],
          ['Second', '295.10', ''],
        ),
        en.table([0.5, 0.5], 0, ['A second table', 'right below']),
        { kind: 'picture', picture: 7, box: [200, 600, 395, 700] },
      ),
    ]),
    pageOf(1, []),
    pageOf(
      2,
      [
        en.section(
          1,
          en.title(1, 'A wide page'),
          en.says('Year\t2024\t2025'),
          en.says('Sales\t1,100\t1,250'),
          { kind: 'picture', picture: 7, box: [0, 100, 842, 400] },
        ),
      ],
      { width: 842, height: 595 },
    ),
    pageOf(3, [], { notes: ['picture-only'] }),
  ],
  new Map([[7, madePicture(200, 100)]]),
);

/** Both languages in one file, and tables that hold more than one line. */
export const mixedDocument: DocumentBlocks = documentOf([
  pageOf(0, [
    en.section(
      1,
      en.title(1, 'Two languages'),
      en.says('English text comes first, from left to right.'),
      en.list(['1)', 'First', 'decimal', 1], ['2)', 'Second', 'decimal', 2]),
    ),
    ar.section(
      1,
      ar.title(2, 'النص العربي'),
      ar.says('ثم يأتي النص العربي من اليمين إلى اليسار، وفيه COVID-19 و١٢٣ و(أقواس).'),
      ar.list(['1)', 'أولا', 'decimal', 1], ['2)', 'ثانيا', 'decimal', 2]),
      ar.table(
        [0.3, 0.7],
        1,
        [
          { text: 'البند', isBold: true },
          { text: 'التفاصيل', isBold: true },
        ],
        [
          'المستندات',
          {
            columnSpan: 1,
            rowSpan: 1,
            blocks: [ar.says('يرفق مع الطلب:'), ar.list(['•', 'صورة شخصية'], ['•', 'جواز السفر'])],
          },
        ],
        ['Reference', 'رقم A-17 لعام 2026'],
      ),
    ),
    en.section(1, {
      ...en.table([0.5, 0.5], 0, ['left', 'right']),
      direction: 'ltr',
    }),
  ]),
]);
