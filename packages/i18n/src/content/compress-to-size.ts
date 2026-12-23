import type { Locale } from '../locales.ts';
import { extraLabels } from './compress.ts';
import { compressQuestions } from './compress-questions.ts';
import type { PageContent, ToolContent } from './types.ts';

/** The sizes of the exact-need pages, as packages/tools/src/compress.ts names them. */
const sizes = [
  ['100kb', '100 KB', '100 كيلوبايت'],
  ['200kb', '200 KB', '200 كيلوبايت'],
  ['300kb', '300 KB', '300 كيلوبايت'],
  ['500kb', '500 KB', '500 كيلوبايت'],
  ['1mb', '1 MB', '1 ميجابايت'],
  ['2mb', '2 MB', '2 ميجابايت'],
] as const;

const variant = (en: string, ar: string): Readonly<Record<Locale, PageContent>> => ({
  en: {
    title: `Compress a PDF to ${en} online for free`,
    description: `Make a PDF ${en} or smaller, for a form or a portal that limits the size of uploads. Free, without an account, and your file is never uploaded.`,
    h1: `Compress a PDF to ${en}`,
    intro: `Many forms accept files of at most ${en}. Choose your PDF and the tool finds the best quality that fits, keeping text, links and bookmarks. It all happens in your browser.`,
    howTo: [
      'Choose your PDF file, or drop it on the tool.',
      `Leave the size at ${en}, or change it.`,
      'Select “Make it this size”.',
      'Compare the first pages and the sizes, then download your file.',
    ],
    faq: compressQuestions.en,
  },
  ar: {
    title: `ضغط ملف PDF إلى ${ar} أونلاين مجانًا`,
    description: `صغّر ملف PDF إلى ${ar} أو أقل، لنموذج أو بوابة تحدّد حجم الملفات المرفوعة. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.`,
    h1: `ضغط ملف PDF إلى ${ar}`,
    intro: `تقبل نماذج كثيرة ملفات لا يتجاوز حجمها ${ar}. اختر ملف PDF وستجد الأداة أفضل جودة تناسب هذا الحجم، مع الاحتفاظ بالنصوص والروابط والإشارات المرجعية. يتم كل ذلك داخل متصفحك.`,
    howTo: [
      'اختر ملف PDF، أو أفلِته فوق الأداة.',
      `اترك الحجم ${ar}، أو غيّره.`,
      'اضغط «صغّره إلى هذا الحجم».',
      'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
    ],
    faq: compressQuestions.ar,
  },
});

export const compressToSize: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress a PDF to a set size online for free',
      description:
        'Make a PDF fit an upload limit, such as 200 KB or 1 MB. The tool finds the best quality that fits. Free, without an account, and your file is never uploaded.',
      h1: 'Compress a PDF to a set size',
      intro:
        'Type the largest size your form or portal accepts, and the tool makes your PDF fit with the best quality it can. Text stays text. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Type the largest size, in KB or MB.',
        'Select “Make it this size”.',
        'Compare the first pages and the sizes, then download your file.',
      ],
      faq: compressQuestions.en,
    },
    ar: {
      title: 'ضغط ملف PDF إلى حجم محدد أونلاين مجانًا',
      description:
        'اجعل ملف PDF ضمن حدّ الرفع، مثل 200 كيلوبايت أو 1 ميجابايت. تجد الأداة أفضل جودة تناسب الحجم. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'ضغط ملف PDF إلى حجم محدد',
      intro:
        'اكتب أكبر حجم يقبله النموذج أو البوابة، وستصغّر الأداة ملفك ليناسبه بأفضل جودة ممكنة. يبقى النص نصًا. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اكتب أكبر حجم، بالكيلوبايت أو الميجابايت.',
        'اضغط «صغّره إلى هذا الحجم».',
        'قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.',
      ],
      faq: compressQuestions.ar,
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
  variants: Object.fromEntries(sizes.map(([id, en, ar]) => [id, variant(en, ar)])),
};
