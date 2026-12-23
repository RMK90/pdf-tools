import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from './measured/index.ts';

type InBoth = Readonly<Record<Locale, OwnText>>;

const names = {
  en: {
    size: 'Size of the file',
    quality: 'Quality',
    clear: 'See-through parts',
    when: 'When to choose it',
  },
  ar: {
    size: 'حجم الملف',
    quality: 'الجودة',
    clear: 'الأجزاء الشفافة',
    when: 'متى تختارها',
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
});

const photoNote = {
  en: `Measured with this tool on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.`,
  ar: `قسنا هذه الأرقام بهذه الأداة على صورة اختبار واحدة بدقة ${photoText('ar').megapixels} ميجابكسل، محفوظة بكل صيغة.`,
} as const;
const pageNote = {
  en: 'Measured with this tool on two A4 test pages, one typed and one scanned in colour.',
  ar: 'قسنا هذه الأرقام بهذه الأداة على صفحتي اختبار بمقاس A4، إحداهما مكتوبة والأخرى ممسوحة بالألوان.',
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
      'Convert JPG to PDF with the photos exactly as the camera saved them, several in one file and in your order. Free, and your pictures are never uploaded.',
      'JPG in a PDF',
      photoNote.en,
      [
        `The PDF is as large as the photos in it: a JPG of ${enPhoto.jpg.file} gave a PDF of ${enPhoto.jpg.pdf}.`,
        'Nothing is lost. A PDF can hold a JPG just as the camera saved it, so the tool does not save it again.',
        'JPG has none. What was clear in a drawing became white, or black, when it was saved as JPG.',
        'For photos, and for paper that you photographed with a phone.',
      ],
      {
        text: 'For screenshots and drawings, the other format keeps edges cleaner:',
        variant: 'png',
      },
      [
        {
          question: 'How do I get a small PDF from many JPG photos?',
          answer:
            'Make the PDF here first, with the photos in full quality. Then use the tool that compresses a PDF to a size you choose. It brings all of the photos down together, so that they look alike.',
        },
        {
          question: 'Is a JPEG file the same as a JPG file?',
          answer:
            'Yes. Old systems allowed only three letters at the end of a file name, and both spellings stayed. The tool looks at what is in the file, not at its name.',
        },
      ],
    ),
    ar: own(
      'ar',
      'حوّل JPG إلى PDF بجودة عالية كما حفظتها الكاميرا، واجمع عدة صور في ملف واحد بالترتيب الذي تختاره. مجانًا، ولا تُرفع صورك أبدًا.',
      'صور JPG داخل ملف PDF',
      photoNote.ar,
      [
        `حجم ملف PDF من حجم الصور التي فيه: صورة JPG حجمها ${arPhoto.jpg.file} أعطت ملف PDF حجمه ${arPhoto.jpg.pdf}.`,
        'لا يضيع شيء. يستطيع ملف PDF أن يحمل صورة JPG كما حفظتها الكاميرا تمامًا، فلا تحفظها الأداة من جديد.',
        'لا وجود لها في JPG. ما كان شفافًا في الرسم صار أبيض أو أسود عند حفظه بهذه الصيغة.',
        'للصور الفوتوغرافية، وللأوراق التي صوّرتها بالهاتف.',
      ],
      { text: 'للقطات الشاشة والرسوم، تحافظ الصيغة الأخرى على حواف أنظف:', variant: 'png' },
      [
        {
          question: 'كيف أحصل على ملف PDF صغير من صور JPG كثيرة؟',
          answer:
            'أنشئ ملف PDF هنا أولًا والصور بجودتها الكاملة، ثم استخدم أداة ضغط PDF إلى حجم تحدده. فهي تصغّر الصور كلها معًا، فتبدو متجانسة.',
        },
        {
          question: 'هل ملف JPEG هو نفسه ملف JPG؟',
          answer:
            'نعم. كانت الأنظمة القديمة لا تسمح إلا بثلاثة أحرف في نهاية اسم الملف، فبقيت الكتابتان. وتنظر الأداة إلى محتوى الملف لا إلى اسمه.',
        },
      ],
    ),
  },
  png: {
    en: own(
      'en',
      'Convert PNG to PDF with every pixel and see-through part kept, several pictures in one file and in your order. Free, and your pictures are never uploaded.',
      'PNG in a PDF',
      photoNote.en,
      [
        `Large for photos. As a PNG our photo took ${enPhoto.png.file}, and ${enPhoto.png.pdf} in the PDF; as a JPG it was ${enPhoto.jpg.file}. A screenshot or a drawing with few colours stays small.`,
        'Every pixel is kept exactly, in the picture and in the PDF. Thin lines and letters have no smudges around them.',
        'They stay see-through. On an empty page you see white there, as on paper.',
        'For screenshots, diagrams, logos and signatures with a clear background.',
      ],
      { text: 'For photos, this format makes far smaller files:', variant: 'jpg' },
      [
        {
          question: 'My PDF from PNG pictures is huge. What can I do?',
          answer: `If the pictures are photos, save them as JPG and start again: ours needed ${enPhoto.jpg.file} instead of ${enPhoto.png.file}. Or keep this PDF and compress it, which turns the photos in it into JPG for you.`,
        },
        {
          question: 'Do screenshots stay readable in the PDF?',
          answer:
            'Yes, exactly as readable as on your screen. A long one fills a tall page if you leave the page size at “Same as the picture”. On A4 it is shrunk to fit, and its text with it.',
        },
      ],
    ),
    ar: own(
      'ar',
      'حوّل PNG إلى PDF بجودة عالية مع كل بكسل وكل جزء شفاف، واجمع عدة صور في ملف واحد بترتيبك. مجانًا ومن دون حساب، ولا تُرفع صورك أبدًا.',
      'صور PNG داخل ملف PDF',
      photoNote.ar,
      [
        `كبير للصور الفوتوغرافية. بلغ حجم صورتنا بصيغة PNG ‏${arPhoto.png.file}، وفي ملف PDF ‏${arPhoto.png.pdf}، بينما كانت بصيغة JPG ‏${arPhoto.jpg.file}. أما لقطة الشاشة أو الرسم القليل الألوان فيبقى صغيرًا.`,
        'يبقى كل بكسل كما هو، في الصورة وفي ملف PDF. ولا تظهر حول الخطوط الرفيعة والحروف أي شوائب.',
        'تبقى شفافة. وعلى صفحة فارغة ترى مكانها أبيض كالورق.',
        'للقطات الشاشة والمخططات والشعارات والتواقيع ذات الخلفية الشفافة.',
      ],
      { text: 'للصور الفوتوغرافية، تنتج هذه الصيغة ملفات أصغر بكثير:', variant: 'jpg' },
      [
        {
          question: 'ملف PDF من صور PNG ضخم. ماذا أفعل؟',
          answer: `إذا كانت الصور فوتوغرافية، فاحفظها بصيغة JPG وابدأ من جديد: احتاجت صورتنا إلى ${arPhoto.jpg.file} بدلًا من ${arPhoto.png.file}. أو احتفظ بهذا الملف واضغطه، فيحوّل الضغط الصور التي فيه إلى JPG.`,
        },
        {
          question: 'هل تبقى لقطات الشاشة مقروءة في ملف PDF؟',
          answer:
            'نعم، بالوضوح نفسه الذي تراه على شاشتك. وتملأ اللقطة الطويلة صفحة طويلة إذا تركت حجم الصفحات «بحجم الصورة». أما على ورقة A4 فتُصغَّر لتناسبها، ويصغر نصها معها.',
        },
      ],
    ),
  },
  webp: {
    en: own(
      'en',
      'Convert WebP to PDF, so that pictures saved from websites open everywhere. Put several into one file, in your order. Free, and nothing is uploaded.',
      'WebP in a PDF',
      photoNote.en,
      [
        `Expect the PDF to be larger than the picture: a WebP of ${enPhoto.webp.file} became a PDF of ${enPhoto.webp.pdf}. A PDF has no place for the WebP format itself.`,
        'Photos are saved once more, as JPG of high quality. You should not see a difference. A WebP that was saved without loss keeps every pixel.',
        'They stay see-through, as they do with PNG.',
        'When a website gave you this format and the person you write to needs something that opens everywhere.',
      ],
      {
        text: 'If you have the same picture in this format, use it, as it goes in untouched:',
        variant: 'jpg',
      },
      [
        {
          question: 'Why did my picture arrive as WebP at all?',
          answer:
            'Websites like it because it makes pages load faster. When you save a picture from such a page, you get the file as the page used it. Many programs for documents and printing do not know the format, and a PDF gets around that.',
        },
        {
          question: 'Can WebP and other pictures go into the same PDF?',
          answer:
            'Yes. Add them all to the list, in any mix of WebP, JPG, PNG, GIF and BMP. Each one is treated in the way that suits its format, and gets a page of its own.',
        },
      ],
    ),
    ar: own(
      'ar',
      'حوّل WebP إلى PDF بجودة عالية، لتُفتح الصور المحفوظة من المواقع في كل مكان، واجمع عدة صور في ملف واحد. مجانًا، ولا تُرفع صورك أبدًا.',
      'صور WebP داخل ملف PDF',
      photoNote.ar,
      [
        `توقّع أن يكون ملف PDF أكبر من الصورة: صورة WebP حجمها ${arPhoto.webp.file} أصبحت ملف PDF حجمه ${arPhoto.webp.pdf}، لأن ملفات PDF لا تستوعب صيغة WebP نفسها.`,
        'تُحفظ الصور الفوتوغرافية مرة أخرى بصيغة JPG وبجودة عالية، ولا يُفترض أن تلاحظ فرقًا. أما صورة WebP المحفوظة بلا فقد فتحتفظ بكل بكسل.',
        'تبقى شفافة، كما في صيغة PNG.',
        'عندما يعطيك موقع ما هذه الصيغة، ويحتاج من تراسله إلى ملف يُفتح في كل مكان.',
      ],
      {
        text: 'إذا كانت لديك الصورة نفسها بهذه الصيغة فاستخدمها، فهي تدخل الملف كما هي:',
        variant: 'jpg',
      },
      [
        {
          question: 'لماذا وصلتني الصورة بصيغة WebP أصلًا؟',
          answer:
            'تفضّلها المواقع لأنها تسرّع فتح الصفحات. وعندما تحفظ صورة من صفحة كهذه، تحصل على الملف كما استخدمته الصفحة. ولا تعرف برامج كثيرة للمستندات والطباعة هذه الصيغة، وملف PDF يحل المشكلة.',
        },
        {
          question: 'هل يمكن جمع WebP وصور أخرى في ملف PDF واحد؟',
          answer:
            'نعم. أضفها كلها إلى القائمة، بأي خليط من WebP وJPG وPNG وGIF وBMP. تعامل الأداة كل صورة بما يناسب صيغتها، وتعطيها صفحة خاصة بها.',
        },
      ],
    ),
  },
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', InBoth>> = {
  jpg: {
    en: own(
      'en',
      'Convert PDF to JPG in high quality: a picture of every page, or only of the pages you choose. Free, no sign-up, and your file is never uploaded.',
      'JPG pictures of your pages',
      pageNote.en,
      [
        `A scanned page at 150 DPI came to ${enPage('scan', 'jpg', 150).size}, against ${enPage('scan', 'png', 150).size} as PNG. For a typed page it is the other way round: ${enPage('typed', 'jpg', 150).size} against ${enPage('typed', 'png', 150).size}.`,
        'High, but not exact. If you enlarge a letter many times, you find faint marks around it.',
        'None. The page gets a white ground.',
        'For pages with photos, for scans, and for a chat or a website that accepts nothing else.',
      ],
      { text: 'For pages of text and drawings, compare the other format:', variant: 'png' },
      [
        {
          question: 'How large is a page as a JPG picture?',
          answer: `It grows with the resolution. Our scanned page was ${enPage('scan', 'jpg', 72).size} at 72 DPI, ${enPage('scan', 'jpg', 150).size} at 150 and ${enPage('scan', 'jpg', 300).size} at 300. At 150 DPI an A4 page has ${enPage('scan', 'jpg', 150).pixels} pixels.`,
        },
        {
          question: 'Can I turn the JPG pictures back into a PDF?',
          answer:
            'Yes, with the tool that converts images to PDF. The new file looks the same, but its pages are pictures: their text can no longer be selected or searched. So keep the PDF you started from.',
        },
      ],
    ),
    ar: own(
      'ar',
      'حوّل PDF إلى JPG بجودة عالية: صورة لكل صفحة، أو للصفحات التي تختارها فقط. ملفات صغيرة تُفتح في كل مكان. مجانًا، ولا يُرفع ملفك أبدًا.',
      'صفحاتك بصيغة JPG',
      pageNote.ar,
      [
        `بلغت صفحة ممسوحة بدقة 150 نقطة في البوصة ${arPage('scan', 'jpg', 150).size}، مقابل ${arPage('scan', 'png', 150).size} بصيغة PNG. والعكس صحيح مع صفحة مكتوبة: ${arPage('typed', 'jpg', 150).size} مقابل ${arPage('typed', 'png', 150).size}.`,
        'عالية لكنها ليست مطابقة تمامًا. إذا كبّرت حرفًا مرات كثيرة، وجدت حوله آثارًا خفيفة.',
        'لا توجد. تحصل الصفحة على خلفية بيضاء.',
        'للصفحات التي فيها صور، وللمستندات الممسوحة، ولمحادثة أو موقع لا يقبل غيرها.',
      ],
      { text: 'لصفحات النصوص والرسوم، قارن بالصيغة الأخرى:', variant: 'png' },
      [
        {
          question: 'كم يبلغ حجم الصفحة بصيغة JPG؟',
          answer: `يكبر مع الدقة. بلغت صفحتنا الممسوحة ${arPage('scan', 'jpg', 72).size} بدقة 72 نقطة في البوصة، و${arPage('scan', 'jpg', 150).size} بدقة 150، و${arPage('scan', 'jpg', 300).size} بدقة 300. وعند 150 نقطة في البوصة تكون صفحة A4 بمقاس ${arPage('scan', 'jpg', 150).pixels} بكسل.`,
        },
        {
          question: 'هل يمكنني إعادة صور JPG إلى ملف PDF؟',
          answer:
            'نعم، بأداة تحويل الصور إلى PDF. يبدو الملف الجديد مثل الأول، لكن صفحاته صور، فلا يعود النص قابلًا للتحديد أو البحث. لذلك احتفظ بملف PDF الذي بدأت منه.',
        },
      ],
    ),
  },
  png: {
    en: own(
      'en',
      'Save PDF pages as PNG pictures with exact text and lines: every page, or only the pages you choose. Free, no sign-up, and your file is never uploaded.',
      'PNG pictures of your pages',
      pageNote.en,
      [
        `Small for text, large for scans. At 300 DPI our typed page took ${enPage('typed', 'png', 300).size} and the scanned one ${enPage('scan', 'png', 300).size}.`,
        'Exact. Every pixel is as the page was drawn, and saving the picture again changes nothing.',
        'PNG could have them, but here each page is drawn on white, so that it looks like paper on any background.',
        'For text, tables, charts and plans, and for pictures that you want to work on further.',
      ],
      { text: 'For scans and photos, this one is far smaller:', variant: 'jpg' },
      [
        {
          question: 'Which resolution should I choose for PNG?',
          answer: `150 DPI for slides and websites, which gives an A4 page ${enPage('typed', 'png', 150).pixels} pixels. 300 DPI for print or for cutting out details, with ${enPage('typed', 'png', 300).pixels} pixels. Text does not get blurred at either, it only gets finer.`,
        },
        {
          question: 'Is there any reason to prefer PNG for a scan?',
          answer: `Only if you want to edit it or run text recognition on it and need every grain. It looks the same as a JPG, at ${enPage('scan', 'png', 150).size} instead of ${enPage('scan', 'jpg', 150).size} for one page at 150 DPI.`,
        },
      ],
    ),
    ar: own(
      'ar',
      'حوّل صفحات PDF إلى PNG بجودة عالية تحفظ النصوص والخطوط بدقة: كل الصفحات أو ما تختاره منها فقط. مجانًا، ولا يُرفع ملفك أبدًا.',
      'صفحاتك بصيغة PNG',
      pageNote.ar,
      [
        `صغير للنصوص وكبير للمستندات الممسوحة. بدقة 300 نقطة في البوصة شغلت صفحتنا المكتوبة ${arPage('typed', 'png', 300).size}، والممسوحة ${arPage('scan', 'png', 300).size}.`,
        'مطابقة تمامًا. كل بكسل كما رُسمت الصفحة، ولا يتغير شيء عند حفظ الصورة مرة أخرى.',
        'تسمح بها صيغة PNG، لكن الصفحات تُرسم هنا على خلفية بيضاء لتبدو كالورق فوق أي لون.',
        'للنصوص والجداول والرسوم البيانية والمخططات، وللصور التي تريد مواصلة العمل عليها.',
      ],
      { text: 'للمستندات الممسوحة والصور الفوتوغرافية، هذه أصغر بكثير:', variant: 'jpg' },
      [
        {
          question: 'أي دقة أختار مع PNG؟',
          answer: `150 نقطة في البوصة للعروض والمواقع، فتكون صفحة A4 بمقاس ${arPage('typed', 'png', 150).pixels} بكسل. و300 للطباعة أو لاقتطاع التفاصيل، بمقاس ${arPage('typed', 'png', 300).pixels} بكسل. ولا يصبح النص ضبابيًا في أي منهما، بل يزداد دقة فقط.`,
        },
        {
          question: 'هل من سبب لتفضيل PNG لمستند ممسوح؟',
          answer: `فقط إذا أردت تعديله أو استخراج نصه آليًا واحتجت إلى كل تفصيل فيه. فهو يبدو مثل JPG، لكن بحجم ${arPage('scan', 'png', 150).size} بدلًا من ${arPage('scan', 'jpg', 150).size} لصفحة واحدة بدقة 150 نقطة في البوصة.`,
        },
      ],
    ),
  },
};
