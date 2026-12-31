/** Made documents of the kinds that the study speaks of. Names and numbers are invented. */
export interface Sample {
  readonly name: string;
  readonly direction: 'ltr' | 'rtl';
  readonly from: readonly string[];
  readonly to: readonly string[];
  readonly title: string;
  readonly before: readonly string[];
  readonly head?: readonly string[];
  readonly rows?: readonly (readonly string[])[];
  readonly after: readonly string[];
}

const long =
  'Thank you for the time you gave us last week. We have gone through the plans for the reading room and would like to go ahead with the second version, which keeps the old shelves along the north wall and moves the desks to the windows.';
const longArabic =
  'نشكركم على الوقت الذي منحتمونا إياه الأسبوع الماضي. راجعنا مخططات قاعة القراءة ونود المضي في النسخة الثانية التي تُبقي الرفوف القديمة على الجدار الشمالي وتنقل المكاتب إلى جانب النوافذ، بموجب العرض رقم 2026-17 المرسل من شركة Cedar House (بيروت).';

const items = (count: number, words: readonly string[], currency: string) =>
  Array.from({ length: count }, (_, at) => {
    const amount = (at % 7) + 1;
    const price = 40 + at * 5;
    return [
      String(at + 1),
      words[at % words.length] ?? '',
      String(amount),
      price.toFixed(2),
      `${(amount * price).toFixed(2)} ${currency}`,
    ];
  });

const english = [
  'Oak shelf, 90 cm',
  'Delivery and fitting on the second floor, with the old shelves taken away',
  'Desk lamp',
];
const arabic = [
  'رف من خشب البلوط، 90 سم',
  'التوصيل والتركيب في الطابق الثاني مع نقل الرفوف القديمة',
  'مصباح مكتب',
];

export const letter = (paragraphs: number, times = 1): Sample => ({
  name: `letter-${String(paragraphs)}`,
  direction: 'ltr',
  from: ['Cedar House Library', '12 Hill Road, Springfield'],
  to: ['Ms Ada Brown', 'Brown Joinery', '4 Mill Lane, Springfield'],
  title: 'Reading room: second version',
  before: [
    '31 December 2026',
    'Dear Ms Brown,',
    ...Array.from({ length: paragraphs }, () => Array(times).fill(long).join(' ')),
  ],
  after: ['Yours sincerely,', 'Zoë Ünal'],
});

export const letterArabic = (paragraphs: number, times = 1): Sample => ({
  name: `letter-arabic-${String(paragraphs)}`,
  direction: 'rtl',
  from: ['مكتبة بيت الأرز', 'شارع التل 12، بيروت'],
  to: ['السيدة سلمى حداد', 'منجرة حداد', 'شارع المطاحن 4، بيروت'],
  title: 'الموضوع: قاعة القراءة، النسخة الثانية',
  before: [
    '31 ديسمبر 2026',
    'تحية طيبة وبعد،',
    ...Array.from({ length: paragraphs }, () => Array(times).fill(longArabic).join(' ')),
  ],
  after: ['وتفضلوا بقبول فائق الاحترام،', 'ليلى منصور'],
});

export const invoice = (rows: number): Sample => ({
  name: `invoice-${String(rows)}`,
  direction: 'ltr',
  from: ['Brown Joinery', '4 Mill Lane, Springfield'],
  to: ['Cedar House Library', '12 Hill Road, Springfield'],
  title: 'Invoice 2026-17',
  before: ['31 December 2026'],
  head: ['No.', 'Description', 'Quantity', 'Price', 'Amount'],
  rows: items(rows, english, 'EUR'),
  after: ['Please pay within 30 days.'],
});

export const invoiceArabic = (rows: number): Sample => ({
  name: `invoice-arabic-${String(rows)}`,
  direction: 'rtl',
  from: ['منجرة حداد', 'شارع المطاحن 4، بيروت'],
  to: ['مكتبة بيت الأرز', 'شارع التل 12، بيروت'],
  title: 'فاتورة رقم 2026-17',
  before: ['31 ديسمبر 2026'],
  head: ['الرقم', 'الوصف', 'الكمية', 'السعر', 'المبلغ'],
  rows: items(rows, arabic, 'ريال'),
  after: ['يرجى الدفع خلال 30 يومًا.'],
});

/** Share of the width of each column of a table. */
export const COLUMNS = [0.08, 0.47, 0.13, 0.14, 0.18] as const;

export const samples = [
  letter(3),
  letterArabic(3),
  // Longer paragraphs, which go on to the next page.
  letter(12, 3),
  letterArabic(12, 3),
  invoice(6),
  invoiceArabic(6),
  invoice(60),
  invoiceArabic(60),
];

/** Every word, to look for in what is read back. */
export const wordsOf = ({ from, to, title, before, head = [], rows = [], after }: Sample) =>
  [...from, ...to, title, ...before, ...head, ...rows.flat(), ...after]
    .flatMap((text) => text.split(/\s+/))
    .filter(Boolean);
