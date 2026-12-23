/**
 * What the documents of the competitor test say. All of it is made up. The text of a file is what a
 * person would type when reading it from beginning to end.
 */
export type Block =
  | { readonly type: 'heading'; readonly text: string }
  | { readonly type: 'text'; readonly text: string }
  /** Two columns. In an Arabic document the first one stands on the right. */
  | { readonly type: 'columns'; readonly columns: readonly [readonly string[], readonly string[]] }
  /** Row by row, and in each row in reading direction. */
  | { readonly type: 'table'; readonly rows: readonly (readonly string[])[] };

/** How a page looks after it was printed and scanned. */
export interface Scan {
  readonly dpi: 150 | 200;
  /** Degrees. */
  readonly skew: number;
  /** Spread of the grain, of 255 levels of grey. */
  readonly noise: number;
}

export interface TestDocument {
  readonly id: string;
  readonly kind: 'ar-digital' | 'ar-scanned' | 'mixed' | 'table';
  /** What this file tests, for the list that the owner sees. */
  readonly about: string;
  readonly direction: 'rtl' | 'ltr';
  readonly blocks: readonly Block[];
  readonly scan?: Scan;
  /** Part of the quick round. */
  readonly isQuick?: true;
}

const heading = (text: string): Block => ({ type: 'heading', text });
const text = (value: string): Block => ({ type: 'text', text: value });

const letter: readonly Block[] = [
  heading('دعوة إلى اجتماع أولياء الأمور'),
  text(
    'يسرّ إدارة المدرسة أن تدعوكم إلى حضور الاجتماع السنوي لأولياء الأمور، وذلك في القاعة الكبرى بعد صلاة العصر. سنعرض خلال اللقاء خطة العام الدراسي الجديد، ونستمع إلى ملاحظاتكم واقتراحاتكم.',
  ),
  text(
    'نرجو منكم الحضور قبل الموعد بربع ساعة على الأقل، وإبلاغ المعلم المسؤول إذا تعذّر عليكم المجيء. يمكن للأطفال البقاء في المكتبة أثناء الاجتماع برفقة إحدى المعلمات.',
  ),
  text('شاكرين لكم حسن تعاونكم، ومتمنين لأبنائكم عامًا دراسيًا ناجحًا.'),
];

const invoice: readonly Block[] = [
  heading('إشعار بسداد فاتورة'),
  text(
    'تم استلام مبلغ 1,250.75 دينار عن الفاتورة رقم 48213 بتاريخ 15/03/2026، ويشمل المبلغ ضريبة قدرها 16% من قيمة الخدمات.',
  ),
  text(
    'الرصيد المتبقي في حسابكم هو 320.50 دينار، ويستحق السداد قبل يوم 30/04/2026. للاستفسار اتصلوا على الرقم 065551234 من الساعة 8:30 إلى الساعة 16:00.',
  ),
  text('عدد الوحدات المستهلكة 742 وحدة، مقابل 689 وحدة في الشهر السابق، أي بزيادة 53 وحدة.'),
];

const easternDigits: readonly Block[] = [
  heading('تقرير المكتبة العامة لعام ٢٠٢٥'),
  text(
    'زار المكتبة خلال العام ١٨٤٣٢ زائرًا، واستعاروا ٩٥٦٧ كتابًا. وبلغ عدد المشتركين الجدد ١٢٠٤ مشتركين، منهم ٣٧٨ طالبًا.',
  ),
  text(
    'تفتح المكتبة أبوابها من الساعة ٩ صباحًا إلى الساعة ٦ مساءً، وتقع في الطابق ٢ من المبنى رقم ٤٥. رقم الهاتف ٠٦٥٥٥٩٨٧٦.',
  ),
  text('أُضيف إلى الرفوف ٦١٠ كتب جديدة، وأُصلح ١٣٥ كتابًا قديمًا.'),
];

const diacritics: readonly Block[] = [
  heading('حِكَايَةُ الثَّعْلَبِ وَالعِنَبِ'),
  text('رَأَى ثَعْلَبٌ جَائِعٌ عُنْقُودًا مِنَ العِنَبِ مُعَلَّقًا فِي أَعْلَى الشَّجَرَةِ، فَقَفَزَ مَرَّةً بَعْدَ مَرَّةٍ، وَلَمْ يَصِلْ إِلَيْهِ.'),
  text('ثُمَّ مَضَى وَهُوَ يَقُولُ: هَذَا العِنَبُ حَامِضٌ، وَلَا حَاجَةَ لِي بِهِ.'),
];

const lamAlef: readonly Block[] = [
  heading('إعلان للأهالي والأصدقاء'),
  text(
    'لا يُسمح بالدخول إلا لحاملي البطاقات الأصلية. الآن يمكن للأعضاء تجديد اشتراكاتهم بلا أي رسوم إضافية، ولأول مرة خلال الأعوام الثلاثة الأخيرة.',
  ),
  text(
    'الاحتفال الأول يوم الأحد، والاحتفال الثاني يوم الثلاثاء. لا تنسوا إحضار الأوراق اللازمة لإتمام الإجراءات، ولا سيما الاستمارات والإيصالات.',
  ),
  text('للأسئلة والاستفسارات: مكتب الاستعلامات، الطابق الأرضي، خلال أوقات الدوام.'),
];

const punctuation: readonly Block[] = [
  heading('أسئلة وأجوبة عن الرحلة'),
  text('متى تنطلق الحافلة؟ تنطلق في السادسة صباحًا؛ فلا تتأخروا!'),
  text('ماذا أحضر معي؟ أحضر ما يلي: ماءً، وقبعة، وحذاءً مريحًا (ويُفضَّل أن يكون رياضيًا)، ووجبة خفيفة.'),
  text(
    'قال المشرف: «السلامة أولًا، ثم المتعة». هل توجد استراحة؟ نعم، توجد استراحتان: الأولى عند النبع، والثانية قرب القلعة.',
  ),
];

const newspaper: readonly Block[] = [
  heading('أخبار الحي'),
  {
    type: 'columns',
    columns: [
      [
        'افتتحت البلدية حديقة جديدة قرب السوق القديم، وزرعت فيها أشجار الزيتون والليمون.',
        'وقال أحد السكان إن المكان أصبح ملتقى للعائلات بعد غروب الشمس.',
        'وتضم الحديقة ملعبًا للأطفال وممرًا للمشي.',
      ],
      [
        'فاز فريق الحي ببطولة كرة القدم بعد مباراة مثيرة انتهت بهدف في الدقيقة الأخيرة.',
        'وسيحتفل اللاعبون مع جمهورهم مساء الجمعة في الساحة الرئيسية.',
        'ودعا المدرب الشباب إلى الانضمام للفريق.',
      ],
    ],
  },
];

const contract: readonly Block[] = [
  heading('عقد إيجار شقة سكنية'),
  text(
    'البند 1: يؤجر الطرف الأول للطرف الثاني الشقة رقم 12 في الطابق 3، ومساحتها 145 مترًا مربعًا، لمدة 24 شهرًا تبدأ من 01/06/2026.',
  ),
  text(
    'البند 2: قيمة الإيجار الشهري 350 دينارًا، وتُدفع خلال أول 5 أيام من كل شهر. وإذا تأخر الدفع أكثر من 10 أيام، تُضاف غرامة قدرها 2.5% من القيمة.',
  ),
  text('البند 3: يدفع الطرف الثاني تأمينًا قدره 700 دينار، ويسترده عند نهاية العقد.'),
];

const medicine: readonly Block[] = [
  heading('نشرة إرشادية للمرضى'),
  text(
    'يؤخذ الدواء مرتين في اليوم بعد الطعام، مع كوب كامل من الماء. لا تتجاوز الجرعة المحددة، ولا توقف العلاج قبل استشارة الطبيب.',
  ),
  text(
    'احفظ الدواء في مكان جاف وبارد بعيدًا عن متناول الأطفال. إذا نسيت إحدى الجرعات، فخذها حالما تتذكر، ولا تضاعف الجرعة التالية.',
  ),
  text('راجع الطبيب فورًا إذا ظهر طفح جلدي أو شعرت بضيق في التنفس.'),
];

const computers: readonly Block[] = [
  heading('دليل استخدام برنامج Atlas Office'),
  text(
    'افتح البرنامج من قائمة Start ثم اختر New Project لإنشاء مشروع جديد. احفظ الملف بصيغة DOCX أو PDF حسب الحاجة.',
  ),
  text(
    'يعمل البرنامج على نظام Windows 11 ويحتاج إلى مساحة خالية قدرها 20 غيغابايت على الأقل. لتحديث النسخة اضغط Help ثم Check for Updates وانتظر دقيقتين.',
  ),
  text('للدعم الفني راسلنا على help@example.com أو زر الموقع www.example.com في أي وقت.'),
];

const bilingual: readonly Block[] = [
  heading('شهادة حضور Certificate of Attendance'),
  text('تشهد أكاديمية النور بأن المشارك قد حضر الدورة التدريبية كاملة وعدد ساعاتها 40 ساعة.'),
  text('Al Noor Academy certifies that the participant attended the full course of 40 hours.'),
  text('عنوان الدورة: مبادئ إدارة المشاريع، من 05/01/2026 إلى 29/01/2026.'),
  text('Course title: Principles of Project Management, from 05/01/2026 to 29/01/2026.'),
];

const report: readonly Block[] = [
  heading('Quarterly report of the Amman branch'),
  text(
    'Sales grew by 12% in the first quarter, mostly in the region known as وسط البلد and nearby.',
  ),
  text('The slogan of the campaign, جودة بلا حدود, was printed on 3,500 posters.'),
  text('وقد شكر المدير فريق Marketing على جهوده، وأعلن عن مكافأة قدرها 250 دينارًا لكل موظف.'),
];

const sales: readonly Block[] = [
  heading('مبيعات الفروع'),
  {
    type: 'table',
    rows: [
      ['الفرع', 'المدينة', 'عدد الطلبات', 'المبلغ'],
      ['الشمالي', 'إربد', '312', '4,680.00'],
      ['الجنوبي', 'العقبة', '205', '3,075.50'],
      ['الغربي', 'السلط', '178', '2,314.25'],
      ['الشرقي', 'الزرقاء', '426', '6,390.75'],
      ['المجموع', 'كل المدن', '1,121', '16,460.50'],
    ],
  },
];

const timetable: readonly Block[] = [
  heading('جدول الحصص الأسبوعي'),
  {
    type: 'table',
    rows: [
      ['اليوم', 'الأولى', 'الثانية', 'القاعة'],
      ['الأحد', 'رياضيات', 'لغة عربية', '١٠١'],
      ['الاثنين', 'علوم', 'تاريخ', '٢٠٣'],
      ['الثلاثاء', 'جغرافيا', 'فنون', '١٠٥'],
      ['الأربعاء', 'حاسوب', 'رياضة', '٣٠٢'],
    ],
  },
  text('تبدأ الحصة الأولى في الساعة ٨ صباحًا، ومدة كل حصة ٤٥ دقيقة.'),
];

const stock: readonly Block[] = [
  heading('قائمة الأصناف في المستودع'),
  {
    type: 'table',
    rows: [
      ['الرمز', 'الصنف', 'Item', 'الكمية'],
      ['A104', 'ورق طباعة', 'Printing paper', '1500'],
      ['B220', 'أقلام حبر', 'Ink pens', '640'],
      ['C317', 'ملفات بلاستيكية', 'Plastic folders', '275'],
      ['D451', 'دفاتر ملاحظات', 'Notebooks', '980'],
    ],
  },
];

type Entry = Omit<TestDocument, 'id' | 'direction'> & Partial<Pick<TestDocument, 'direction'>>;

const entries: readonly Entry[] = [
  { kind: 'ar-digital', about: 'Plain letter', blocks: letter },
  {
    kind: 'ar-digital',
    about: 'Amounts and dates in Western digits',
    blocks: invoice,
    isQuick: true,
  },
  { kind: 'ar-digital', about: 'Arabic-Indic digits', blocks: easternDigits },
  { kind: 'ar-digital', about: 'Diacritics', blocks: diacritics },
  { kind: 'ar-digital', about: 'Lam-alef', blocks: lamAlef },
  { kind: 'ar-digital', about: 'Punctuation and brackets', blocks: punctuation },
  { kind: 'ar-digital', about: 'Two columns', blocks: newspaper },
  { kind: 'ar-digital', about: 'Contract with numbered clauses', blocks: contract },
  {
    kind: 'ar-scanned',
    about: 'Plain letter, clean scan',
    blocks: medicine,
    scan: { dpi: 200, skew: 0.4, noise: 6 },
    isQuick: true,
  },
  {
    kind: 'ar-scanned',
    about: 'Amounts and dates, tilted',
    blocks: invoice,
    scan: { dpi: 200, skew: -1.2, noise: 10 },
    isQuick: true,
  },
  {
    kind: 'ar-scanned',
    about: 'Arabic-Indic digits, low resolution',
    blocks: easternDigits,
    scan: { dpi: 150, skew: 0.8, noise: 8 },
  },
  {
    kind: 'ar-scanned',
    about: 'Lam-alef, grainy',
    blocks: lamAlef,
    scan: { dpi: 150, skew: -0.6, noise: 16 },
  },
  {
    kind: 'ar-scanned',
    about: 'Two columns, tilted',
    blocks: newspaper,
    scan: { dpi: 200, skew: 1.1, noise: 10 },
  },
  {
    kind: 'ar-scanned',
    about: 'Diacritics',
    blocks: diacritics,
    scan: { dpi: 200, skew: -0.5, noise: 8 },
  },
  { kind: 'mixed', about: 'English names inside Arabic', blocks: computers, isQuick: true },
  { kind: 'mixed', about: 'Both languages, line by line', blocks: bilingual },
  { kind: 'mixed', about: 'Arabic inside English', blocks: report, direction: 'ltr' },
  { kind: 'table', about: 'Amounts, ruled', blocks: sales },
  { kind: 'table', about: 'Arabic-Indic digits, ruled', blocks: timetable },
  { kind: 'table', about: 'Both languages, ruled', blocks: stock },
];

/** The 20 files, with an id that says what kind each one is: "ar-digital-01". */
export const documents: readonly TestDocument[] = entries.map((entry, index) => {
  const place = entries.slice(0, index + 1).filter(({ kind }) => kind === entry.kind).length;
  return { direction: 'rtl', ...entry, id: `${entry.kind}-${String(place).padStart(2, '0')}` };
});

/** The text in reading order: one line for each paragraph and each row of a table. */
export const truthOf = ({ blocks }: Pick<TestDocument, 'blocks'>): string =>
  blocks
    .flatMap((block) => {
      if (block.type === 'columns') return block.columns.flat();
      if (block.type === 'table') return block.rows.map((row) => row.join(' '));
      return [block.text];
    })
    .join('\n');
