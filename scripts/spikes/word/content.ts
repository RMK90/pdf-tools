import type { Run, Section, TextBlock } from './blocks.ts';

/**
 * The text of the two made files: a heading, paragraphs with numbers and a word of the other script, a
 * ruled table, both kinds of list, and a page in two columns. Its words, order and parts are known, so
 * these two files need nobody to read them first.
 */
const make = (isRtl: boolean) => {
  const block = (kind: TextBlock['kind'], ...runs: (string | Run)[]): TextBlock => ({
    kind,
    isRtl,
    runs: runs.map((run) => (typeof run === 'string' ? { text: run } : run)),
  });
  return {
    title: (level: number, text: string): TextBlock => ({ ...block('heading', text), level }),
    says: (...runs: (string | Run)[]) => block('paragraph', ...runs),
    items: (labels: readonly string[], texts: readonly string[]): TextBlock[] =>
      texts.map((text, at) => ({ ...block('item', text), label: labels[at] ?? '•' })),
    table: (...rows: string[][]) => ({ kind: 'table', isRtl, rows }) as const,
  };
};

const bold = (text: string): Run => ({ text, isBold: true });
const NUMBERS = ['1.', '2.', '3.'];

const ar = make(true);
export const arabic: readonly Section[] = [
  {
    columns: 1,
    blocks: [
      ar.title(1, 'تقرير المبيعات السنوي'),
      ar.says(
        'بلغت المبيعات في عام 2025 نحو 1,250.75 دينار، أي بزيادة 12.5% عن العام السابق. وقد أعدت هذا التقرير إدارة ',
        bold('Finance'),
        ' في الشركة بتاريخ 15/06/2026، وراجعه ثلاثة من المدققين قبل نشره.',
      ),
      ar.says(
        'ارتفع عدد العملاء (الأفراد والشركات) إلى 4,800 عميل، ولا يشمل ذلك الطلبات التي ألغيت. ',
        bold('الأرقام نهائية'),
        ' ولن تتغير بعد الآن إلا إذا طلبت الإدارة مراجعة جديدة لها.',
      ),
      ar.title(2, 'النتائج حسب الربع'),
      ar.table(
        ['الربع', 'المبيعات', 'النمو'],
        ['الأول', '310.20', '8%'],
        ['الثاني', '295.10', '11%'],
        ['الثالث', '645.45', '17%'],
      ),
      ar.title(2, 'الخطوات القادمة'),
      ...ar.items(
        [],
        [
          'فتح فرع جديد في الإسكندرية قبل نهاية العام',
          'إطلاق خدمة Online للعملاء الجدد',
          'تدريب 25 موظفا على النظام الجديد',
        ],
      ),
      ar.says('وتنفذ هذه الخطوات بالترتيب التالي، على أن تبدأ كل خطوة بعد انتهاء التي قبلها:'),
      ...ar.items(NUMBERS, ['إعداد الميزانية', 'اختيار الموقع المناسب', 'توقيع العقد مع المالك']),
    ],
  },
  {
    columns: 2,
    startsPage: true,
    blocks: [
      ar.title(2, 'عن المدينة'),
      ar.says(
        'تقع المدينة على ساحل البحر المتوسط، ويعيش فيها أكثر من خمسة ملايين نسمة. وهي من أقدم مدن المنطقة، وقد أسست قبل أكثر من 2300 سنة لتكون ميناء للتجارة بين الشرق والغرب.',
      ),
      ar.says(
        'اشتهرت المدينة بمكتبتها القديمة التي ضمت كتبا من بلدان كثيرة. وقد افتتحت مكتبة جديدة في عام 2002 في المكان نفسه تقريبا، وتضم اليوم قاعات للقراءة ومتاحف ومركزا للمؤتمرات.',
      ),
      ar.says(
        'يعمل كثير من السكان في الميناء والصناعة والسياحة. وتمر بالميناء أغلب واردات البلاد، ولذلك فإن الطرق المؤدية إليه مزدحمة في معظم أيام الأسبوع.',
      ),
      ar.title(2, 'المناخ والسياحة'),
      ar.says(
        'المناخ معتدل طوال السنة، فالصيف حار قليلا والشتاء ممطر. ويزور المدينة سياح من داخل البلاد وخارجها، وأكثرهم يأتي بين شهري يونيو وسبتمبر عندما تكون الشواطئ مفتوحة.',
      ),
      ar.says(
        'يستطيع الزائر أن يصل إليها بالقطار في أقل من ثلاث ساعات. وتتوفر معلومات عن المواعيد في موقع Railways على الإنترنت، كما يمكن شراء التذاكر في المحطة.',
      ),
    ],
  },
];

const en = make(false);
export const english: readonly Section[] = [
  {
    columns: 1,
    blocks: [
      en.title(1, 'Annual sales report'),
      en.says(
        'Sales in 2025 came to about 1,250.75 dinars, which is 12.5% more than in the year before. This report was written by ',
        bold('Finance'),
        ' on 15/06/2026, and three auditors have read it before it was published. The word مبيعات means sales.',
      ),
      en.says(
        'The number of customers (people and companies) rose to 4,800, not counting orders that were cancelled. ',
        bold('The figures are final'),
        ' and will not change any more, unless the management asks for them to be looked at again.',
      ),
      en.title(2, 'Results by quarter'),
      en.table(
        ['Quarter', 'Sales', 'Growth'],
        ['First', '310.20', '8%'],
        ['Second', '295.10', '11%'],
        ['Third', '645.45', '17%'],
      ),
      en.title(2, 'Next steps'),
      ...en.items(
        [],
        [
          'Open a new branch in Alexandria before the end of the year',
          'Start the online service for new customers',
          'Train 25 employees in the new system',
        ],
      ),
      en.says(
        'These steps are taken in the order below, and each begins when the one before is done:',
      ),
      ...en.items(NUMBERS, ['Prepare the budget', 'Choose a suitable place', 'Sign the contract']),
    ],
  },
  {
    columns: 2,
    startsPage: true,
    blocks: [
      en.title(2, 'About the city'),
      en.says(
        'The city lies on the coast of the Mediterranean, and more than five million people live in it. It is one of the oldest cities of the region, founded over 2300 years ago as a port for trade between east and west.',
      ),
      en.says(
        'It was known for its old library, which held books from many countries. A new library was opened in 2002 in nearly the same place, and today it has reading rooms, museums and a centre for conferences.',
      ),
      en.says(
        'Many of the people work in the port, in industry and in tourism. Most imports of the country pass through the port, so the roads that lead to it are crowded on most days of the week.',
      ),
      en.title(2, 'Climate and visitors'),
      en.says(
        'The climate is mild all year: summer is a little hot and winter has rain. Visitors come from inside and outside the country, most of them between June and September, when the beaches are open.',
      ),
      en.says(
        'A visitor can get there by train in less than three hours. The times are on the website of the railways, and tickets can also be bought at the station.',
      ),
    ],
  },
];
