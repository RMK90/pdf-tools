import type { TestDocument } from '../../scripts/competitor/documents.ts';

/**
 * Texts that the rules of packages/reading were not made with. All of it is made up. "first" is the set
 * of S21, after which one rule was corrected. "second" was written before the rules of S22 were, "third"
 * before those of S39: columns that begin with short headings, and letters that the page slants.
 */
export type ReadingText = Pick<TestDocument, 'blocks' | 'direction'>;

const heading = (text: string) => ({ type: 'heading', text }) as const;
const text = (value: string) => ({ type: 'text', text: value }) as const;
/** In a column, "# " begins a heading, and "/ " a paragraph in italics. */
const columns = (one: string[], other: string[]) =>
  ({ type: 'columns', columns: [one, other] }) as const;
const table = (...rows: string[][]) => ({ type: 'table', rows }) as const;

export const unseenTexts: Readonly<Record<'first' | 'second' | 'third', readonly ReadingText[]>> = {
  first: [
    {
      direction: 'rtl',
      blocks: [
        heading('محضر الجلسة رقم 7 لعام 2026'),
        text(
          'اجتمعت اللجنة يوم 12/02/2026 عند الساعة 10:45 صباحًا، وحضر 9 أعضاء من أصل 11، وغاب السيد Karim Haddad بسبب السفر.',
        ),
        text(
          'وافقت اللجنة على شراء 3 أجهزة من نوع ThinkPad X1 بسعر 1,199.99 دولار للجهاز، أي بخصم 15% (نحو 540 دولارًا).',
        ),
        text(
          'للتواصل: office@example.org أو الهاتف 06-555-0199، والملف محفوظ باسم report_v2.pdf على الخادم.',
        ),
      ],
    },
    {
      direction: 'rtl',
      blocks: [
        heading('وصفة خبز الزعتر'),
        text(
          'اخلط ٥٠٠ غرام من الطحين مع ٧ غرامات من الخميرة، ثم أضف ٣٢٠ مليلترًا من الماء الدافئ. اترك العجين يرتاح ٤٥ دقيقة؛ لا أكثر!',
        ),
        text('الأفضل ألا تفتح الفرن خلال أول ١٠ دقائق، لأن الهواء البارد يُفسد القشرة.'),
        table(
          ['المادة', 'الكمية', 'السعر'],
          ['طحين', '٥٠٠ غ', '١٫٢٥'],
          ['زيت زيتون', '٦٠ مل', '٢٫٤٠'],
          ['زعتر', '٣٠ غ', '٠٫٨٠'],
        ),
      ],
    },
    {
      direction: 'ltr',
      blocks: [
        heading('Travel notes: Aqaba and Wadi Rum'),
        text(
          'The sign at the gate said أهلًا وسهلًا in red, and below it the price: 25 dinars for two people (children free).',
        ),
        text(
          'Our guide, called سالم by everyone, had driven the same 4x4 since 1998. The office of the file (first floor) opens at 9:30.',
        ),
        table(['Place', 'الاسم', 'Km'], ['Aqaba', 'العقبة', '330'], ['Wadi Rum', 'وادي رم', '320']),
      ],
    },
  ],
  second: [
    {
      direction: 'rtl',
      blocks: [
        heading('إعلان وظيفة: مهندس شبكات'),
        text(
          'تعلن الشركة عن حاجتها إلى مهندس شبكات لديه خبرة لا تقل عن 4 سنوات، ويجيد العمل على أنظمة Linux وWindows Server 2022.',
        ),
        text(
          'الراتب بين 900 و1,350 دينارًا شهريًا حسب الخبرة، إضافة إلى تأمين صحي [يشمل العائلة] وإجازة سنوية مدتها 21 يومًا.',
        ),
        text(
          'تُرسل السيرة الذاتية إلى jobs@example.com قبل 31-08-2026، مع كتابة الرمز NET-07/B في عنوان الرسالة.',
        ),
      ],
    },
    {
      direction: 'rtl',
      blocks: [
        heading('كشف درجات الفصل الأول ٢٠٢٦/٢٠٢٥'),
        table(
          ['الطالب', 'الرياضيات', 'اللغة العربية', 'المعدل'],
          ['هدى منصور', '٩٥', '٨٨', '٩١٫٥'],
          ['يحيى بركات', '٧٨', '٩٤', '٨٦'],
          ['مي الشهري', '٨٩', '٩٠', '٨٩٫٥'],
        ),
        text(
          'ملاحظة: المعدل أعلى من ٩٠٪ يعني «ممتاز»، وتُسلَّم الشهادات يوم الخميس عند الساعة ٩:٣٠ في مكتب المديرة.',
        ),
      ],
    },
    {
      direction: 'ltr',
      blocks: [
        heading('Meeting summary, 3 July 2026'),
        text(
          'Both sides agreed that clause 4.2 (القوة القاهرة) stays as it is, and that the fee drops from $1,800 to $1,650.',
        ),
        text(
          'Next call: Tuesday at 14:00, +962 6 555 0142. Please read annex B-3 before; it is 12 pages long.',
        ),
      ],
    },
  ],
  third: [
    {
      direction: 'rtl',
      blocks: [
        heading('نشرة الحي، العدد 14'),
        columns(
          [
            '# الحديقة',
            'أعيد افتتاح الحديقة العامة يوم السبت الماضي بعد أعمال استمرت 8 أشهر، وزرعت فيها 240 شجرة جديدة.',
            'تفتح الأبواب من الساعة 7:30 صباحا حتى العاشرة مساء، والدخول مجاني للجميع طوال أيام الأسبوع.',
            '# المكتبة',
            'وصلت إلى المكتبة كتب جديدة للأطفال، ويمكن استعارة ثلاثة منها لمدة أسبوعين.',
          ],
          [
            'تجتمع لجنة الحي في أول يوم أحد من كل شهر، ويستطيع كل ساكن أن يحضر الاجتماع وأن يقدم اقتراحا مكتوبا.',
            '# الطرق',
            'يبدأ إصلاح الشارع الرئيسي في 03/09/2026، وتتحول الحافلات رقم 12 و15 إلى شارع البحر حتى نهاية العمل.',
            '/ يرجى من السكان عدم إيقاف السيارات على جانبي الشارع خلال هذه الفترة من الصباح حتى المساء.',
          ],
        ),
      ],
    },
    {
      direction: 'ltr',
      blocks: [
        heading('Harbour walk'),
        text('A leaflet for visitors who have about two hours and like to go on foot.'),
        columns(
          [
            '# Start',
            'Begin at the old customs house, which was built in 1874 and holds a small museum on its ground floor.',
            'Turn left behind it and follow the wall until you see the green light at the end of the pier.',
            '# Boats',
            'The ferry leaves every 40 minutes. A ticket costs 3.50 and is sold on board.',
          ],
          [
            '# Food',
            'Two cafes stand beside the fish market. The smaller one opens at 6:15, when the first boats return.',
            '/ In winter both of them are closed on Mondays, and the market ends one hour earlier than in summer.',
            '# Rain',
            'If the weather turns, the covered arcade behind the market leads back to the station in ten minutes.',
          ],
        ),
      ],
    },
    {
      direction: 'ltr',
      blocks: [
        heading('Tools to borrow'),
        table(
          ['Tool', 'What to know before you take it home'],
          ['Drill', 'Comes with two batteries and a charger'],
          ['Ladder', 'Reaches up to 4 metres, needs two people'],
          ['Saw', 'Please bring it back clean and dry'],
          ['Pump', 'Only for water, never for oil or paint'],
        ),
        columns(
          [
            'Everything on this list can be kept for one week. After that a reminder is sent, and after two more weeks the deposit is used.',
          ],
          [
            '# Deposit',
            'It is 20 for small tools and 50 for the large ones, paid in cash and given back at once.',
          ],
        ),
      ],
    },
    {
      direction: 'rtl',
      blocks: [
        heading('شروط الاستعارة'),
        columns(
          [
            '/ تبقى الأدوات ملكا للجمعية، ولا يجوز إعارتها لشخص آخر من دون موافقة مكتوبة من المكتب.',
            'من يتأخر أكثر من 10 أيام يدفع غرامة قدرها 2.50 دينار عن كل يوم، ولا يستعير شيئا قبل أن يدفعها.',
          ],
          [
            '# الاتصال',
            'المكتب مفتوح من الأحد إلى الخميس، ورقم الهاتف 04-555-0178. لا نرد على الرسائل يوم الجمعة.',
          ],
        ),
      ],
    },
  ],
};

/** A short text in Persian and one in Urdu: their letters must not be made Arabic. */
export const otherLanguages: Readonly<Record<'fa' | 'ur', ReadingText>> = {
  fa: {
    direction: 'rtl',
    blocks: [
      text(
        'این کتاب کوچک دربارهٔ گلهای بهاری است و برای کودکان نوشته شده. چاپ دوم آن پنج بخش دارد.',
      ),
      text('دیروز پدرم یک نسخه از آن را خرید. گفت که تصویرهایش بسیار زیبا هستند.'),
    ],
  },
  ur: {
    direction: 'rtl',
    blocks: [
      text(
        'یہ کتاب بچوں کے لیے لکھی گئی ہے۔ اس میں پانچ کہانیاں ہیں اور ہر کہانی کے ساتھ ایک تصویر ہے۔',
      ),
    ],
  },
};
