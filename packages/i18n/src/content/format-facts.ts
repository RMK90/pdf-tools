import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from './measured/index.ts';

type InBoth = Readonly<Record<Locale, OwnText>>;

const names = {
  en: {
    size: 'File size',
    quality: 'Quality',
    clear: 'Transparent areas',
    when: 'Good for',
  },
  ar: {
    size: 'حجم الملف',
    quality: 'الجودة',
    clear: 'الأجزاء الشفافة',
    when: 'متى تناسبك',
  },
} as const;

const own = (
  locale: Locale,
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names[locale].size, text: size },
      { name: names[locale].quality, text: quality },
      { name: names[locale].clear, text: clear },
      { name: names[locale].when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote = {
  en: `Measured on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.`,
  ar: `قياسات على صورة اختبار واحدة بدقة ${photoText('ar').megapixels} ميجابكسل، محفوظة بكل صيغة.`,
} as const;
const pageNote = {
  en: 'Measured on two A4 test pages, one typed and one scanned in colour.',
  ar: 'قياسات على صفحتي اختبار بمقاس A4، إحداهما مكتوبة والأخرى ممسوحة بالألوان.',
} as const;
const imagesUploaded = {
  en: { question: 'Are my images uploaded?', answer: 'No. The PDF is created on your device.' },
  ar: { question: 'هل تُرفع صوري؟', answer: 'لا. يُنشأ ملف PDF على جهازك.' },
} as const;
const fileUploaded = {
  en: { question: 'Is my file uploaded?', answer: 'No. The images are made on your device.' },
  ar: { question: 'هل يُرفع ملفي؟', answer: 'لا. تُنشأ الصور على جهازك.' },
} as const;

const formats = (locale: Locale) => ({
  jpg: formatOf(locale, 'jpg'),
  png: formatOf(locale, 'png'),
  webp: formatOf(locale, 'webp'),
});
const pageOf =
  (locale: Locale) => (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
    pagePicture(locale, kind, format, dpi);

const [enPhoto, arPhoto] = [formats('en'), formats('ar')];
const [enPage, arPage] = [pageOf('en'), pageOf('ar')];

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', InBoth>> = {
  jpg: {
    en: own(
      'en',
      'Convert JPG to PDF without losing quality. Put several photos into one file, in the order you want. Free, no sign-up, and nothing is uploaded.',
      'JPG in a PDF',
      photoNote.en,
      [
        `The PDF is as large as its images: a JPG of ${enPhoto.jpg.file} gave a PDF of ${enPhoto.jpg.pdf}.`,
        'Nothing is lost. A PDF can hold a JPG exactly as the camera saved it.',
        'JPG has none. They turned white or black when the image was saved as JPG.',
        'Photos, and paper that you photographed with your phone.',
      ],
      { text: 'Screenshots and drawings have cleaner edges in this format:', variant: 'png' },
      [
        {
          question: 'How do I keep a PDF of many JPGs small?',
          answer:
            'Create the PDF at full quality first, then compress it to a size you choose. All images are then reduced together and look alike.',
        },
        {
          question: 'Is a JPEG the same as a JPG?',
          answer:
            'Yes. Older systems allowed only three letters at the end of a file name, so both spellings stayed.',
        },
        imagesUploaded.en,
      ],
      [
        'Photos come out the right way up, however you held the phone.',
        'Location, date and camera details are left out of the PDF.',
        'JPG, PNG and other formats can go into the same PDF.',
      ],
    ),
    ar: own(
      'ar',
      'حوّل JPG إلى PDF بجودة عالية كما حفظتها الكاميرا، واجمع عدة صور في ملف واحد بالترتيب الذي تختاره. مجانًا وبدون تسجيل، ولا تُرفع صورك أبدًا.',
      'صور JPG داخل ملف PDF',
      photoNote.ar,
      [
        `حجم ملف PDF من حجم صوره: صورة JPG حجمها ${arPhoto.jpg.file} أعطت ملفًا حجمه ${arPhoto.jpg.pdf}.`,
        'لا يضيع شيء. يحمل ملف PDF صورة JPG كما حفظتها الكاميرا تمامًا.',
        'لا توجد في JPG. صارت بيضاء أو سوداء عند حفظ الصورة بهذه الصيغة.',
        'للصور الفوتوغرافية، وللأوراق التي صوّرتها بالهاتف.',
      ],
      { text: 'لقطات الشاشة والرسوم حوافها أنقى بهذه الصيغة:', variant: 'png' },
      [
        {
          question: 'كيف أحصل على ملف PDF صغير من صور JPG كثيرة؟',
          answer:
            'أنشئ الملف بالجودة الكاملة أولًا، ثم اضغطه إلى حجم تختاره. فتصغر الصور كلها معًا وتبدو متجانسة.',
        },
        {
          question: 'هل ملف JPEG هو نفسه ملف JPG؟',
          answer:
            'نعم. كانت الأنظمة القديمة لا تسمح إلا بثلاثة أحرف في نهاية الاسم، فبقيت الكتابتان.',
        },
        imagesUploaded.ar,
      ],
      [
        'تظهر الصور بالاتجاه الصحيح، كيفما أمسكت الهاتف.',
        'لا ينتقل إلى ملف PDF مكان التصوير ولا تاريخه ولا بيانات الكاميرا.',
        'يمكن جمع JPG وPNG وصيغ أخرى في ملف PDF واحد.',
      ],
    ),
  },
  png: {
    en: own(
      'en',
      'Convert PNG to PDF with every pixel and transparent area kept, several images in one file and in your order. Free, and nothing is uploaded.',
      'PNG in a PDF',
      photoNote.en,
      [
        `Large for photos: ours took ${enPhoto.png.file} as PNG and ${enPhoto.png.pdf} in the PDF, but ${enPhoto.jpg.file} as JPG. Screenshots and simple drawings stay small.`,
        'Every pixel is kept exactly, so thin lines and letters stay clean.',
        'They stay transparent. On an empty page you see white there.',
        'Screenshots, diagrams, logos and signatures with a transparent background.',
      ],
      { text: 'For photos, this format makes far smaller files:', variant: 'jpg' },
      [
        {
          question: 'My PDF of PNG images is huge. What can I do?',
          answer: `Save photos as JPG and start again: ours needed ${enPhoto.jpg.file} instead of ${enPhoto.png.file}. Or compress the PDF, which does this for you.`,
        },
        {
          question: 'Do screenshots stay readable in the PDF?',
          answer:
            'Yes, as sharp as on your screen. Keep the page size at “Same as the image” for long ones, because A4 shrinks them to fit.',
        },
        imagesUploaded.en,
      ],
      [
        'Transparent areas of a logo or a signature stay transparent inside the PDF.',
        'You can mix PNG with JPG, WebP, GIF and BMP in one PDF.',
      ],
    ),
    ar: own(
      'ar',
      'حوّل PNG إلى PDF بجودة عالية مع كل بكسل وكل جزء شفاف، واجمع عدة صور في ملف واحد بترتيبك. مجانًا وبدون تسجيل، ولا تُرفع صورك أبدًا.',
      'صور PNG داخل ملف PDF',
      photoNote.ar,
      [
        `كبير للصور الفوتوغرافية: بلغت صورتنا ‏${arPhoto.png.file} بصيغة PNG و‏${arPhoto.png.pdf} داخل PDF، مقابل ‏${arPhoto.jpg.file} بصيغة JPG. أما لقطات الشاشة والرسوم البسيطة فتبقى صغيرة.`,
        'يبقى كل بكسل كما هو، فتظل الخطوط الرفيعة والحروف نقية.',
        'تبقى شفافة. وعلى صفحة فارغة ترى مكانها أبيض.',
        'للقطات الشاشة والمخططات والشعارات والتواقيع ذات الخلفية الشفافة.',
      ],
      { text: 'للصور الفوتوغرافية، تنتج هذه الصيغة ملفات أصغر بكثير:', variant: 'jpg' },
      [
        {
          question: 'ملف PDF من صور PNG ضخم. ماذا أفعل؟',
          answer: `احفظ الصور الفوتوغرافية بصيغة JPG وابدأ من جديد: احتاجت صورتنا إلى ${arPhoto.jpg.file} بدلًا من ${arPhoto.png.file}. أو اضغط ملف PDF، فيحدث ذلك تلقائيًا.`,
        },
        {
          question: 'هل تبقى لقطات الشاشة مقروءة في ملف PDF؟',
          answer:
            'نعم، بالوضوح الذي تراه على شاشتك. واترك مقاس الصفحة «بمقاس الصورة» للقطات الطويلة، لأن A4 يصغّرها لتناسبه.',
        },
        imagesUploaded.ar,
      ],
      [
        'تبقى الأجزاء الشفافة في الشعار أو التوقيع شفافة داخل ملف PDF.',
        'يمكنك جمع PNG مع JPG وWebP وGIF وBMP في ملف PDF واحد.',
      ],
    ),
  },
  webp: {
    en: own(
      'en',
      'Convert WebP to PDF, so images saved from websites open everywhere. Put several into one file, in your order. Free, and nothing is uploaded.',
      'WebP in a PDF',
      photoNote.en,
      [
        `The PDF gets larger than the image: a WebP of ${enPhoto.webp.file} became a PDF of ${enPhoto.webp.pdf}, because a PDF can't hold WebP itself.`,
        "Photos are saved again as high-quality JPG, and you shouldn't see a difference. A lossless WebP keeps every pixel.",
        'They stay transparent.',
        'Images from a website, for someone who needs a file that opens everywhere.',
      ],
      {
        text: 'Have the same image in this format? Use it, because it goes in unchanged:',
        variant: 'jpg',
      },
      [
        {
          question: 'Why did my image arrive as WebP?',
          answer:
            "Websites use it because pages load faster. When you save an image, you get the file the page used, and many document and print programs can't open it.",
        },
        {
          question: 'Can I mix WebP with other images in one PDF?',
          answer: 'Yes. Add WebP, JPG, PNG, GIF and BMP together. Each image gets its own page.',
        },
        imagesUploaded.en,
      ],
      [
        'Only the first frame of an animated WebP is used.',
        'Very large WebP photos can lose some resolution on a phone.',
        'To print a WebP, convert it to PDF first. Almost every printer accepts a PDF.',
      ],
    ),
    ar: own(
      'ar',
      'حوّل WebP إلى PDF بجودة عالية، لتُفتح الصور المحفوظة من المواقع في كل مكان، واجمع عدة صور في ملف واحد. مجانًا وبدون تسجيل، ولا تُرفع صورك.',
      'صور WebP داخل ملف PDF',
      photoNote.ar,
      [
        `يكون ملف PDF أكبر من الصورة: صورة WebP حجمها ${arPhoto.webp.file} أصبحت ملفًا حجمه ${arPhoto.webp.pdf}، لأن PDF لا يستوعب صيغة WebP نفسها.`,
        'تُحفظ الصور الفوتوغرافية من جديد بصيغة JPG وبجودة عالية لا تلاحظ معها فرقًا. أما صورة WebP المحفوظة بلا فقد فتحتفظ بكل بكسل.',
        'تبقى شفافة.',
        'لصور حفظتها من موقع، وتريد إرسالها في ملف يُفتح في كل مكان.',
      ],
      { text: 'لديك الصورة نفسها بهذه الصيغة؟ استخدمها، فهي تدخل الملف كما هي:', variant: 'jpg' },
      [
        {
          question: 'لماذا وصلتني الصورة بصيغة WebP؟',
          answer:
            'تستخدمها المواقع لتُفتح صفحاتها أسرع، وعند حفظ الصورة تحصل على الملف نفسه. ولا تفتحها برامج كثيرة للمستندات والطباعة.',
        },
        {
          question: 'هل يمكن جمع WebP وصور أخرى في ملف PDF واحد؟',
          answer: 'نعم. أضف WebP وJPG وPNG وGIF وBMP معًا، ولكل صورة صفحة.',
        },
        imagesUploaded.ar,
      ],
      [
        'من صورة WebP المتحركة تُستخدم اللقطة الأولى فقط.',
        'قد تفقد صور WebP الكبيرة جدًا بعض الدقة على الهاتف.',
        'لطباعة صورة WebP، حوّلها إلى PDF أولًا، فكل الطابعات تقريبًا تقبله.',
      ],
    ),
  },
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', InBoth>> = {
  jpg: {
    en: own(
      'en',
      'Convert PDF to JPG in high quality: an image of every page, or only of the pages you choose. Free, no sign-up, and your file is never uploaded.',
      'JPG images of your pages',
      pageNote.en,
      [
        `A scanned page at 150 dpi was ${enPage('scan', 'jpg', 150).size}, against ${enPage('scan', 'png', 150).size} as PNG. A typed page was ${enPage('typed', 'jpg', 150).size}, against ${enPage('typed', 'png', 150).size}.`,
        'High, but not exact. Zoom in far and you see faint marks around letters.',
        'None. Pages get a white background.',
        "Pages with photos, scans, and any chat or website that won't take a PDF.",
      ],
      { text: 'For pages of text and drawings, compare the other format:', variant: 'png' },
      [
        {
          question: 'How large is a page as a JPG?',
          answer: `Our scanned page was ${enPage('scan', 'jpg', 72).size} at 72 dpi, ${enPage('scan', 'jpg', 150).size} at 150 and ${enPage('scan', 'jpg', 300).size} at 300. At 150 dpi, an A4 page has ${enPage('scan', 'jpg', 150).pixels} pixels.`,
        },
        {
          question: 'Can I turn the JPGs back into a PDF?',
          answer:
            "Yes, with Convert images to PDF. The pages look the same, but their text can't be selected or searched any more, so keep the original.",
        },
        fileUploaded.en,
      ],
      [
        'One page gives one JPG. Several come in a ZIP, numbered in page order.',
        'Links, form fields and searchable text are not part of an image.',
      ],
    ),
    ar: own(
      'ar',
      'حوّل PDF إلى JPG بجودة عالية: صورة لكل صفحة، أو للصفحات التي تختارها فقط. ملفات صغيرة تُفتح في كل مكان. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      'صفحاتك بصيغة JPG',
      pageNote.ar,
      [
        `بلغت صفحة ممسوحة بدقة 150 نقطة في البوصة ${arPage('scan', 'jpg', 150).size}، مقابل ${arPage('scan', 'png', 150).size} بصيغة PNG. وبلغت صفحة مكتوبة ${arPage('typed', 'jpg', 150).size} مقابل ${arPage('typed', 'png', 150).size}.`,
        'عالية لكنها ليست مطابقة تمامًا. عند التكبير الشديد ترى آثارًا خفيفة حول الحروف.',
        'لا توجد. تصبح خلفية الصفحة بيضاء.',
        'للصفحات التي فيها صور، وللمستندات الممسوحة، ولمحادثة أو موقع لا يقبل PDF.',
      ],
      { text: 'لصفحات النصوص والرسوم، قارن بالصيغة الأخرى:', variant: 'png' },
      [
        {
          question: 'كم يبلغ حجم الصفحة بصيغة JPG؟',
          answer: `بلغت صفحتنا الممسوحة ${arPage('scan', 'jpg', 72).size} بدقة 72 نقطة في البوصة، و${arPage('scan', 'jpg', 150).size} بدقة 150، و${arPage('scan', 'jpg', 300).size} بدقة 300. ومقاس صفحة A4 بدقة 150 هو ${arPage('scan', 'jpg', 150).pixels} بكسل.`,
        },
        {
          question: 'هل يمكن إعادة صور JPG إلى ملف PDF؟',
          answer:
            'نعم، بأداة «تحويل الصور إلى PDF». تبدو الصفحات كما كانت، لكن نصها لا يعود قابلًا للتحديد أو البحث، فاحتفظ بالأصل.',
        },
        fileUploaded.ar,
      ],
      [
        'الصفحة الواحدة تعطي صورة JPG، والصفحات المتعددة تصل في ملف ZIP مرقّمة بترتيبها.',
        'لا تنتقل إلى الصورة الروابط ولا حقول النماذج ولا النص القابل للبحث.',
      ],
    ),
  },
  png: {
    en: own(
      'en',
      'Save PDF pages as PNG images with exact text and lines: every page, or only the pages you choose. Free, no sign-up, and your file is never uploaded.',
      'PNG images of your pages',
      pageNote.en,
      [
        `Small for text, large for scans. At 300 dpi our typed page was ${enPage('typed', 'png', 300).size} and the scanned one ${enPage('scan', 'png', 300).size}.`,
        'Exact. Saving the image again changes nothing.',
        'None. Pages are drawn on white, so they look like paper on any background.',
        'Text, tables, charts and plans, and images you want to edit further.',
      ],
      { text: 'For scans and photos, this one is far smaller:', variant: 'jpg' },
      [
        {
          question: 'Which resolution should I choose for PNG?',
          answer: `150 dpi for slides and websites (${enPage('typed', 'png', 150).pixels} pixels for an A4 page), 300 dpi for print or for cutting out details (${enPage('typed', 'png', 300).pixels} pixels).`,
        },
        {
          question: 'Is PNG ever better for a scan?',
          answer: `Only if you want to edit it or run text recognition on it. It looks the same as a JPG, at ${enPage('scan', 'png', 150).size} instead of ${enPage('scan', 'jpg', 150).size} for a page at 150 dpi.`,
        },
        fileUploaded.en,
      ],
      [
        'Letters are drawn anew at the resolution you pick, so typed text is sharp at any of them.',
        'One page gives one PNG. Several come in a ZIP.',
      ],
    ),
    ar: own(
      'ar',
      'احفظ صفحات PDF بصيغة PNG بجودة عالية تصون النصوص والخطوط بدقة: كل الصفحات أو ما تختاره منها فقط. مجانًا وبدون تسجيل، ولا يُرفع ملفك أبدًا.',
      'صفحاتك بصيغة PNG',
      pageNote.ar,
      [
        `صغير للنصوص وكبير للمستندات الممسوحة. بدقة 300 نقطة في البوصة بلغت صفحتنا المكتوبة ${arPage('typed', 'png', 300).size} والممسوحة ${arPage('scan', 'png', 300).size}.`,
        'مطابقة تمامًا. ولا يتغير شيء عند حفظ الصورة من جديد.',
        'لا توجد. تُرسم الصفحات على خلفية بيضاء، فتبدو كالورق فوق أي لون.',
        'للنصوص والجداول والرسوم البيانية والمخططات، وللصور التي تريد تعديلها لاحقًا.',
      ],
      { text: 'للمستندات الممسوحة والصور الفوتوغرافية، هذه أصغر بكثير:', variant: 'jpg' },
      [
        {
          question: 'أي دقة أختار مع PNG؟',
          answer: `150 نقطة في البوصة للعروض والمواقع (صفحة A4 بمقاس ${arPage('typed', 'png', 150).pixels} بكسل)، و300 للطباعة أو لاقتطاع التفاصيل (${arPage('typed', 'png', 300).pixels} بكسل).`,
        },
        {
          question: 'هل تكون PNG أفضل لمستند ممسوح؟',
          answer: `فقط إذا أردت تعديله أو استخراج نصه آليًا. فهو يبدو مثل JPG، لكن بحجم ${arPage('scan', 'png', 150).size} بدلًا من ${arPage('scan', 'jpg', 150).size} لصفحة بدقة 150 نقطة في البوصة.`,
        },
        fileUploaded.ar,
      ],
      [
        'تُرسم الحروف من جديد بالدقة التي تختارها، فيبقى النص المكتوب حادًا في كل منها.',
        'الصفحة الواحدة تعطي صورة PNG، والصفحات المتعددة تصل في ملف ZIP.',
      ],
    ),
  },
};
