import type { Locale } from '../locales.ts';
import { documentsAt, photoText } from './measured/index.ts';
import type { Details, Question } from './types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
  readonly goodToKnow: readonly string[];
}
type InBoth = Readonly<Record<Locale, OwnText>>;
type Items = readonly [typed: string, scans: string, photos: string];
type Asked = readonly [question: string, answer: string];

const scanDpi = documentsAt('en', '2mb').dpi('scan', 1);

const english = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `What fits in ${size}`,
    note: `Measured on our own test files, with scans at ${scanDpi} dpi and photos of ${photoText('en').megapixels} megapixels. Yours may differ.`,
    items: [
      { name: 'Typed documents', text: typed },
      { name: 'Colour scans', text: scans },
      { name: 'Phone photos, one per page', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    { question: 'Is my file uploaded?', answer: "No. It's compressed on your device." },
  ],
  goodToKnow,
});

const arabic = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  questions: readonly Asked[],
  ...goodToKnow: readonly string[]
): OwnText => ({
  description,
  details: {
    heading: `ما الذي يتسع له حجم ${size}؟`,
    note: `قياسات على ملفات اختبار: مسح بدقة ${scanDpi} نقطة في البوصة، وصور بدقة ${photoText('ar').megapixels} ميجابكسل.`,
    items: [
      { name: 'المستندات المكتوبة', text: typed },
      { name: 'المستندات الممسوحة بالألوان', text: scans },
      { name: 'صور الهاتف، صورة في كل صفحة', text: photos },
    ],
    next,
  },
  faq: [
    ...questions.map(([question, answer]) => ({ question, answer })),
    { question: 'هل يُرفع ملفي؟', answer: 'لا. يُضغط على جهازك.' },
  ],
  goodToKnow,
});

function at100kb(): InBoth {
  const [en, ar] = [documentsAt('en', '100kb'), documentsAt('ar', '100kb')];
  return {
    en: english(
      '100 KB',
      'Compress PDF to 100 KB or less for a form with a strict limit. There is usually room for one scanned page or a typed letter. Free, nothing uploaded.',
      [
        `10 typed pages were ${en.fits('typed', 10)} and needed no change. 50 pages came to ${en.misses('typed', 50)} in letters and fonts alone, and those can't shrink.`,
        `One page just fits: ${en.fits('scan', 1)} at ${en.dpi('scan', 1)} dpi, soft but readable. Two pages stopped at ${en.misses('scan', 2)}.`,
        `One photo fits at ${en.dpi('photos', 1)} dpi, two at ${en.dpi('photos', 2)}. Five didn't: they ended at ${en.misses('photos', 5)}.`,
      ],
      { text: 'Got two scanned pages? Both fit in the next size up:', variant: '200kb' },
      [
        [
          'Why does my two-page scan stay above 100 KB?',
          `A scanned page is one large image, and ours needed about ${en.leastPage('scan')} even at the lowest resolution. Remove a page, or scan again in black and white.`,
        ],
        [
          'Can people still read a scan this small?',
          'Headings and normal text, yes. Footnotes and stamps may be lost, so check the first page before you send it.',
        ],
      ],
      "Typed text stays perfectly sharp at any size, because it isn't an image.",
      'Black and white scans are much smaller than colour ones from the start.',
    ),
    ar: arabic(
      '100 كيلوبايت',
      'صغّر PDF إلى 100 كيلو بايت أو أقل، لنموذج حدّه صارم. يتسع هذا الحجم عادةً لصفحة ممسوحة واحدة أو رسالة مكتوبة. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `بلغت 10 صفحات مكتوبة ${ar.fits('typed', 10)} ولم تحتج إلى تغيير. أما 50 صفحة فبلغت حروفها وخطوطها وحدها ${ar.misses('typed', 50)}، وهذه لا تصغر.`,
        `صفحة واحدة بالكاد: ${ar.fits('scan', 1)} بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، أقل حدّة لكنها مقروءة. وتوقفت صفحتان عند ${ar.misses('scan', 2)}.`,
        `صورة واحدة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة، أو صورتان بدقة ${ar.dpi('photos', 2)}. أما خمس صور فتوقفت عند ${ar.misses('photos', 5)}.`,
      ],
      { text: 'لديك صفحتان ممسوحتان؟ يتسع لهما الحجم التالي:', variant: '200kb' },
      [
        [
          'لماذا يبقى مستندي الممسوح من صفحتين أكبر من 100 كيلوبايت؟',
          `الصفحة الممسوحة صورة كبيرة، واحتاجت صفحتنا إلى نحو ${ar.leastPage('scan')} حتى بأدنى دقة. احذف صفحة، أو امسح المستند من جديد بالأبيض والأسود.`,
        ],
        [
          'هل يبقى المستند الممسوح مقروءًا بهذا الحجم؟',
          'العناوين والنص العادي نعم. وقد تضيع الحواشي والأختام، فراجع الصفحة الأولى قبل الإرسال.',
        ],
      ],
      'النص المكتوب يبقى حادًا تمامًا في أي حجم لأنه ليس صورة.',
      'المسح بالأبيض والأسود ينتج ملفات أصغر بكثير من المسح بالألوان.',
    ),
  };
}

function at200kb(): InBoth {
  const [en, ar] = [documentsAt('en', '200kb'), documentsAt('ar', '200kb')];
  return {
    en: english(
      '200 KB',
      'Shrink a PDF to 200 KB or less, for a certificate or an ID card in an online form. One scanned page usually stays clear. Free, and nothing is uploaded.',
      [
        `A 50-page report is ${en.fits('typed', 50)} with its fonts, so it needs no change. 200 pages are too many, at ${en.misses('typed', 200)}.`,
        `One page keeps ${en.dpi('scan', 1)} dpi, which is clear on screen. Two pages drop to ${en.dpi('scan', 2)}. Five stopped at ${en.misses('scan', 5)}.`,
        `One photo keeps ${en.dpi('photos', 1)} dpi, two keep ${en.dpi('photos', 2)}, and five just fit at ${en.dpi('photos', 5)}. Ten ended at ${en.misses('photos', 10)}.`,
      ],
      { text: 'Two scanned pages with small print read better with more room:', variant: '300kb' },
      [
        [
          'Is 200 KB enough for a certificate or an ID card?',
          `Yes, for one page in colour: ours came to ${en.fits('scan', 1)}. Put both sides of a card on the same page before you scan.`,
        ],
        [
          'I have five scanned pages. What can I do?',
          "Send only the pages you're asked for, split them over two files, or scan them again in black and white.",
        ],
      ],
      'Every extra page adds its paper to the file, and the paper takes up more than the words.',
      `Images never go below ${en.dpi('scan', 2)} dpi, so a long scan can stay above the limit.`,
    ),
    ar: arabic(
      '200 كيلوبايت',
      'صغّر حجم ملف PDF إلى 200 كيلو بايت أو أقل، لشهادة أو بطاقة هوية في نموذج. تبقى الصفحة الممسوحة واضحة عادةً. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `تقرير من 50 صفحة حجمه ${ar.fits('typed', 50)} مع خطوطه، فلا يحتاج إلى تغيير. أما 200 صفحة فكثيرة، إذ بلغت ${ar.misses('typed', 200)}.`,
        `الصفحة الواحدة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة وهي واضحة على الشاشة، والصفحتان بدقة ${ar.dpi('scan', 2)}. وتوقفت خمس صفحات عند ${ar.misses('scan', 5)}.`,
        `صورة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة، وصورتان بدقة ${ar.dpi('photos', 2)}، وخمس بالكاد بدقة ${ar.dpi('photos', 5)}. وانتهت عشر صور عند ${ar.misses('photos', 10)}.`,
      ],
      { text: 'صفحتان ممسوحتان بخط صغير تُقرآن أسهل مع مساحة أكبر:', variant: '300kb' },
      [
        [
          'هل تكفي 200 كيلوبايت لشهادة أو بطاقة هوية؟',
          `نعم، لصفحة واحدة بالألوان: بلغت صفحتنا ${ar.fits('scan', 1)}. ضع وجهي البطاقة على صفحة واحدة قبل المسح.`,
        ],
        [
          'لديّ خمس صفحات ممسوحة. ماذا أفعل؟',
          'أرسل الصفحات المطلوبة فقط، أو وزّعها على ملفين، أو امسحها من جديد بالأبيض والأسود.',
        ],
      ],
      'كل صفحة إضافية تزيد الملف بورقتها كاملة، والورقة تشغل أكثر مما تشغله الكلمات.',
      `لا تقل دقة الصور عن ${ar.dpi('scan', 2)} نقطة في البوصة، فقد يبقى المستند الممسوح الطويل فوق الحد.`,
    ),
  };
}

function at300kb(): InBoth {
  const [en, ar] = [documentsAt('en', '300kb'), documentsAt('ar', '300kb')];
  return {
    en: english(
      '300 KB',
      'Reduce a PDF to 300 KB or less for a form that limits uploads. One or two scanned pages usually stay easy to read. Free, and nothing is uploaded.',
      [
        `Letters, contracts and reports pass unchanged: 50 pages took ${en.fits('typed', 50)}. 200 pages stayed at ${en.misses('typed', 200)}.`,
        `One page at ${en.dpi('scan', 1)} dpi looks close to the paper, and two share the room at ${en.dpi('scan', 2)}. About ${en.most('scan')} pages is the limit.`,
        `Two photos keep ${en.dpi('photos', 2)} dpi and five keep ${en.dpi('photos', 5)}. Ten are too many, at ${en.misses('photos', 10)}.`,
      ],
      { text: 'Five scanned pages fit in the next size:', variant: '500kb' },
      [
        [
          'Why is my result well below 300 KB?',
          `Image quality goes down in fixed steps, and you get the best one that fits. Our five photos ended at ${en.fits('photos', 5)}, because one step better was too large.`,
        ],
        [
          'Should I send two scanned pages as one file?',
          `Two files are sharper. Alone, our page kept ${en.dpi('scan', 1)} dpi. Together with a second one, each kept ${en.dpi('scan', 2)}.`,
        ],
      ],
      '300 KB is a maximum, not a size to fill.',
      `Five scanned pages missed it at ${en.misses('scan', 5)}, so leave out any you don't need.`,
    ),
    ar: arabic(
      '300 كيلوبايت',
      'قلّل حجم PDF إلى 300 كيلو بايت أو أقل لنموذج يحدّ حجم الملفات. تسهل عادةً قراءة صفحة أو صفحتين ممسوحتين. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      [
        `تمر الرسائل والعقود والتقارير كما هي: شغلت 50 صفحة ${ar.fits('typed', 50)}. وبقيت 200 صفحة عند ${ar.misses('typed', 200)}.`,
        `صفحة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة قريبة من الورقة الأصلية، وصفحتان بدقة ${ar.dpi('scan', 2)}. والحد نحو ${ar.most('scan')} صفحات.`,
        `صورتان بدقة ${ar.dpi('photos', 2)} نقطة في البوصة، وخمس بدقة ${ar.dpi('photos', 5)}. أما عشر صور فكثيرة، إذ بلغت ${ar.misses('photos', 10)}.`,
      ],
      { text: 'خمس صفحات ممسوحة تدخل في الحجم التالي:', variant: '500kb' },
      [
        [
          'لماذا جاءت النتيجة أقل بكثير من 300 كيلوبايت؟',
          `تنخفض جودة الصور على درجات ثابتة، وتحصل على أفضل درجة تناسب الحد. انتهت صورنا الخمس عند ${ar.fits('photos', 5)} لأن الدرجة الأعلى تجاوزته.`,
        ],
        [
          'هل أرسل صفحتين ممسوحتين في ملف واحد؟',
          `ملفان منفصلان أوضح. احتفظت الصفحة وحدها بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، ومع صفحة ثانية بقي لكل منهما ${ar.dpi('scan', 2)}.`,
        ],
      ],
      'الرقم 300 كيلوبايت سقف، لا حجم ينبغي ملؤه.',
      `تجاوزته خمس صفحات ممسوحة بحجم ${ar.misses('scan', 5)}، فاترك ما لا تحتاجه منها.`,
    ),
  };
}

function at500kb(): InBoth {
  const [en, ar] = [documentsAt('en', '500kb'), documentsAt('ar', '500kb')];
  return {
    en: english(
      '500 KB',
      'Compress your PDF to 500 KB or less, for an application with a few scanned pages. Get the best quality that fits. Free, and nothing is uploaded.',
      [
        `A whole book fits. Our 200 pages were ${en.fits('typed', 200)} with fonts, and needed no change.`,
        `One page keeps ${en.dpi('scan', 1)} dpi, two keep ${en.dpi('scan', 2)}, and five just fit at ${en.dpi('scan', 5)}. Ten were still ${en.misses('scan', 10)}.`,
        `Five photos fill it at ${en.dpi('photos', 5)} dpi. Ten fit at ${en.dpi('photos', 10)}, fine to look at but not to print.`,
      ],
      { text: 'For ten scanned pages, take this one:', variant: '1mb' },
      [
        [
          'Can I print a scan after this?',
          `A single page, yes: at ${en.dpi('scan', 1)} dpi, letters have clean edges on paper. Five pages look blurred in print, so keep the original.`,
        ],
        [
          'How many pages of a contract fit in 500 KB?',
          `200 pages if it was saved from a word processor, but only about ${en.most('scan')} if it was scanned in colour.`,
        ],
      ],
      'For a signed contract, keep the typed file and add only the signature page as a scan. That saves most of the space.',
      `Two scanned pages at ${en.dpi('scan', 2)} dpi are fine to read on screen.`,
    ),
    ar: arabic(
      '500 كيلوبايت',
      'صغّر ملف PDF إلى 500 كيلو بايت أو أقل، لطلب فيه بضع صفحات ممسوحة، بأفضل جودة تناسب هذا الحجم. مجانًا وبدون تسجيل، ولا يُرفع ملفك أبدًا.',
      [
        `يتسع لكتاب كامل. بلغت 200 صفحة مع خطوطها ${ar.fits('typed', 200)} ولم تحتج إلى تغيير.`,
        `صفحة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، وصفحتان بدقة ${ar.dpi('scan', 2)}، وخمس بالكاد بدقة ${ar.dpi('scan', 5)}. وبقيت عشر صفحات عند ${ar.misses('scan', 10)}.`,
        `خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة تملؤه. وتدخل عشر بدقة ${ar.dpi('photos', 10)}، للعرض لا للطباعة.`,
      ],
      { text: 'لعشر صفحات ممسوحة، اختر هذا الحجم:', variant: '1mb' },
      [
        [
          'هل يمكن طباعة المستند الممسوح بعد ذلك؟',
          `نعم، إن كان صفحة واحدة: حروفها بدقة ${ar.dpi('scan', 1)} نقطة في البوصة واضحة على الورق. أما خمس صفحات فتبدو ضبابية، فاحتفظ بالأصل.`,
        ],
        [
          'كم صفحة من عقد تدخل في 500 كيلوبايت؟',
          `200 صفحة إذا حُفظ العقد من برنامج كتابة، ونحو ${ar.most('scan')} صفحات فقط إذا مُسح بالألوان.`,
        ],
      ],
      'لعقد موقّع، احتفظ بالملف المكتوب وأضف صفحة التوقيع وحدها ممسوحة، فتوفّر معظم المساحة.',
      `صفحتان ممسوحتان بدقة ${ar.dpi('scan', 2)} نقطة في البوصة مناسبتان للقراءة على الشاشة.`,
    ),
  };
}

function at1mb(): InBoth {
  const [en, ar] = [documentsAt('en', '1mb'), documentsAt('ar', '1mb')];
  return {
    en: english(
      '1 MB',
      'Reduce PDF size to 1 MB or less, for several documents in one upload. About five scanned pages usually stay clear on screen. Free, nothing uploaded.',
      [
        `Rarely a problem: 200 pages used less than half of it. Only 1,000 pages of pure text went over, at ${en.misses('typed', 1000)}.`,
        `One page keeps ${en.dpi('scan', 1)} dpi, five keep ${en.dpi('scan', 5)} and are clear on screen, and ten turn soft at ${en.dpi('scan', 10)}. Twenty stopped at ${en.misses('scan', 20)}.`,
        `Five photos at ${en.dpi('photos', 5)} dpi, ten at ${en.dpi('photos', 10)}, or twenty at ${en.dpi('photos', 20)}.`,
      ],
      { text: 'More than ten scanned pages? The next size holds twenty:', variant: '2mb' },
      [
        [
          'How can a file lose most of its size?',
          `Scanners store more detail than you can see. Our ten scanned pages went from ${en.before('scan', 10)} to ${en.fits('scan', 10)} when their images dropped from ${scanDpi} to ${en.dpi('scan', 10)} dpi.`,
        ],
        [
          'Can I put several documents in one 1 MB file?',
          'Yes. About five scanned pages fit well. Closer to ten, small print suffers.',
        ],
      ],
      'Add typed documents from their original files, not as scanned printouts. They take almost no space and leave more for the scans.',
    ),
    ar: arabic(
      '1 ميجابايت',
      'خفّض حجم PDF إلى 1 ميجا أو أقل، لعدة مستندات في ملف واحد. تبقى خمس صفحات ممسوحة واضحة عادةً على الشاشة. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      [
        `نادرًا ما تواجه مشكلة: لم تشغل 200 صفحة نصف المساحة. ولم يتجاوزها إلا 1000 صفحة من النص الخالص بحجم ${ar.misses('typed', 1000)}.`,
        `صفحة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، وخمس بدقة ${ar.dpi('scan', 5)} وهي واضحة على الشاشة، وعشر بدقة ${ar.dpi('scan', 10)} وهي أقل حدّة. وتوقفت عشرون عند ${ar.misses('scan', 20)}.`,
        `خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة، أو عشر بدقة ${ar.dpi('photos', 10)}، أو عشرون بدقة ${ar.dpi('photos', 20)}.`,
      ],
      { text: 'أكثر من عشر صفحات ممسوحة؟ يتسع الحجم التالي لعشرين:', variant: '2mb' },
      [
        [
          'كيف يفقد الملف معظم حجمه؟',
          `تحفظ الماسحات تفاصيل أكثر مما تراه. نزلت صفحاتنا العشر الممسوحة من ${ar.before('scan', 10)} إلى ${ar.fits('scan', 10)} عندما انخفضت دقة صورها من ${scanDpi} إلى ${ar.dpi('scan', 10)} نقطة في البوصة.`,
        ],
        [
          'هل يمكن جمع عدة مستندات في ملف واحد حجمه 1 ميجابايت؟',
          'نعم. تتسع المساحة جيدًا لخمس صفحات ممسوحة تقريبًا، وكلما اقتربت من عشر تأثر الخط الصغير.',
        ],
      ],
      'أضف المستندات المكتوبة من ملفاتها الأصلية، لا مطبوعة ثم ممسوحة، فلا تكاد تشغل مساحة وتتركها للصفحات الممسوحة.',
    ),
  };
}

function at2mb(): InBoth {
  const [en, ar] = [documentsAt('en', '2mb'), documentsAt('ar', '2mb')];
  return {
    en: english(
      '2 MB',
      'Compress any PDF to 2 MB or less for a portal that limits uploads. Short scans are usually still good enough to print. Free, and nothing is uploaded.',
      [
        `Nearly all pass unchanged. 200 pages took ${en.fits('typed', 200)}, and only 1,000 pages went slightly over, at ${en.misses('typed', 1000)}.`,
        `One page passes exactly as scanned. Five keep ${en.dpi('scan', 5)} dpi, ten keep ${en.dpi('scan', 10)} and twenty keep ${en.dpi('scan', 20)}.`,
        `One photo keeps ${en.dpi('photos', 1)} dpi, enough for a good print. Five keep ${en.dpi('photos', 5)}, ten ${en.dpi('photos', 10)} and twenty ${en.dpi('photos', 20)}.`,
      ],
      { text: 'If ten scanned pages have to stay crisp, allow a little more:', variant: '3mb' },
      [
        [
          'Will my scan lose quality at 2 MB?',
          `Not if it's below the limit already: our single page was ${en.before('scan', 1)} and came back unchanged. Five pages are reduced to ${en.dpi('scan', 5)} dpi, which still prints well.`,
        ],
        [
          'How many scanned pages fit in 2 MB?',
          `About ${en.most('scan')} in colour, at the lowest resolution. With fewer pages, each one keeps more detail.`,
        ],
      ],
      'For a long scan, split the PDF in two and send both parts. Each page keeps more detail that way.',
    ),
    ar: arabic(
      '2 ميجابايت',
      'اضغط أي ملف PDF إلى 2 ميجا أو أقل، لبوابة تحدّ حجم الملفات. تصلح المستندات الممسوحة القصيرة عادةً للطباعة. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      [
        `تمر كلها تقريبًا من دون تغيير. شغلت 200 صفحة ${ar.fits('typed', 200)}، ولم يتجاوز الحد قليلًا إلا 1000 صفحة بحجم ${ar.misses('typed', 1000)}.`,
        `تمر الصفحة الواحدة كما مُسحت. وتحتفظ خمس صفحات بدقة ${ar.dpi('scan', 5)} نقطة في البوصة، وعشر بدقة ${ar.dpi('scan', 10)}، وعشرون بدقة ${ar.dpi('scan', 20)}.`,
        `صورة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة تكفي لطباعة جيدة. ولخمس صور ${ar.dpi('photos', 5)}، ولعشر ${ar.dpi('photos', 10)}، ولعشرين ${ar.dpi('photos', 20)}.`,
      ],
      { text: 'إذا كان لا بد أن تبقى عشر صفحات ممسوحة حادة، فزد المساحة قليلًا:', variant: '3mb' },
      [
        [
          'هل يفقد المستند الممسوح جودته عند 2 ميجابايت؟',
          `لا، إذا كان دون الحد أصلًا: كان حجم صفحتنا ${ar.before('scan', 1)} وعادت كما هي. وتنخفض خمس صفحات إلى ${ar.dpi('scan', 5)} نقطة في البوصة، وهي جيدة للطباعة.`,
        ],
        [
          'كم صفحة ممسوحة تدخل في 2 ميجابايت؟',
          `نحو ${ar.most('scan')} صفحة بالألوان بأدنى دقة. وكلما قلّت الصفحات، احتفظت كل صفحة بتفاصيل أكثر.`,
        ],
      ],
      'إذا كان المستند الممسوح طويلًا، فقسّمه إلى ملفين وأرسلهما معًا، فتحتفظ كل صفحة بتفاصيل أكثر.',
    ),
  };
}

function at3mb(): InBoth {
  const [en, ar] = [documentsAt('en', '3mb'), documentsAt('ar', '3mb')];
  const [lessEn, lessAr] = [documentsAt('en', '2mb'), documentsAt('ar', '2mb')];
  return {
    en: english(
      '3 MB',
      'Shrink your PDF to 3 MB or less, a size that suits scans of about ten pages. Small print usually stays readable. Free, and nothing is uploaded.',
      [
        `No practical limit: even 1,000 pages of text, at ${en.fits('typed', 1000)}, needed no compression.`,
        `Ten pages keep ${en.dpi('scan', 10)} dpi, enough for small print. Twenty keep ${en.dpi('scan', 20)}, and five keep ${en.dpi('scan', 5)}.`,
        `Five photos keep ${en.dpi('photos', 5)} dpi and ten keep ${en.dpi('photos', 10)}, good on screen and on paper. Twenty keep ${en.dpi('photos', 20)}.`,
      ],
      { text: 'Twenty scanned pages keep much more detail here:', variant: '5mb' },
      [
        [
          'Is 3 MB worth it over 2 MB?',
          `For ten pages, yes: scans went from ${lessEn.dpi('scan', 10)} to ${en.dpi('scan', 10)} dpi, and photos from ${lessEn.dpi('photos', 10)} to ${en.dpi('photos', 10)}. Five scanned pages looked the same in both.`,
        ],
        [
          'How many scanned sheets fit in 3 MB?',
          `Twenty in colour came to ${en.fits('scan', 20)}. The limit is about ${en.most('scan')}, where text loses its edges.`,
        ],
      ],
      'Scanning both sides? Leave out empty backs, since each one counts as a full page.',
    ),
    ar: arabic(
      '3 ميجابايت',
      'اجعل حجم PDF لا يتجاوز 3 ميجا، وهو حجم يناسب نحو عشر صفحات ممسوحة. يبقى الخط الصغير مقروءًا عادةً. مجانًا وبدون تسجيل، ولا يُرفع ملفك أبدًا.',
      [
        `لا حد عمليًا: حتى 1000 صفحة من النص، بحجم ${ar.fits('typed', 1000)}، لم تحتج إلى ضغط.`,
        `عشر صفحات بدقة ${ar.dpi('scan', 10)} نقطة في البوصة تكفي لقراءة الخط الصغير. ولعشرين صفحة ${ar.dpi('scan', 20)}، ولخمس ${ar.dpi('scan', 5)}.`,
        `خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة وعشر بدقة ${ar.dpi('photos', 10)}، جيدة على الشاشة والورق. ولعشرين صورة ${ar.dpi('photos', 20)}.`,
      ],
      { text: 'عشرون صفحة ممسوحة تحتفظ بتفاصيل أكثر بكثير هنا:', variant: '5mb' },
      [
        [
          'هل يستحق 3 ميجابايت العناء بدلًا من 2 ميجابايت؟',
          `لعشر صفحات نعم: ارتفعت دقة المسح من ${lessAr.dpi('scan', 10)} إلى ${ar.dpi('scan', 10)} نقطة في البوصة، والصور من ${lessAr.dpi('photos', 10)} إلى ${ar.dpi('photos', 10)}. أما خمس صفحات ممسوحة فلم تختلف.`,
        ],
        [
          'كم ورقة ممسوحة تدخل في 3 ميجابايت؟',
          `بلغت عشرون ورقة بالألوان ${ar.fits('scan', 20)}. والحد نحو ${ar.most('scan')} ورقة، وعندها تفقد الحروف حوافها.`,
        ],
      ],
      'تمسح الوجهين؟ اترك الظهور الفارغة، فكل منها يُحسب صفحة كاملة.',
    ),
  };
}

function at5mb(): InBoth {
  const [en, ar] = [documentsAt('en', '5mb'), documentsAt('ar', '5mb')];
  return {
    en: english(
      '5 MB',
      'Get a PDF down to 5 MB or less, to send by email or upload to a portal. Ten scanned pages usually look almost the same. Free, and nothing is uploaded.',
      [
        'Nothing to do: 1,000 pages of text filled less than half of it. If a typed file is larger, it contains images.',
        `Five pages keep ${en.dpi('scan', 5)} dpi, ten keep ${en.dpi('scan', 10)} and twenty keep ${en.dpi('scan', 20)}. All read well, and up to ten print well.`,
        `Ten photos keep ${en.dpi('photos', 10)} dpi, enough for a printed album. Twenty keep ${en.dpi('photos', 20)}.`,
      ],
      { text: 'For a thick stack of scans or a large album, use more room:', variant: '10mb' },
      [
        [
          'Will anyone notice that the file was compressed?',
          `Hardly, up to ten scanned pages: ${en.dpi('scan', 10)} dpi is as much as most screens show. For longer files, zoom in on the smallest print to check.`,
        ],
        [
          'My file is still above 5 MB. What now?',
          `It probably has more than ${en.most('scan')} scanned pages, or many drawings and fonts, which aren't reduced. Split the PDF by file size instead.`,
        ],
      ],
      'You can compare the first page before and after, side by side, before you download.',
    ),
    ar: arabic(
      '5 ميجابايت',
      'قلّل حجم ملف PDF إلى 5 ميجا أو أقل، لإرساله بالبريد أو رفعه إلى بوابة. عادةً لا يكاد يتغير شكل عشر صفحات ممسوحة. مجانًا، ولا يُرفع ملفك إلينا.',
      [
        'لا حاجة إلى أي شيء: لم تملأ 1000 صفحة من النص نصف المساحة. وإذا كان ملف مكتوب أكبر من ذلك، ففيه صور.',
        `لخمس صفحات ${ar.dpi('scan', 5)} نقطة في البوصة، ولعشر ${ar.dpi('scan', 10)}، ولعشرين ${ar.dpi('scan', 20)}. كلها سهلة القراءة، وتصلح للطباعة حتى عشر صفحات.`,
        `عشر صور بدقة ${ar.dpi('photos', 10)} نقطة في البوصة تكفي لألبوم مطبوع. ولعشرين صورة ${ar.dpi('photos', 20)}.`,
      ],
      {
        text: 'لرزمة كبيرة من الصفحات الممسوحة أو ألبوم كبير، استخدم مساحة أكبر:',
        variant: '10mb',
      },
      [
        [
          'هل يلاحظ أحد أن الملف مضغوط؟',
          `بالكاد، حتى عشر صفحات ممسوحة: فدقة ${ar.dpi('scan', 10)} نقطة في البوصة أقصى ما تعرضه معظم الشاشات. وفي ملف أطول، كبّر أصغر خط فيه لتتأكد.`,
        ],
        [
          'ما زال ملفي أكبر من 5 ميجابايت. ماذا أفعل؟',
          `الأرجح أن فيه أكثر من ${ar.most('scan')} صفحة ممسوحة، أو رسومًا وخطوطًا كثيرة لا تُصغَّر. قسّم الملف حسب الحجم بدلًا من ذلك.`,
        ],
      ],
      'يمكنك مقارنة الصفحة الأولى قبل الضغط وبعده جنبًا إلى جنب قبل التنزيل.',
    ),
  };
}

function at10mb(): InBoth {
  const [en, ar] = [documentsAt('en', '10mb'), documentsAt('ar', '10mb')];
  const [lessEn, lessAr] = [documentsAt('en', '5mb'), documentsAt('ar', '5mb')];
  return {
    en: english(
      '10 MB',
      'Bring a PDF to 10 MB or less, for long scans and photo albums that are too large to send. Get the best quality that fits. Free, nothing uploaded.',
      [
        'Text alone never gets this large. A typed file above 10 MB is full of images, and those can be reduced.',
        `Ten pages at ${en.dpi('scan', 10)} dpi can hardly be told from the original, and thirty keep a readable ${en.dpi('scan', 30)}. The limit is about ${en.most('scan')} pages.`,
        `Ten photos keep ${en.dpi('photos', 10)} dpi. Thirty went from ${en.before('photos', 30)} to under 10 MB at ${en.dpi('photos', 30)} dpi.`,
      ],
      { text: 'Is your limit higher? Enter any size on the main page:' },
      [
        [
          "Why is my attachment refused although it's below 10 MB?",
          'Email makes attachments larger on the way, so a file close to the limit can go over it. Aim for 5 MB to be safe.',
        ],
        [
          'Should I use all 10 MB if I can?',
          `Yes, if quality matters: ten scanned pages kept ${en.dpi('scan', 10)} dpi here and ${lessEn.dpi('scan', 10)} at 5 MB. On a phone they look the same, and the smaller file arrives faster.`,
        ],
      ],
      'For a very long document, splitting it by file size keeps more detail than squeezing it into one file.',
    ),
    ar: arabic(
      '10 ميجابايت',
      'خفّض حجم ملف PDF إلى 10 ميجا أو أقل، للمستندات الممسوحة الطويلة وألبومات الصور، بأفضل جودة تناسب الحجم. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      [
        'لا يصل النص وحده إلى هذا الحجم. فالملف المكتوب الذي يتجاوز 10 ميجابايت مليء بالصور، وهذه يمكن تصغيرها.',
        `عشر صفحات بدقة ${ar.dpi('scan', 10)} نقطة في البوصة يصعب تمييزها عن الأصل، وثلاثون بدقة ${ar.dpi('scan', 30)} سهلة القراءة. والحد نحو ${ar.most('scan')} صفحة.`,
        `عشر صور بدقة ${ar.dpi('photos', 10)} نقطة في البوصة. ونزلت ثلاثون صورة من ${ar.before('photos', 30)} إلى ما دون 10 ميجابايت بدقة ${ar.dpi('photos', 30)}.`,
      ],
      { text: 'هل الحد المسموح لك أعلى؟ اكتب أي حجم في الصفحة الرئيسية للأداة:' },
      [
        [
          'لماذا رُفض المرفق مع أنه أصغر من 10 ميجابايت؟',
          'يكبر المرفق في طريقه عبر البريد، فقد يتجاوز الحد ملف قريب منه. اجعله 5 ميجابايت لتطمئن.',
        ],
        [
          'هل أستخدم 10 ميجابايت كاملة إن أمكن؟',
          `نعم، إذا كانت الجودة مهمة: كانت دقة عشر صفحات ممسوحة ${ar.dpi('scan', 10)} نقطة في البوصة هنا و${lessAr.dpi('scan', 10)} عند 5 ميجابايت. أما على الهاتف فلا فرق، والأصغر يصل أسرع.`,
        ],
      ],
      'للمستند الطويل جدًا، يحفظ التقسيم حسب الحجم تفاصيل أكثر من ضغطه في ملف واحد.',
    ),
  };
}

/** By the id of the variant. */
export const compressSizes: Readonly<Record<string, InBoth>> = {
  '100kb': at100kb(),
  '200kb': at200kb(),
  '300kb': at300kb(),
  '500kb': at500kb(),
  '1mb': at1mb(),
  '2mb': at2mb(),
  '3mb': at3mb(),
  '5mb': at5mb(),
  '10mb': at10mb(),
};
