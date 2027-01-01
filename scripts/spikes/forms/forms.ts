import type { Box, Field, FormPage } from './form.ts';

/** The made forms of the study. Every name and every answer in them is made up. */

const DATE = 'dd/mm/yyyy';
const row = (at: number) => 90 + at * 42;

interface Words {
  readonly title: string;
  readonly rtl: boolean;
  /** By the id of the field: its name in the file, which is also what stands beside it. */
  readonly names: Readonly<Record<string, string>>;
  readonly sizes: readonly string[];
  readonly countries: readonly string[];
  readonly languages: readonly string[];
  readonly clear: string;
}

const ENGLISH: Words = {
  title: 'Registration',
  rtl: false,
  names: {
    name: 'Name',
    own: 'Name in Arabic',
    address: 'Address',
    postcode: 'Postcode',
    birth: 'Date of birth',
    amount: 'Amount',
    pin: 'Code word',
    agree: 'I agree',
    size: 'Size',
    country: 'Country',
    languages: 'Languages',
    reference: 'Reference',
    signature: 'Signature',
    clear: 'Clear',
  },
  sizes: ['Small', 'Medium', 'Large'],
  countries: ['Oman', 'Germany', 'Spain'],
  languages: ['Arabic', 'English', 'French'],
  clear: 'Clear the form',
};

const ARABIC: Words = {
  title: 'استمارة تسجيل',
  rtl: true,
  names: {
    name: 'الاسم',
    own: 'الاسم بالخط المرفق',
    address: 'العنوان',
    postcode: 'الرمز البريدي',
    birth: 'تاريخ الميلاد',
    amount: 'المبلغ',
    pin: 'كلمة السر',
    agree: 'أوافق',
    size: 'المقاس',
    country: 'البلد',
    languages: 'اللغات',
    reference: 'المرجع',
    signature: 'التوقيع',
    clear: 'مسح',
  },
  sizes: ['صغير', 'وسط', 'كبير'],
  countries: ['عمان', 'ألمانيا', 'إسبانيا'],
  languages: ['العربية', 'الإنجليزية', 'الفرنسية'],
  clear: 'مسح الاستمارة',
};

/** One field of every kind, in the order in which people read them. */
function kinds({ title, rtl, names, sizes, countries, languages, clear }: Words): FormPage {
  const WIDE = 300;
  const place = (at: number, width: number = WIDE, height = 24): Box => [
    rtl ? 420 - width : 175,
    row(at),
    width,
    height,
  ];
  const nameOf = (id: string) => ({ id, name: names[id] ?? id, help: names[id] ?? id });
  const align = rtl ? ('right' as const) : ('left' as const);
  const beside = (at: number): Box => [rtl ? 420 - 16 - at * 90 : 175 + at * 90, row(9), 16, 16];
  const fields: Field[] = [
    { ...nameOf('name'), kind: 'text', box: place(0), align, required: true },
    { ...nameOf('own'), kind: 'text', box: place(1), align, font: 'arabic' },
    {
      ...nameOf('address'),
      kind: 'text',
      box: [place(2)[0], row(2), WIDE, 60],
      align,
      lines: true,
    },
    { ...nameOf('postcode'), kind: 'text', box: place(4, 120), cells: 6 },
    {
      ...nameOf('birth'),
      kind: 'text',
      box: place(5, 120),
      align,
      format: `AFDate_FormatEx("${DATE}");`,
      keys: `AFDate_KeystrokeEx("${DATE}");`,
    },
    {
      ...nameOf('amount'),
      kind: 'text',
      box: place(6, 120),
      align: 'right',
      format: 'AFNumber_Format(2, 0, 0, 0, "", true);',
      keys: 'AFNumber_Keystroke(2, 0, 0, 0, "", true);',
    },
    { ...nameOf('pin'), kind: 'text', box: place(7, 120), secret: true },
    { ...nameOf('agree'), kind: 'tick', box: place(8, 16, 16) },
    {
      ...nameOf('size'),
      kind: 'radio',
      box: beside(0),
      options: ['S', 'M', 'L'],
      boxes: [0, 1, 2].map(beside),
    },
    { ...nameOf('country'), kind: 'choice', box: place(10), options: countries },
    {
      ...nameOf('languages'),
      kind: 'choice',
      box: [place(11)[0], row(11), WIDE, 56],
      options: languages,
      list: true,
    },
    {
      ...nameOf('reference'),
      kind: 'text',
      box: place(13, 120),
      align,
      value: 'F-2027-17',
      readOnly: true,
    },
    { ...nameOf('signature'), kind: 'signature', box: [place(14)[0], row(14), WIDE, 40] },
    { ...nameOf('clear'), kind: 'button', box: place(15.5, 120), caption: clear },
  ];
  const labels = fields.map(({ id, name, box }) => ({
    text: name,
    at: [rtl ? 540 : 50, box[1] + (id === 'agree' || id === 'size' ? 0 : 3)] as const,
    fromRight: rtl,
  }));
  const sizeNames = sizes.map((text, at) => ({
    text,
    at: [rtl ? beside(at)[0] - 5 : beside(at)[0] + 21, row(9)] as const,
    fromRight: rtl,
  }));
  return {
    words: [
      { text: title, at: [rtl ? 540 : 50, 40], size: 18, fromRight: rtl },
      ...labels,
      ...sizeNames,
    ],
    fields,
  };
}

/** Three lines of an order with their sums: the calls that every program writes, and one line of our own. */
function sums(): FormPage {
  const list = (names: readonly string[]) =>
    `new Array(${names.map((name) => `"${name}"`).join(', ')})`;
  const money = 'AFNumber_Format(2, 0, 0, 0, "", true);';
  const keys = 'AFNumber_Keystroke(2, 0, 0, 0, "", true);';
  const cell = (id: string, x: number, y: number, more: Partial<Field> = {}): Field =>
    ({
      id,
      name: id,
      help: id,
      kind: 'text',
      box: [x, y, 90, 22],
      align: 'right',
      format: money,
      keys,
      ...more,
    }) as Field;
  const lines = [1, 2, 3];
  const fields = [
    ...lines.flatMap((at) => [
      cell(`quantity${String(at)}`, 150, 100 + at * 32),
      cell(`price${String(at)}`, 260, 100 + at * 32),
      cell(`line${String(at)}`, 370, 100 + at * 32, {
        readOnly: true,
        sum: `AFSimple_Calculate("PRD", ${list([`quantity${String(at)}`, `price${String(at)}`])});`,
      }),
    ]),
    cell('net', 370, 240, {
      readOnly: true,
      sum: `AFSimple_Calculate("SUM", ${list(['line1', 'line2', 'line3'])});`,
    }),
    cell('tax', 370, 272, {
      readOnly: true,
      sum: 'event.value = Math.round(Number(this.getField("net").value) * 15) / 100;',
    }),
    cell('total', 370, 304, {
      readOnly: true,
      sum: `AFSimple_Calculate("SUM", ${list(['net', 'tax'])});`,
    }),
  ];
  return {
    words: [
      { text: 'Order', at: [50, 40], size: 18 },
      { text: 'Quantity', at: [150, 105] },
      { text: 'Price', at: [260, 105] },
      { text: 'Sum', at: [370, 105] },
      { text: 'Net', at: [300, 242] },
      { text: 'Tax, 15%', at: [300, 274] },
      { text: 'Total', at: [300, 306] },
    ],
    fields,
  };
}

/** One date in five fields that differ in the format they ask for. */
function dates(): FormPage {
  const formats = ['dd/mm/yyyy', 'mm/dd/yyyy', 'dd.mm.yyyy', 'yyyy-mm-dd', 'd mmm yyyy'];
  return {
    words: [
      { text: 'Dates', at: [50, 40], size: 18 },
      ...formats.map((text, at) => ({ text, at: [50, 92 + at * 42] as const })),
      { text: 'the same, without a script', at: [50, 92 + 5 * 42] },
    ],
    fields: [
      ...formats.map((format): Field => ({
        id: format,
        name: format,
        kind: 'text',
        box: [220, 90 + formats.indexOf(format) * 42, 150, 24],
        format: `AFDate_FormatEx("${format}");`,
        keys: `AFDate_KeystrokeEx("${format}");`,
      })),
      { id: 'plain', name: 'plain', kind: 'text', box: [220, 90 + 5 * 42, 150, 24] },
    ],
  };
}

/** The fifth of March 1990, as each field asks for it. */
export const typedDates: Readonly<Record<string, string>> = {
  'dd/mm/yyyy': '05/03/1990',
  'mm/dd/yyyy': '03/05/1990',
  'dd.mm.yyyy': '05.03.1990',
  'yyyy-mm-dd': '1990-03-05',
  'd mmm yyyy': '5 Mar 1990',
  plain: '05/03/1990',
};

/**
 * Two columns of three. The entries stand in an order that nobody would read, so the order of the Tab key says
 * whether a reader takes that of the entries or that of the page.
 */
function order(page: number, tabs: FormPage['tabs'], note: string): FormPage {
  const places = [0, 1, 2].flatMap((down) => [0, 1].map((across) => ({ down, across })));
  const ids = places.map(
    ({ down, across }) => `p${String(page)}-r${String(down + 1)}c${String(across + 1)}`,
  );
  return {
    words: [{ text: note, at: [50, 40], size: 14 }],
    fields: places.map(({ down, across }, at) => ({
      id: ids[at] ?? '',
      name: ids[at] ?? '',
      kind: 'text',
      box: [60 + across * 260, 110 + down * 60, 200, 26],
    })),
    order: [5, 2, 0, 3, 1, 4].map((at) => ids[at] ?? ''),
    ...(tabs === undefined ? {} : { tabs }),
  };
}

export interface MadeForm {
  readonly pages: readonly FormPage[];
  readonly rtl?: boolean;
}

export const forms: Readonly<Record<string, MadeForm>> = {
  'kinds-en': { pages: [kinds(ENGLISH)] },
  'kinds-ar': { pages: [kinds(ARABIC)], rtl: true },
  sums: { pages: [sums()] },
  dates: { pages: [dates()] },
  'order-none': { pages: [order(1, undefined, 'No order named')] },
  'order-rows': { pages: [order(1, 'R', 'By rows')] },
  'order-columns': { pages: [order(1, 'C', 'By columns')] },
  'order-entries': { pages: [order(1, 'W', 'By entries')] },
  // The page speaks of tags, which these files have not.
  'order-tags': { pages: [order(1, 'S', 'By tags, without tags')] },
  'order-rows-rtl': { pages: [order(1, 'R', 'By rows, right to left')], rtl: true },
};

/** What the study types. Chosen so that each could go wrong: joined letters, mixed digits, brackets, a second line. */
export const answers = {
  latin: 'Zoë Müller',
  arabic: 'محمد بن عبدالله 2027',
  lines: 'شارع السلطان قابوس 17\nMuscat (عمان)',
  postcode: '11234',
  birth: '05/03/1990',
  amount: '1234.5',
  pin: 'geheim',
} as const;
