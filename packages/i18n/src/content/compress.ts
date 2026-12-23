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
      faq: compressQuestions.en,
    },
    ar: {
      title: 'ضغط ملف PDF مجانًا - تصغير وتقليل حجم PDF',
      description:
        'أداة مجانية تتيح لك ضغط ملف PDF لإرساله بالبريد أو رفعه إلى موقع. اختر مقدار تقليل الحجم، وتبقى النصوص والروابط. من دون حساب، ولا يُرفع ملفك إلينا.',
      h1: 'ضغط ملف PDF',
      intro:
        'تعمل الأداة على تصغير حجم PDF بتخفيض صوره إلى الدقة التي تحتاجها. يبقى النص واضحًا وقابلًا للبحث. ولتقليل حجم PDF مع الحفاظ على جودة الصور قدر الإمكان، اختر «أصغر قليلًا». وترى الصفحة الأولى قبل التنزيل، ويتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر مقدار التصغير.',
        'اضغط «اضغط الملف».',
        'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
      ],
      faq: compressQuestions.ar,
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
