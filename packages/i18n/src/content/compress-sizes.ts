import type { Locale } from '../locales.ts';
import { documentsAt, photoText } from './measured/index.ts';
import type { Details, Question } from './types.ts';

/** What a page for one size says besides its steps. */
export interface OwnText {
  /** For search engines. No two start alike: see page-heads.test.ts. */
  readonly description: string;
  readonly details: Details;
  readonly faq: readonly Question[];
}
type InBoth = Readonly<Record<Locale, OwnText>>;
type Items = readonly [typed: string, scans: string, photos: string];

const scanDpi = documentsAt('en', '2mb').dpi('scan', 1);

const english = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  ...faq: readonly Question[]
): OwnText => ({
  description,
  details: {
    heading: `What fits in ${size}`,
    note: `Measured on our own test files, with scans at ${scanDpi} dots per inch (DPI) and photos of ${photoText('en').megapixels} megapixels. Yours may differ.`,
    items: [
      { name: 'Typed documents', text: typed },
      { name: 'Colour scans', text: scans },
      { name: 'Phone photos, one on a page', text: photos },
    ],
    next,
  },
  faq,
});

const arabic = (
  size: string,
  description: string,
  [typed, scans, photos]: Items,
  next: Details['next'],
  ...faq: readonly Question[]
): OwnText => ({
  description,
  details: {
    heading: `ما الذي يتسع له حجم ${size}؟`,
    note: `قياسات على ملفات اختبار أعددناها، بمسح دقته ${scanDpi} نقطة في البوصة وصور دقتها ${photoText('ar').megapixels} ميجابكسل. وقد تختلف نتيجتك.`,
    items: [
      { name: 'المستندات المكتوبة', text: typed },
      { name: 'المستندات الممسوحة بالألوان', text: scans },
      { name: 'صور الهاتف، صورة في كل صفحة', text: photos },
    ],
    next,
  },
  faq,
});

function at100kb(): InBoth {
  const [en, ar] = [documentsAt('en', '100kb'), documentsAt('ar', '100kb')];
  return {
    en: english(
      '100 KB',
      'Compress PDF to 100 KB or less, for a form with a strict limit. Usually there is room for one scanned page or a typed letter. Free, nothing is uploaded.',
      [
        `Text takes little room. Our 10 typed pages were ${en.fits('typed', 10)} and passed untouched. At 50 pages, letters and fonts alone came to ${en.misses('typed', 50)}, and nothing can shrink those.`,
        `One page, and only just: ${en.fits('scan', 1)} at ${en.dpi('scan', 1)} DPI. Normal print is soft but readable. Two pages stopped at ${en.misses('scan', 2)}.`,
        `One photo fits at ${en.dpi('photos', 1)} DPI and two at ${en.dpi('photos', 2)}. Five do not: they ended at ${en.misses('photos', 5)}.`,
      ],
      {
        text: 'If your scan has two pages, begin with the next size up, where both fit:',
        variant: '200kb',
      },
      {
        question: 'Why does my two-page scan stay above 100 KB?',
        answer: `A scanned page is one large picture. At the lowest resolution the tool uses, a page still took about ${en.leastPage('scan')}, so there is room for one. Remove a page you do not need, or scan in black and white, which makes much smaller files from the start.`,
      },
      {
        question: 'Can people still read a document this small?',
        answer:
          'Typed text stays perfectly sharp, because it is not a picture. A scan loses the most here: headings and normal text can be read, but footnotes and stamps may not. Check the first page of the result before you send it.',
      },
    ),
    ar: arabic(
      '100 كيلوبايت',
      'صغّر PDF إلى 100 كيلو بايت أو أقل، لنموذج أو بوابة بحدّ صارم. يتسع عادةً لصفحة ممسوحة واحدة أو لرسالة مكتوبة. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `النص لا يشغل مساحة كبيرة. بلغ حجم 10 صفحات مكتوبة ${ar.fits('typed', 10)} ومرّت كما هي. أما 50 صفحة فبلغت حروفها وخطوطها وحدها ${ar.misses('typed', 50)}، ولا شيء يصغّرها أكثر.`,
        `صفحة واحدة بالكاد: ${ar.fits('scan', 1)} بدقة ${ar.dpi('scan', 1)} نقطة في البوصة. تفقد الحروف العادية حدّتها لكنها تُقرأ. وتوقفت الصفحتان عند ${ar.misses('scan', 2)}.`,
        `تتسع صورة واحدة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة، وصورتان بدقة ${ar.dpi('photos', 2)}. أما خمس صور فلا تتسع، إذ توقفت عند ${ar.misses('photos', 5)}.`,
      ],
      {
        text: 'إذا كان المستند الممسوح من صفحتين، فابدأ بالحجم التالي الذي يتسع لهما:',
        variant: '200kb',
      },
      {
        question: 'لماذا يبقى مستندي الممسوح من صفحتين أكبر من 100 كيلوبايت؟',
        answer: `الصفحة الممسوحة صورة كبيرة واحدة. وحتى عند أدنى دقة تستخدمها الأداة، احتاجت الصفحة إلى نحو ${ar.leastPage('scan')}، فلا مكان إلا لواحدة. احذف صفحة لا تحتاجها، أو امسح المستند بالأبيض والأسود، فملفاته أصغر بكثير من البداية.`,
      },
      {
        question: 'هل يبقى المستند مقروءًا بهذا الحجم الصغير؟',
        answer:
          'النص المكتوب يبقى حادًا تمامًا لأنه ليس صورة. أما المستند الممسوح فهو الأكثر تأثرًا هنا: تُقرأ العناوين والنصوص العادية، وقد لا تُقرأ الحواشي والأختام. راجع الصفحة الأولى من النتيجة قبل إرسالها.',
      },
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
        `A typed report of 50 pages is ${en.fits('typed', 50)} with its fonts, so it needs no change. A book of 200 pages is too much: its text alone fills ${en.misses('typed', 200)}.`,
        `A single page keeps ${en.dpi('scan', 1)} DPI, which is clear on a screen. With a second page, both drop to ${en.dpi('scan', 2)}. Five pages gave up at ${en.misses('scan', 5)}.`,
        `A single photo keeps ${en.dpi('photos', 1)} DPI and a pair ${en.dpi('photos', 2)}. Even five squeeze in at ${en.dpi('photos', 5)}, with nothing to spare. Ten end at ${en.misses('photos', 10)}.`,
      ],
      {
        text: 'Two scanned pages with small print are easier to read with a little more room:',
        variant: '300kb',
      },
      {
        question: 'Is 200 KB enough for a certificate or an ID card?',
        answer: `For one page in colour, yes: ours came to ${en.fits('scan', 1)}. Put the front and back of a card on the same page before you scan. Every extra page brings its own paper along, and the paper takes up most of the file.`,
      },
      {
        question: 'I have five scanned pages. What can I do?',
        answer: `In colour they do not fit, as the smallest version of ours was ${en.misses('scan', 5)}. Send only the pages that are asked for, divide them over two files if the form takes several, or scan them again in black and white.`,
      },
    ),
    ar: arabic(
      '200 كيلوبايت',
      'صغّر حجم ملف PDF إلى 200 كيلو بايت أو أقل، لشهادة أو بطاقة هوية في نموذج. تبقى الصفحة الممسوحة واضحة عادةً. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `تقرير مكتوب من 50 صفحة حجمه ${ar.fits('typed', 50)} مع خطوطه، فلا يحتاج إلى أي تغيير. أما كتاب من 200 صفحة فأكبر من ذلك، لأن نصه وحده يملأ ${ar.misses('typed', 200)}.`,
        `تحتفظ الصفحة الواحدة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، وهي واضحة على الشاشة. ومع صفحة ثانية تنزل الدقة إلى ${ar.dpi('scan', 2)}. ولم تنزل خمس صفحات عن ${ar.misses('scan', 5)}.`,
        `تبقى الصورة الواحدة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة، والصورتان بدقة ${ar.dpi('photos', 2)}. وحتى خمس صور تدخل بدقة ${ar.dpi('photos', 5)} من دون أي مساحة زائدة. وتنتهي عشر صور عند ${ar.misses('photos', 10)}.`,
      ],
      {
        text: 'صفحتان ممسوحتان بخط صغير أسهل قراءةً مع مساحة أكبر قليلًا:',
        variant: '300kb',
      },
      {
        question: 'هل تكفي 200 كيلوبايت لشهادة أو بطاقة هوية؟',
        answer: `نعم إن كانت صفحة واحدة بالألوان، فقد بلغت صفحتنا ${ar.fits('scan', 1)}. وضع وجهي البطاقة على صفحة واحدة قبل المسح، فكل صفحة إضافية تأتي بورقتها كاملة، والورقة هي ما يشغل معظم الملف.`,
      },
      {
        question: 'لديّ خمس صفحات ممسوحة. ماذا أفعل؟',
        answer: `لا تتسع لها هذه المساحة بالألوان، فأصغر نسخة من صفحاتنا الخمس بلغت ${ar.misses('scan', 5)}. أرسل الصفحات المطلوبة فقط، أو وزّعها على ملفين إذا كان النموذج يقبل أكثر من ملف، أو امسحها من جديد بالأبيض والأسود.`,
      },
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
        `Letters, contracts and reports without pictures pass as they are: 50 pages took ${en.fits('typed', 50)}. Several hundred pages of text do not fit; ours of 200 stayed at ${en.misses('typed', 200)}.`,
        `One page at ${en.dpi('scan', 1)} DPI looks close to the paper. Two share the room at ${en.dpi('scan', 2)}. By our count ${en.most('scan')} pages is the end of the line, and five missed it with ${en.misses('scan', 5)}.`,
        `A pair keeps ${en.dpi('photos', 2)} DPI. Five go down to ${en.dpi('photos', 5)}, and ten are too many: ${en.misses('photos', 10)} was the least.`,
      ],
      { text: 'Five scanned pages do fit in the next size:', variant: '500kb' },
      {
        question: 'Why is my result well below 300 KB?',
        answer: `The tool lowers pictures in fixed steps and takes the best one that fits. Our five photos ended at ${en.fits('photos', 5)}, because one step better was already too large. The limit is a ceiling, not a size to fill.`,
      },
      {
        question: 'What does a second scanned page cost me?',
        answer: `Sharpness. Alone, our page kept ${en.dpi('scan', 1)} DPI; with a second one, each kept ${en.dpi('scan', 2)}. If only one of them has small print, two separate files may serve you better.`,
      },
    ),
    ar: arabic(
      '300 كيلوبايت',
      'قلّل حجم PDF إلى 300 كيلو بايت أو أقل لنموذج يحدّد حجم الملفات. تسهل عادةً قراءة صفحة أو صفحتين ممسوحتين. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `الرسائل والعقود والتقارير الخالية من الصور تمرّ كما هي: شغلت 50 صفحة ${ar.fits('typed', 50)}. أما مئات الصفحات من النص فلا تدخل، وبقيت صفحاتنا وعددها 200 عند ${ar.misses('typed', 200)}.`,
        `صفحة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة تبدو قريبة من الورقة الأصلية. وتتقاسم صفحتان المساحة بدقة ${ar.dpi('scan', 2)}. والحد بحسب قياسنا ${ar.most('scan')} صفحات، وقد تجاوزته خمس صفحات بحجم ${ar.misses('scan', 5)}.`,
        `تحتفظ صورتان بدقة ${ar.dpi('photos', 2)} نقطة في البوصة، وتنزل خمس صور إلى ${ar.dpi('photos', 5)}. وعشر صور أكثر مما ينبغي، فأقل ما بلغته ${ar.misses('photos', 10)}.`,
      ],
      { text: 'خمس صفحات ممسوحة تدخل في الحجم التالي:', variant: '500kb' },
      {
        question: 'لماذا جاءت النتيجة أقل بكثير من 300 كيلوبايت؟',
        answer: `تخفض الأداة دقة الصور على درجات ثابتة، وتأخذ أفضل درجة تناسب الحد. انتهت صورنا الخمس عند ${ar.fits('photos', 5)} لأن الدرجة الأعلى منها تجاوزت الحد. فالحجم الذي تكتبه سقف، لا مقدار ينبغي ملؤه.`,
      },
      {
        question: 'ما ثمن إضافة صفحة ممسوحة ثانية؟',
        answer: `الوضوح. احتفظت الصفحة وحدها بدقة ${ar.dpi('scan', 1)} نقطة في البوصة، ومع صفحة ثانية بقي لكل منهما ${ar.dpi('scan', 2)}. وإذا كانت إحداهما فقط بخط صغير، فقد يكون ملفان منفصلان أنفع لك.`,
      },
    ),
  };
}

function at500kb(): InBoth {
  const [en, ar] = [documentsAt('en', '500kb'), documentsAt('ar', '500kb')];
  return {
    en: english(
      '500 KB',
      'Compress your PDF to 500 KB or less, for an application with a few scanned pages. The tool finds the best quality that fits. Free, and nothing is uploaded.',
      [
        `A whole book fits. Our 200 typed pages, fonts included, were ${en.fits('typed', 200)} and came back without a change.`,
        `One page keeps ${en.dpi('scan', 1)} DPI and can be printed again. Two keep ${en.dpi('scan', 2)}, and five just fit at ${en.dpi('scan', 5)}. Ten were still ${en.misses('scan', 10)} at the end.`,
        `Five photos at ${en.dpi('photos', 5)} DPI take almost all of it. Ten fit as well, at ${en.dpi('photos', 10)}, for looking at rather than printing.`,
      ],
      { text: 'For ten scanned pages, take this one instead:', variant: '1mb' },
      {
        question: 'Can I print a scan after this?',
        answer: `A single page, yes: at ${en.dpi('scan', 1)} DPI its letters have clean edges on paper. Two pages at ${en.dpi('scan', 2)} are fine to read. Five look blurred when printed, so keep the original for that.`,
      },
      {
        question: 'How many pages of a contract fit in 500 KB?',
        answer: `It depends on how the file was made. Saved from a word processor, 200 pages did. Signed on paper and scanned in colour, about ${en.most('scan')} pages is the most. You can keep the typed file and add only the signed page as a scan.`,
      },
    ),
    ar: arabic(
      '500 كيلوبايت',
      'اضغط ملف PDF إلى 500 كيلو بايت أو أقل، لطلب فيه بضع صفحات ممسوحة. تجد الأداة أفضل جودة تناسب هذا الحجم. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `يتسع لكتاب كامل. بلغت صفحاتنا المكتوبة وعددها 200 مع خطوطها ${ar.fits('typed', 200)}، وعادت من دون أي تغيير.`,
        `تحتفظ الصفحة الواحدة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة وتصلح للطباعة من جديد. وتبقى صفحتان بدقة ${ar.dpi('scan', 2)}، وتدخل خمس صفحات بصعوبة بدقة ${ar.dpi('scan', 5)}. وبقيت عشر صفحات عند ${ar.misses('scan', 10)} في النهاية.`,
        `تشغل خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة المساحة كلها تقريبًا. وتدخل عشر صور أيضًا بدقة ${ar.dpi('photos', 10)}، وهي للعرض لا للطباعة.`,
      ],
      { text: 'لعشر صفحات ممسوحة اختر هذا الحجم بدلًا منه:', variant: '1mb' },
      {
        question: 'هل يمكنني طباعة المستند الممسوح بعد ذلك؟',
        answer: `نعم إن كان صفحة واحدة، فحروفها بدقة ${ar.dpi('scan', 1)} نقطة في البوصة واضحة الحواف على الورق. وصفحتان بدقة ${ar.dpi('scan', 2)} مناسبتان للقراءة. أما خمس صفحات فتبدو ضبابية عند طباعتها، فاحتفظ بالأصل لهذا الغرض.`,
      },
      {
        question: 'كم صفحة من عقد تدخل في 500 كيلوبايت؟',
        answer: `يعتمد ذلك على طريقة إعداد الملف. فالعقد المحفوظ من برنامج كتابة دخلت منه 200 صفحة. أما الموقّع على الورق والممسوح بالألوان فأقصاه نحو ${ar.most('scan')} صفحات. ويمكنك الاحتفاظ بالملف المكتوب وإضافة الصفحة الموقّعة وحدها ممسوحة.`,
      },
    ),
  };
}

function at1mb(): InBoth {
  const [en, ar] = [documentsAt('en', '1mb'), documentsAt('ar', '1mb')];
  return {
    en: english(
      '1 MB',
      'Reduce PDF size to 1 MB or less, for several documents in one upload. About five scanned pages usually stay clear on a screen. Free, nothing is uploaded.',
      [
        `Hardly ever a problem: 200 pages used less than half of it. Only our longest test, 1,000 pages of nothing but text, stayed above, at ${en.misses('typed', 1000)}.`,
        `A single page at ${en.dpi('scan', 1)} DPI shows nearly every detail of the paper. Five pages keep ${en.dpi('scan', 5)} and are clear on a screen; ten keep ${en.dpi('scan', 10)} and turn soft. Twenty stopped at ${en.misses('scan', 20)}.`,
        `Five photos at ${en.dpi('photos', 5)} DPI, ten at ${en.dpi('photos', 10)}, or twenty at ${en.dpi('photos', 20)}.`,
      ],
      {
        text: 'More than ten scanned pages belong in the next size, which holds twenty:',
        variant: '2mb',
      },
      {
        question: 'How can a file lose most of its size?',
        answer: `Scanners and phones store far more detail than a page shows. Our ten scanned pages began at ${en.before('scan', 10)} and ended at ${en.fits('scan', 10)}, only because their pictures went from ${scanDpi} to ${en.dpi('scan', 10)} DPI. Typed text in the same file would not change at all.`,
      },
      {
        question: 'I have to send several documents in one file of 1 MB. Will that work?',
        answer:
          'With about five scanned pages, comfortably. Closer to ten, small print suffers. Then put typed documents in as the files they were saved from, not as printouts that were scanned: they take almost no room, and leave more of it for the rest.',
      },
    ),
    ar: arabic(
      '1 ميجابايت',
      'خفّض حجم PDF إلى 1 ميجا أو أقل، لعدة مستندات في ملف واحد. تبقى خمس صفحات ممسوحة واضحة عادةً على الشاشة. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      [
        `نادرًا ما تواجه مشكلة: لم تشغل 200 صفحة نصف هذه المساحة. ولم يتجاوزها إلا أطول اختبار لدينا، وهو 1000 صفحة من النص الخالص، بحجم ${ar.misses('typed', 1000)}.`,
        `صفحة واحدة بدقة ${ar.dpi('scan', 1)} نقطة في البوصة تُظهر معظم تفاصيل الورقة. وتحتفظ خمس صفحات بدقة ${ar.dpi('scan', 5)} فتبقى واضحة على الشاشة، وعشر صفحات بدقة ${ar.dpi('scan', 10)} فتقل حدّتها. وتوقفت عشرون صفحة عند ${ar.misses('scan', 20)}.`,
        `خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة، أو عشر بدقة ${ar.dpi('photos', 10)}، أو عشرون بدقة ${ar.dpi('photos', 20)}.`,
      ],
      {
        text: 'أكثر من عشر صفحات ممسوحة مكانها الحجم التالي، فهو يتسع لعشرين:',
        variant: '2mb',
      },
      {
        question: 'كيف يفقد الملف معظم حجمه؟',
        answer: `تحفظ الماسحات والهواتف تفاصيل أكثر بكثير مما يظهر على الصفحة. بدأت صفحاتنا العشر الممسوحة بحجم ${ar.before('scan', 10)} وانتهت عند ${ar.fits('scan', 10)}، فقط لأن دقة صورها نزلت من ${scanDpi} إلى ${ar.dpi('scan', 10)} نقطة في البوصة. أما النص المكتوب في الملف نفسه فلا يتغير إطلاقًا.`,
      },
      {
        question: 'عليّ إرسال عدة مستندات في ملف واحد لا يتجاوز 1 ميجابايت. هل ينجح ذلك؟',
        answer:
          'نعم وبسهولة مع خمس صفحات ممسوحة تقريبًا. وكلما اقتربت من عشر صفحات تأثر الخط الصغير. عندها أضف المستندات المكتوبة من ملفاتها الأصلية، لا نسخًا مطبوعة ثم ممسوحة، فهي لا تكاد تشغل مساحة وتترك معظمها للبقية.',
      },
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
        `Nearly every one passes unchanged. 200 pages took ${en.fits('typed', 200)}, and it needed 1,000 pages to go slightly over, at ${en.misses('typed', 1000)}.`,
        `A single page goes through just as it was scanned. Five keep ${en.dpi('scan', 5)} DPI, ten keep ${en.dpi('scan', 10)} and twenty keep ${en.dpi('scan', 20)}.`,
        `One photo stays at ${en.dpi('photos', 1)} DPI, fit for a good print. Five keep ${en.dpi('photos', 5)}, ten ${en.dpi('photos', 10)}, and twenty still look clear at ${en.dpi('photos', 20)}.`,
      ],
      { text: 'If ten scanned pages have to stay crisp, allow a little more:', variant: '3mb' },
      {
        question: 'Will my scan lose quality at 2 MB?',
        answer: `One page will not, if it is below the limit already: ours was ${en.before('scan', 1)}, and the tool gave it back as it was. With five pages the pictures are reduced, but ${en.dpi('scan', 5)} DPI is still good on paper.`,
      },
      {
        question: 'At how many pages does 2 MB run out?',
        answer: `For colour scans, at about ${en.most('scan')} pages, with every picture as small as the tool makes it. Well before that, split the file in two parts and send both, so that each page keeps more detail.`,
      },
    ),
    ar: arabic(
      '2 ميجابايت',
      'اضغط أي ملف PDF إلى 2 ميجا أو أقل، لبوابة تحدّد حجم الملفات. تصلح المستندات الممسوحة القصيرة عادةً للطباعة. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `تمرّ كلها تقريبًا من دون تغيير. شغلت 200 صفحة ${ar.fits('typed', 200)}، ولم يتجاوز الحدَّ قليلًا إلا ملف من 1000 صفحة بحجم ${ar.misses('typed', 1000)}.`,
        `تمرّ الصفحة الواحدة كما مُسحت تمامًا. وتحتفظ خمس صفحات بدقة ${ar.dpi('scan', 5)} نقطة في البوصة، وعشر بدقة ${ar.dpi('scan', 10)}، وعشرون بدقة ${ar.dpi('scan', 20)}.`,
        `تبقى الصورة الواحدة بدقة ${ar.dpi('photos', 1)} نقطة في البوصة وتصلح لطباعة جيدة. وتحتفظ خمس صور بدقة ${ar.dpi('photos', 5)}، وعشر بدقة ${ar.dpi('photos', 10)}، وتظل عشرون صورة واضحة بدقة ${ar.dpi('photos', 20)}.`,
      ],
      {
        text: 'إذا كان لا بد أن تبقى عشر صفحات ممسوحة حادة، فاسمح بمساحة أكبر قليلًا:',
        variant: '3mb',
      },
      {
        question: 'هل يفقد المستند الممسوح جودته عند 2 ميجابايت؟',
        answer: `لا تفقدها الصفحة الواحدة إن كانت دون الحد أصلًا: كان حجم صفحتنا ${ar.before('scan', 1)}، فأعادتها الأداة كما هي. ومع خمس صفحات تنخفض دقة الصور، لكن ${ar.dpi('scan', 5)} نقطة في البوصة تبقى جيدة على الورق.`,
      },
      {
        question: 'عند كم صفحة لا تعود 2 ميجابايت كافية؟',
        answer: `للمستندات الممسوحة بالألوان عند نحو ${ar.most('scan')} صفحة، وكل صورة فيها بأصغر ما تصنعه الأداة. وقبل ذلك بكثير، قسّم الملف إلى جزأين وأرسلهما معًا، فتحتفظ كل صفحة بتفاصيل أكثر.`,
      },
    ),
  };
}

function at3mb(): InBoth {
  const [en, ar] = [documentsAt('en', '3mb'), documentsAt('ar', '3mb')];
  const [lessEn, lessAr] = [documentsAt('en', '2mb'), documentsAt('ar', '2mb')];
  return {
    en: english(
      '3 MB',
      'Shrink your PDF to 3 MB or less, a size that suits scans of about ten pages. Small print usually stays readable. Free, and your file is never uploaded.',
      [
        `There is no practical limit. Even 1,000 pages of text, ${en.fits('typed', 1000)}, needed no compression.`,
        `Ten pages keep ${en.dpi('scan', 10)} DPI, enough to read small print in comfort. Twenty keep ${en.dpi('scan', 20)}. Five stay at ${en.dpi('scan', 5)}, since one step sharper would be over the limit.`,
        `Five photos keep ${en.dpi('photos', 5)} DPI and ten keep ${en.dpi('photos', 10)}, good for a screen and for paper. Twenty come down to ${en.dpi('photos', 20)}.`,
      ],
      { text: 'Twenty scanned pages keep much more detail here:', variant: '5mb' },
      {
        question: 'What do I gain with 3 MB instead of 2 MB?',
        answer: `Ten scanned pages went from ${lessEn.dpi('scan', 10)} to ${en.dpi('scan', 10)} DPI, and ten photos from ${lessEn.dpi('photos', 10)} to ${en.dpi('photos', 10)}. Five scanned pages looked the same in both, so for a short scan the smaller file is the better choice.`,
      },
      {
        question: 'How large a stack of paper fits in 3 MB?',
        answer: `Twenty sheets scanned in colour came to ${en.fits('scan', 20)}. The end is near ${en.most('scan')} sheets, where text has lost its edges. If you scan both sides, leave out the empty backs: each counts like a full page.`,
      },
    ),
    ar: arabic(
      '3 ميجابايت',
      'اجعل حجم PDF لا يتجاوز 3 ميجا، وهو حجم يناسب نحو عشر صفحات ممسوحة. يبقى الخط الصغير مقروءًا عادةً. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      [
        `لا حدّ عمليًا. حتى 1000 صفحة من النص، بحجم ${ar.fits('typed', 1000)}، لم تحتج إلى ضغط.`,
        `تحتفظ عشر صفحات بدقة ${ar.dpi('scan', 10)} نقطة في البوصة، وهي تكفي لقراءة الخط الصغير بارتياح. وتحتفظ عشرون بدقة ${ar.dpi('scan', 20)}. وتبقى خمس صفحات عند ${ar.dpi('scan', 5)} لأن الدرجة الأوضح منها تتجاوز الحد.`,
        `تحتفظ خمس صور بدقة ${ar.dpi('photos', 5)} نقطة في البوصة، وعشر بدقة ${ar.dpi('photos', 10)}، وهي جيدة على الشاشة وعلى الورق. وتنزل عشرون صورة إلى ${ar.dpi('photos', 20)}.`,
      ],
      { text: 'عشرون صفحة ممسوحة تحتفظ بتفاصيل أكثر بكثير هنا:', variant: '5mb' },
      {
        question: 'ماذا أكسب مع 3 ميجابايت بدلًا من 2 ميجابايت؟',
        answer: `ارتفعت دقة عشر صفحات ممسوحة من ${lessAr.dpi('scan', 10)} إلى ${ar.dpi('scan', 10)} نقطة في البوصة، وعشر صور من ${lessAr.dpi('photos', 10)} إلى ${ar.dpi('photos', 10)}. أما خمس صفحات ممسوحة فبدت متطابقة في الحالتين، فالملف الأصغر أفضل للمستند القصير.`,
      },
      {
        question: 'كم ورقة ممسوحة تدخل في 3 ميجابايت؟',
        answer: `بلغت عشرون ورقة ممسوحة بالألوان ${ar.fits('scan', 20)}. والنهاية قرب ${ar.most('scan')} ورقة، حيث تفقد الحروف حوافها. وإذا مسحت الوجهين، فاستبعد الظهور الفارغة، فكل منها يُحسب صفحة كاملة.`,
      },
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
        `Nothing to do: 1,000 pages of text filled less than half of it. If a typed file is above 5 MB, look for pictures in it.`,
        `Five pages keep ${en.dpi('scan', 5)} DPI, ten keep ${en.dpi('scan', 10)}, and twenty keep ${en.dpi('scan', 20)}. All of these read well, and the first two print well.`,
        `Ten photos keep ${en.dpi('photos', 10)} DPI, enough for an album on paper. Twenty keep ${en.dpi('photos', 20)}.`,
      ],
      {
        text: 'For a thick stack of scans or a large album, use all the room you can get:',
        variant: '10mb',
      },
      {
        question: 'Will anyone notice that the file was compressed?',
        answer: `With up to ten scanned pages, hardly. At ${en.dpi('scan', 10)} DPI there is as much detail as most screens can show. Zoom into the smallest print of a longer file to be sure, and compare the two first pages that the tool shows.`,
      },
      {
        question: 'My file is still above 5 MB. What now?',
        answer: `Then it probably holds more than ${en.most('scan')} scanned pages, or drawings and fonts, which are left alone. The split tool can divide a PDF into files that each stay below a size you choose.`,
      },
    ),
    ar: arabic(
      '5 ميجابايت',
      'قلّل حجم ملف PDF إلى 5 ميجا أو أقل، لإرساله بالبريد أو رفعه إلى بوابة. عادةً لا يكاد يتغير شكل عشر صفحات ممسوحة. مجانًا، ولا يُرفع ملفك إلينا.',
      [
        `لا حاجة إلى أي شيء: لم تملأ 1000 صفحة من النص نصف هذه المساحة. وإذا تجاوز ملف مكتوب 5 ميجابايت، فابحث عن الصور فيه.`,
        `لخمس صفحات ${ar.dpi('scan', 5)} نقطة في البوصة، ولعشر ${ar.dpi('scan', 10)}، ولعشرين ${ar.dpi('scan', 20)}. القراءة سهلة فيها كلها، والأوليان جيدتان للطباعة أيضًا.`,
        `تكفي ${ar.dpi('photos', 10)} نقطة في البوصة لألبوم مطبوع، وهذه دقة عشر صور هنا. ومع عشرين صورة تنزل إلى ${ar.dpi('photos', 20)}.`,
      ],
      {
        text: 'لرزمة كبيرة من المستندات الممسوحة أو لألبوم كبير، استفد من كل المساحة المتاحة لك:',
        variant: '10mb',
      },
      {
        question: 'هل يلاحظ أحد أن الملف مضغوط؟',
        answer: `بالكاد، حتى عشر صفحات ممسوحة. فدقة ${ar.dpi('scan', 10)} نقطة في البوصة تحمل من التفاصيل قدر ما تعرضه معظم الشاشات. وفي ملف أطول، كبّر أصغر خط فيه لتتأكد، وقارن الصفحة الأولى قبل الضغط وبعده كما تعرضها الأداة.`,
      },
      {
        question: 'ما زال ملفي أكبر من 5 ميجابايت. ماذا أفعل الآن؟',
        answer: `الأرجح أنه يحتوي على أكثر من ${ar.most('scan')} صفحة ممسوحة، أو على رسوم وخطوط لا تمسّها الأداة. ويمكن لأداة التقسيم أن توزّع ملف PDF على ملفات لا يتجاوز أي منها حجمًا تختاره.`,
      },
    ),
  };
}

function at10mb(): InBoth {
  const [en, ar] = [documentsAt('en', '10mb'), documentsAt('ar', '10mb')];
  const [lessEn, lessAr] = [documentsAt('en', '5mb'), documentsAt('ar', '5mb')];
  return {
    en: english(
      '10 MB',
      'Bring a PDF to 10 MB or less, for long scans and albums of photos that are too large to send. The tool finds the best quality that fits. Free, no uploads.',
      [
        `Text alone does not get this far. A typed file above 10 MB is full of pictures, and those are what the tool makes smaller.`,
        `Ten pages at ${en.dpi('scan', 10)} DPI can hardly be told from the original, and thirty keep a readable ${en.dpi('scan', 30)}. The room lasts for about ${en.most('scan')} pages.`,
        `Ten photos keep ${en.dpi('photos', 10)} DPI. Thirty, which were ${en.before('photos', 30)} before, keep ${en.dpi('photos', 30)}.`,
      ],
      {
        text: 'This is our largest ready-made size. If your limit is higher, type it into the tool on its main page:',
      },
      {
        question: 'Why is my attachment refused although it is below 10 MB?',
        answer:
          'Files grow on their way through e-mail, because they are rewritten as text. If a mailbox takes messages of 10 MB, a file of nearly that size can be too much. Aim for 5 MB to be safe.',
      },
      {
        question: 'Should I use all 10 MB when I may?',
        answer: `Yes, if quality matters. The tool keeps the most detail that fits: ten scanned pages had ${en.dpi('scan', 10)} DPI here and ${lessEn.dpi('scan', 10)} at 5 MB. For a file that is only read on a phone, the smaller one arrives faster and looks the same.`,
      },
    ),
    ar: arabic(
      '10 ميجابايت',
      'خفّض حجم ملف PDF إلى 10 ميجا أو أقل، للمستندات الممسوحة الطويلة وألبومات الصور. تجد الأداة أفضل جودة تناسب الحجم. مجانًا، ولا يُرفع ملفك أبدًا.',
      [
        `لا يصل النص وحده إلى هذا الحجم. فالملف المكتوب الذي يتجاوز 10 ميجابايت مليء بالصور، وهي ما تصغّره الأداة.`,
        `عشر صفحات بدقة ${ar.dpi('scan', 10)} نقطة في البوصة يصعب تمييزها عن الأصل، وتحتفظ ثلاثون بدقة ${ar.dpi('scan', 30)} وهي سهلة القراءة. وتكفي المساحة لنحو ${ar.most('scan')} صفحة.`,
        `تحتفظ عشر صور بدقة ${ar.dpi('photos', 10)} نقطة في البوصة. أما ثلاثون صورة كان حجمها ${ar.before('photos', 30)} فتحتفظ بدقة ${ar.dpi('photos', 30)}.`,
      ],
      {
        text: 'هذا أكبر حجم جاهز لدينا. وإذا كان الحد المسموح لك أعلى، فاكتبه في الأداة على صفحتها الرئيسية:',
      },
      {
        question: 'لماذا رُفض المرفق مع أنه أصغر من 10 ميجابايت؟',
        answer:
          'تكبر الملفات في طريقها عبر البريد الإلكتروني لأنها تُكتب من جديد على شكل نص. فإذا كان صندوق البريد يقبل رسائل حجمها 10 ميجابايت، فقد يكون ملف قريب من هذا الحجم أكبر من اللازم. اجعله 5 ميجابايت لتكون مطمئنًا.',
      },
      {
        question: 'هل أستخدم 10 ميجابايت كاملة إذا كان ذلك مسموحًا؟',
        answer: `نعم إن كانت الجودة مهمة. تحتفظ الأداة بأكبر قدر من التفاصيل يناسب الحد: كانت دقة عشر صفحات ممسوحة ${ar.dpi('scan', 10)} نقطة في البوصة هنا، و${lessAr.dpi('scan', 10)} عند 5 ميجابايت. أما الملف الذي سيُقرأ على الهاتف فقط، فالأصغر يصل أسرع ويبدو مثله.`,
      },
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
