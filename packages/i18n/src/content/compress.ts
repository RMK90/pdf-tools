import type { Locale } from '../locales.ts';
import type { OptionLabels, ToolContent } from './types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<Locale, Readonly<Record<string, OptionLabels>>>> = {
  en: {
    grayscale: { label: 'Convert images to grayscale' },
    stripMetadata: { label: 'Remove title, author and other metadata' },
  },
  ar: {
    grayscale: { label: 'حوّل الصور إلى تدرج الرمادي' },
    stripMetadata: { label: 'احذف العنوان والمؤلف وبقية البيانات الوصفية' },
  },
};

export const compress: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress PDF online free - reduce PDF file size',
      description:
        'Compress a PDF for email or upload forms and pick how far to reduce the file size. Text stays sharp. Free, no sign-up, nothing uploaded.',
      h1: 'Compress a PDF',
      intro:
        'Reduce PDF size by shrinking the images inside it. Text stays sharp and searchable, and you can compare the first page before you download. Nothing is uploaded.',
      howTo: [
        'Add your PDF.',
        'Pick a level. Balanced suits most files.',
        'Click Compress PDF, compare, and download.',
      ],
      faq: [
        {
          question: 'Which level should I pick?',
          answer:
            'Balanced suits most files and looks clear on screen (150 dpi). Use Light for printing (220 dpi) and Strong when only size matters (100 dpi).',
        },
        {
          question: 'How much smaller will it get?',
          answer:
            'It depends on the file. Scans and photo-heavy PDFs often shrink to a fraction. A text-only PDF barely changes. You see both sizes before downloading.',
        },
        {
          question: 'Will the text still be searchable?',
          answer:
            'Yes. Only images are reduced. Text, links, bookmarks and form fields are untouched.',
        },
        { question: 'Is my file uploaded?', answer: "No. It's compressed on your device." },
      ],
      goodToKnow: [
        "If the result isn't smaller, you get your original back.",
        'A password-protected file keeps its password.',
        'Need an exact size, like under 200 KB? Use “Compress to a size”.',
        "Black and white scans, transparent areas and attachments aren't touched.",
        'Unused data and page thumbnails inside the file are removed too.',
        'Not what you hoped for? Go back and try another level.',
        'Compress once, from the original. Repeating it costs quality and saves little.',
      ],
    },
    ar: {
      title: 'ضغط ملف PDF مجانًا - تصغير وتقليل حجم PDF',
      description:
        'اضغط ملف PDF لإرساله بالبريد أو رفعه إلى موقع، واختر مقدار تقليل الحجم. يبقى النص واضحًا. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'ضغط ملف PDF',
      intro:
        'صغّر حجم ملف PDF بتخفيض دقة الصور التي فيه. يبقى النص واضحًا وقابلًا للبحث، وتقارن الصفحة الأولى قبل التنزيل. ولتقليل حجم PDF مع الحفاظ على الجودة اختر «خفيف».',
      howTo: [
        'أضف ملف PDF.',
        'اختر مستوى الضغط، و«متوازن» يناسب معظم الملفات.',
        'اضغط «اضغط الملف»، قارن ثم نزّل.',
      ],
      faq: [
        {
          question: 'أي مستوى أختار؟',
          answer:
            '«متوازن» يناسب معظم الملفات ويبدو واضحًا على الشاشة (150 نقطة في البوصة). اختر «خفيف» للطباعة (220) و«قوي» عندما لا يهمك إلا الحجم (100).',
        },
        {
          question: 'كم سيصغر الملف؟',
          answer:
            'حسب محتواه. الملفات الممسوحة ضوئيًا والمليئة بالصور تصغر كثيرًا، أما الملف النصي فلا يكاد يتغير. وترى الحجمين قبل التنزيل.',
        },
        {
          question: 'هل يبقى النص قابلًا للبحث؟',
          answer:
            'نعم. الصور وحدها تُصغَّر، ويبقى النص والروابط والإشارات المرجعية وحقول النماذج كما هي.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يُضغط على جهازك.' },
      ],
      goodToKnow: [
        'إذا لم تكن النتيجة أصغر، تحصل على ملفك الأصلي.',
        'الملف المحمي بكلمة مرور يحتفظ بها.',
        'تحتاج حجمًا محددًا مثل أقل من 200 كيلوبايت؟ استخدم «ضغط إلى حجم محدد».',
        'لا تُمس الصفحات الممسوحة بالأبيض والأسود ولا الأجزاء الشفافة ولا المرفقات.',
        'تُحذف أيضًا البيانات غير المستخدمة والصور المصغّرة للصفحات داخل الملف.',
        'لم تعجبك النتيجة؟ ارجع وجرّب مستوى آخر.',
        'اضغط الملف مرة واحدة ومن الأصل، فتكرار الضغط يقلل الجودة ولا يوفّر إلا القليل.',
      ],
    },
  },
  summary: { en: 'Make a PDF smaller. Text stays sharp.', ar: 'صغّر حجم ملف PDF ويبقى النص واضحًا.' },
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
      start: 'Compress PDF',
      working: 'Compressing…',
      done: 'Your PDF is ready',
      options: {
        preset: {
          label: 'Compression level',
          choices: { light: 'Light', balanced: 'Balanced', strong: 'Strong' },
          hints: {
            light: 'Images stay sharp, even in print.',
            balanced: 'Images stay clear on screen. Good for email and uploads.',
            strong: 'The smallest file. Images lose detail when you zoom in.',
          },
        },
        ...extraLabels.en,
      },
    },
    ar: {
      start: 'اضغط الملف',
      working: 'جارٍ الضغط…',
      done: 'ملفك جاهز',
      options: {
        preset: {
          label: 'مستوى الضغط',
          choices: { light: 'خفيف', balanced: 'متوازن', strong: 'قوي' },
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
