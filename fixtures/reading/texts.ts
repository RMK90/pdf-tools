import type { TestDocument } from '../../scripts/competitor/documents.ts';

/**
 * Texts that the rules of packages/reading were not made with. All of it is made up. "first" is the set
 * of S21, after which one rule was corrected. "second" was written before the rules of S22 were.
 */
export type ReadingText = Pick<TestDocument, 'blocks' | 'direction'>;

const heading = (text: string) => ({ type: 'heading', text }) as const;
const text = (value: string) => ({ type: 'text', text: value }) as const;
const table = (...rows: string[][]) => ({ type: 'table', rows }) as const;

export const unseenTexts: Readonly<Record<'first' | 'second', readonly ReadingText[]>> = {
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
