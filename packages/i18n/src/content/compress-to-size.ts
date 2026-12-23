import type { Locale } from '../locales.ts';
import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { compressQuestions } from './compress-questions.ts';
import { sizeTexts, type SizeUnit } from './sizes.ts';
import type { PageContent, ToolContent } from './types.ts';

/** The sizes of the exact-need pages, as packages/tools/src/compress.ts names them. */
const sizes = [
  [100, 'KB'],
  [200, 'KB'],
  [300, 'KB'],
  [500, 'KB'],
  [1, 'MB'],
  [2, 'MB'],
  [3, 'MB'],
  [5, 'MB'],
  [10, 'MB'],
] as const;

const variant = (amount: number, unit: SizeUnit): Readonly<Record<Locale, PageContent>> => {
  const { id, en, closed, ar, typed } = sizeTexts(amount, unit);
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    en: {
      title: `Compress PDF to ${closed} online free`,
      description: `Compress a PDF to ${en} or less, for a form or a portal that limits uploads. The tool finds the best quality that fits. Free, and nothing is uploaded.`,
      h1: `Compress a PDF to ${en}`,
      intro: `Many forms accept files of at most ${en}. Choose your PDF and the tool finds the best quality that fits, keeping text, links and bookmarks. It all happens in your browser.`,
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        `Leave the size at ${en}, or change it.`,
        'Select “Make it this size”.',
        'Compare the first pages and the sizes, then download your file.',
      ],
      ...own.en,
    },
    ar: {
      title: `ضغط PDF إلى ${typed} مجانًا - تصغير حجم ملف PDF`,
      description: `أداة مجانية تتيح لك ضغط PDF إلى ${typed} أو أقل، لنموذج أو بوابة تحدّد حجم الملفات. تجد الأداة أفضل جودة تناسب هذا الحجم، ولا يُرفع ملفك أبدًا.`,
      h1: `ضغط ملف PDF إلى ${ar}`,
      intro: `تقبل نماذج كثيرة ملفات لا يتجاوز حجمها ${typed}. اختر ملف PDF وستجد الأداة أفضل جودة تناسب هذا الحجم، مع الاحتفاظ بالنصوص والروابط والإشارات المرجعية. يتم كل ذلك داخل متصفحك.`,
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        `اترك الحجم ${ar}، أو غيّره.`,
        'اضغط «صغّره إلى هذا الحجم».',
        'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
      ],
      ...own.ar,
    },
  };
};

export const compressToSize: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress PDF to a specific size - 100KB to 10MB, free',
      description:
        'Compress a PDF to a specific size, such as 200 KB or 1 MB, for a form that limits uploads. The tool finds the best quality that fits. Free, no uploads.',
      h1: 'Compress a PDF to a specific size',
      intro:
        'Need a PDF of a certain size? Type the largest size your form or portal accepts, and the tool makes your PDF fit with the best quality it can. Text stays text. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Type the largest size, in KB or MB.',
        'Select “Make it this size”.',
        'Compare the first pages and the sizes, then download your file.',
      ],
      faq: [
        {
          question: 'Can I get an exact size?',
          answer:
            'The size you type is an upper limit. The tool looks for the best quality that stays within it, so the file is usually a little smaller, not exactly that size.',
        },
        ...compressQuestions.en,
      ],
    },
    ar: {
      title: 'ضغط PDF إلى حجم محدد مجانًا - 1 ميجا أو 500 كيلو بايت',
      description:
        'أداة مجانية تتيح لك ضغط PDF إلى حجم محدد مثل 1 ميجا أو 500 كيلو بايت، لنموذج يحدّد حجم الملفات. تجد الأداة أفضل جودة تناسبه، ولا يُرفع ملفك أبدًا.',
      h1: 'ضغط ملف PDF إلى حجم محدد',
      intro:
        'هل تحتاج إلى ضغط PDF إلى 1 ميجا أو 500 كيلو بايت؟ اكتب أكبر حجم يقبله النموذج أو البوابة، وستصغّر الأداة ملفك ليناسبه بأفضل جودة ممكنة. يبقى النص نصًا. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اكتب أكبر حجم، بالكيلوبايت أو الميجابايت.',
        'اضغط «صغّره إلى هذا الحجم».',
        'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
      ],
      faq: [
        {
          question: 'هل أحصل على الحجم المطلوب بالضبط؟',
          answer:
            'الحجم الذي تكتبه حدّ أقصى. تبحث الأداة عن أفضل جودة لا تتجاوزه، فيكون الملف عادةً أصغر منه قليلًا، لا مساويًا له تمامًا.',
        },
        ...compressQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Make a PDF fit an upload limit, such as 200 KB or 1 MB.',
    ar: 'اجعل ملف PDF ضمن حدّ الرفع، مثل 200 كيلوبايت أو 1 ميجابايت.',
  },
  keywords: {
    en: [
      'reduce to',
      'smaller',
      'limit',
      '100 KB',
      '200 KB',
      '300 KB',
      '500 KB',
      '1 MB',
      '2 MB',
      'kilobytes',
      'megabytes',
      'exact size',
      'certain size',
      '3 MB',
      '5 MB',
      '10 MB',
    ],
    ar: [
      'ضغط إلى',
      'تصغير',
      'حد',
      '100 كيلوبايت',
      '200 كيلوبايت',
      '300 كيلوبايت',
      '500 كيلوبايت',
      '1 ميجابايت',
      '2 ميجابايت',
      'ضغط pdf إلى 1 ميجا',
      '3 ميجابايت',
      '5 ميجابايت',
      '10 ميجابايت',
    ],
  },
  labels: {
    en: {
      start: 'Make it this size',
      working: 'Finding the best quality that fits…',
      done: 'Your file is ready.',
      options: {
        target: { label: 'Largest size' },
        unit: { label: 'Unit', choices: { kb: 'KB', mb: 'MB' } },
        ...extraLabels.en,
      },
    },
    ar: {
      start: 'صغّره إلى هذا الحجم',
      working: 'جارٍ البحث عن أفضل جودة تناسب الحجم…',
      done: 'ملفك جاهز.',
      options: {
        target: { label: 'أكبر حجم' },
        unit: { label: 'الوحدة', choices: { kb: 'كيلوبايت', mb: 'ميجابايت' } },
        ...extraLabels.ar,
      },
    },
  },
  variants: Object.fromEntries(
    sizes.map(([amount, unit]) => [sizeTexts(amount, unit).id, variant(amount, unit)]),
  ),
};
