import type { Locale } from '../locales.ts';
import { compressQuestions } from './compress-questions.ts';
import type { OptionLabels, ToolContent } from './types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<Locale, Readonly<Record<string, OptionLabels>>>> = {
  en: {
    grayscale: { label: 'Turn pictures grey' },
    stripMetadata: { label: 'Remove the document properties, such as title and author' },
  },
  ar: {
    grayscale: { label: 'حوّل الصور إلى الرمادي' },
    stripMetadata: { label: 'احذف خصائص المستند، مثل العنوان والمؤلف' },
  },
};

export const compress: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress PDF online free - reduce PDF file size',
      description:
        'Compress PDF files for email and uploads, and choose how far to reduce the file size. Text and links stay. Free, and your file is never uploaded.',
      h1: 'Compress a PDF',
      intro:
        'Reduce PDF size by bringing the pictures of the file down to the size they need. Text stays sharp and searchable, and you see the first page before you download. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose how much smaller to make it.',
        'Select “Compress the file”.',
        'Compare the first pages and the sizes, then download your file.',
      ],
      faq: [
        {
          question: 'Which of the three sizes should I choose?',
          answer:
            '“Smaller” suits most files: pictures are kept at 150 dots per inch, which is clear on a screen. Choose “A little smaller” (220) for something you will print, and “Much smaller” (100) when only the size counts. You can go back and try another.',
        },
        {
          question: 'How much smaller will my file be?',
          answer:
            'That depends on what is in it. Scans and photographs shrink the most, often to a fraction. A file of mostly text has little to give. You see both sizes before you download.',
        },
        {
          question: 'What is made smaller?',
          answer:
            'Mostly the pictures: photographs and scans are brought down to the resolution they need on the page and saved as JPEG. The rest of the file is packed more tightly, and unused parts and page thumbnails are removed.',
        },
        {
          question: 'What stays as it was?',
          answer:
            'Text stays text, so you can still select, search and copy it. Bookmarks, links, comments, form fields and attachments are kept, and so are black and white scans, transparent parts and colour profiles. A file that needs a password to open needs the same password afterwards, with AES-256 encryption. Limits on printing or copying are not carried over.',
        },
        {
          question: 'Can the file get larger?',
          answer:
            'No. If the result would not be smaller, you get your file back unchanged, and the tool tells you so. That happens with files that are already well compressed, or that hold mostly text.',
        },
        ...compressQuestions.en,
      ],
    },
    ar: {
      title: 'ضغط ملف PDF مجانًا - تصغير وتقليل حجم PDF',
      description:
        'اضغط ملفات PDF لإرسالها بالبريد أو رفعها إلى موقع، واختر مقدار تقليل الحجم. تبقى النصوص والروابط كما هي. مجانًا، ولا يُرفع ملفك إلينا.',
      h1: 'ضغط ملف PDF',
      intro:
        'تعمل الأداة على تصغير حجم PDF بتخفيض صوره إلى الدقة التي تحتاجها. يبقى النص واضحًا وقابلًا للبحث. ولتقليل حجم PDF مع الحفاظ على جودة الصور قدر الإمكان، اختر «أصغر قليلًا». وترى الصفحة الأولى قبل التنزيل، ولا يغادر ملفك متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر مقدار التصغير.',
        'اضغط «اضغط الملف».',
        'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
      ],
      faq: [
        {
          question: 'أي الخيارات الثلاثة أختار؟',
          answer:
            'يناسب «أصغر» معظم الملفات: تبقى الصور بدقة 150 نقطة في البوصة، وهي واضحة على الشاشة. اختر «أصغر قليلًا» (220) لما ستطبعه، و«أصغر بكثير» (100) عندما لا يهمك إلا الحجم. ويمكنك الرجوع وتجربة خيار آخر.',
        },
        {
          question: 'كم سيصغر ملفي؟',
          answer:
            'يتوقف ذلك على محتواه. أكثر ما يصغر هو الصفحات الممسوحة والصور الفوتوغرافية، وكثيرًا ما تصل إلى جزء بسيط من حجمها. أما الملف الذي يغلب عليه النص فلا يصغر إلا قليلًا. وترى الحجمين قبل التنزيل.',
        },
        {
          question: 'ما الذي يُصغَّر؟',
          answer:
            'الصور في الأساس: تُخفَّض دقة الصور الفوتوغرافية والممسوحة إلى ما تحتاجه على الصفحة وتُحفظ بصيغة JPEG. ويُضغط باقي الملف بإحكام أكبر، وتُحذف الأجزاء غير المستخدمة والصور المصغّرة للصفحات.',
        },
        {
          question: 'ما الذي يبقى كما هو؟',
          answer:
            'يبقى النص نصًا، فيمكنك تحديده والبحث فيه ونسخه. وتبقى الإشارات المرجعية والروابط والتعليقات وحقول النماذج والمرفقات، وكذلك المسح بالأبيض والأسود والأجزاء الشفافة وملفات تعريف الألوان. والملف الذي يحتاج إلى كلمة مرور لفتحه يحتاج إلى كلمة المرور نفسها بعد الضغط، بتشفير AES-256. ولا تنتقل قيود الطباعة أو النسخ.',
        },
        {
          question: 'هل يمكن أن يكبر الملف؟',
          answer:
            'لا. إذا لم تكن النتيجة أصغر، يعود إليك ملفك كما هو وتخبرك الأداة بذلك. ويحدث هذا مع الملفات المضغوطة جيدًا من قبل، أو التي يغلب عليها النص.',
        },
        ...compressQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Make a PDF smaller, and keep its text, links and bookmarks.',
    ar: 'صغّر حجم ملف PDF مع الاحتفاظ بنصوصه وروابطه وإشاراته المرجعية.',
  },
  keywords: {
    en: [
      'smaller',
      'reduce',
      'shrink',
      'size',
      'optimise',
      'optimize',
      'light',
      'email',
      'reduce pdf size',
      'compress pdf file size',
    ],
    ar: [
      'تصغير',
      'تقليل',
      'تخفيف',
      'حجم',
      'بريد',
      'تصغير حجم pdf',
      'تقليل حجم pdf',
      'مع الحفاظ على الجودة',
    ],
  },
  labels: {
    en: {
      start: 'Compress the file',
      working: 'Compressing your file…',
      done: 'Your file is ready.',
      options: {
        preset: {
          label: 'How much smaller',
          choices: {
            light: 'A little smaller',
            balanced: 'Smaller',
            strong: 'Much smaller',
          },
          hints: {
            light: 'Pictures stay sharp, even when printed.',
            balanced: 'Pictures stay clear on screen. Good for email and uploads.',
            strong: 'The smallest file. Pictures lose detail when you zoom in.',
          },
        },
        ...extraLabels.en,
      },
    },
    ar: {
      start: 'اضغط الملف',
      working: 'جارٍ ضغط ملفك…',
      done: 'ملفك جاهز.',
      options: {
        preset: {
          label: 'مقدار التصغير',
          choices: {
            light: 'أصغر قليلًا',
            balanced: 'أصغر',
            strong: 'أصغر بكثير',
          },
          hints: {
            light: 'تبقى الصور حادّة حتى عند الطباعة.',
            balanced: 'تبقى الصور واضحة على الشاشة. مناسب للبريد والرفع.',
            strong: 'أصغر ملف ممكن. تفقد الصور بعض التفاصيل عند التكبير.',
          },
        },
        ...extraLabels.ar,
      },
    },
  },
  variants: {},
};
