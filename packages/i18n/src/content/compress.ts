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
      title: 'Compress a PDF online for free',
      description:
        'Make a PDF smaller for email and uploads. Choose how much smaller, keep your text, links and bookmarks. Free, without an account, and your file is never uploaded.',
      h1: 'Compress a PDF',
      intro:
        'Make a PDF file smaller by bringing its pictures down to the size they need. Text stays sharp and searchable, and you see the first page before you download. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose how much smaller to make it.',
        'Select “Compress the file”.',
        'Compare the first pages and the sizes, then download your file.',
      ],
      faq: compressQuestions.en,
    },
    ar: {
      title: 'ضغط ملف PDF أونلاين مجانًا',
      description:
        'صغّر حجم ملف PDF لإرساله بالبريد أو رفعه. اختر مقدار التصغير واحتفظ بالنصوص والروابط والإشارات المرجعية. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'ضغط ملف PDF',
      intro:
        'صغّر حجم ملف PDF بتخفيض صوره إلى الحجم الذي تحتاجه. يبقى النص واضحًا وقابلًا للبحث، وترى الصفحة الأولى قبل التنزيل. يتم كل ذلك داخل متصفحك.',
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
    en: ['smaller', 'reduce', 'shrink', 'size', 'optimise', 'optimize', 'light', 'email'],
    ar: ['تصغير', 'تقليل', 'تخفيف', 'حجم', 'بريد'],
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
