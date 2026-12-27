import type { Locale } from '../locales.ts';
import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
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
      h1: `Compress a PDF to ${en}`,
      intro: `Need a PDF of ${en} or less? You get the best quality that fits. Text, links and bookmarks stay as they are, and nothing is uploaded.`,
      howTo: [
        `Leave the size at ${en}, or enter another.`,
        'Click Compress PDF, compare, and download.',
      ],
      ...own.en,
    },
    ar: {
      title: `ضغط PDF إلى ${typed} مجانًا - تصغير حجم ملف PDF`,
      h1: `ضغط ملف PDF إلى ${ar}`,
      intro: `احصل على ملف PDF لا يتجاوز ${typed} بأفضل جودة ممكنة. تبقى النصوص والروابط كما هي، ولا يُرفع ملفك.`,
      howTo: [`اترك الحجم ${ar}، أو اكتب غيره.`, 'اضغط «اضغط الملف»، قارن ثم نزّل.'],
      ...own.ar,
    },
  };
};

export const compressToSize: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress PDF to a specific size - 100KB to 10MB, free',
      description:
        'Compress PDFs to a specific size, such as 200 KB or 1 MB, for a form with an upload limit. Free, no sign-up, and nothing is uploaded.',
      h1: 'Compress a PDF to a specific size',
      intro:
        'Need a PDF of a certain size? Enter the limit in KB or MB and get the best quality that fits. Text stays text, and nothing is uploaded.',
      howTo: ['Enter the maximum size, in KB or MB.', 'Click Compress PDF, compare, and download.'],
      faq: [
        {
          question: 'Will I get the exact size?',
          answer:
            "You'll get a file at or below the size you enter, usually a little smaller. The limit is never exceeded without telling you.",
        },
        {
          question: "What if my PDF can't get that small?",
          answer:
            'You get the smallest version and its size. Try grayscale images, or split the PDF in two. Turning every page into an image is the last resort.',
        },
        {
          question: 'Is 1 MB counted as 1,000 or 1,024 KB?',
          answer:
            'One KB is 1,000 bytes here, and one MB is 1,000 KB. Sites that count 1,024 allow slightly more, so your file fits there too.',
        },
        {
          question: 'Is my file uploaded?',
          answer: 'No. Every version is made and measured on your device.',
        },
      ],
      goodToKnow: [
        "Up to five versions are made, and you get the best one that fits. If your file already fits, its images aren't touched.",
        "Images go down to 72 dpi at most. Text, fonts and drawings aren't reduced, so some files can't get very small.",
        "Turning pages into images removes links, comments and form fields, and text can't be selected or searched any more.",
        'A password-protected file keeps its password.',
      ],
    },
    ar: {
      title: 'ضغط PDF إلى حجم محدد مجانًا - 1 ميجا أو 500 كيلو بايت',
      description:
        'اضغط PDF إلى حجم محدد، مثل 1 ميجا أو 500 كيلو بايت، ليقبله نموذج يحدّ حجم الملفات. مجانًا وبدون تسجيل، ولا يُرفع ملفك إلى أي مكان.',
      h1: 'ضغط ملف PDF إلى حجم محدد',
      intro:
        'هل تحتاج إلى ضغط PDF إلى 1 ميجا أو 500 كيلو بايت؟ اكتب الحد، وتحصل على أفضل جودة تناسبه. يبقى النص نصًا، ولا يُرفع ملفك.',
      howTo: ['اكتب الحجم الأقصى، بالكيلوبايت أو الميجابايت.', 'اضغط «اضغط الملف»، قارن ثم نزّل.'],
      faq: [
        {
          question: 'هل أحصل على الحجم المطلوب بالضبط؟',
          answer:
            'تحصل على ملف بالحجم الذي كتبته أو أصغر منه قليلًا في العادة. وإذا تعذّر ذلك، فستعرف قبل التنزيل.',
        },
        {
          question: 'ماذا لو لم يصل الملف إلى هذا الحجم؟',
          answer:
            'تحصل على أصغر نسخة ممكنة مع حجمها. جرّب الصور بتدرج الرمادي، أو قسّم الملف إلى ملفين. وآخر الحلول تحويل كل صفحة إلى صورة.',
        },
        {
          question: 'هل الميجابايت هنا 1000 كيلوبايت أم 1024؟',
          answer:
            'الكيلوبايت هنا 1000 بايت، والميجابايت 1000 كيلوبايت. والمواقع التي تحسب 1024 تسمح بأكثر قليلًا، فيناسبها ملفك أيضًا.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. تُصنع كل النسخ وتُقاس على جهازك.' },
      ],
      goodToKnow: [
        'تُجرَّب خمس نسخ على الأكثر، وتحصل على أفضل نسخة ضمن الحد. وإذا كان ملفك ضمنه أصلًا، لا تُمس صوره.',
        'لا تقل دقة الصور عن 72 نقطة في البوصة، ولا تُصغَّر النصوص والخطوط والرسوم، فبعض الملفات لا يصغر كثيرًا.',
        'تحويل الصفحات إلى صور يزيل الروابط والتعليقات وحقول النماذج، ولا يعود النص قابلًا للتحديد أو البحث.',
        'الملف المحمي بكلمة مرور يحتفظ بها.',
      ],
    },
  },
  name: { en: 'Compress to a size', ar: 'الضغط إلى حجم محدد' },
  summary: {
    en: 'Get a PDF under a limit, such as 200 KB or 1 MB.',
    ar: 'اجعل ملف PDF أقل من حد معين، مثل 200 كيلوبايت أو 1 ميجابايت.',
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
      start: 'Compress PDF',
      working: 'Compressing…',
      done: 'Your PDF is ready',
      options: {
        target: { label: 'Maximum size' },
        unit: { label: 'Unit', choices: { kb: 'KB', mb: 'MB' } },
        ...extraLabels.en,
      },
    },
    ar: {
      start: 'اضغط الملف',
      working: 'جارٍ الضغط…',
      done: 'ملفك جاهز',
      options: {
        target: { label: 'الحجم الأقصى' },
        unit: { label: 'الوحدة', choices: { kb: 'كيلوبايت', mb: 'ميجابايت' } },
        ...extraLabels.ar,
      },
    },
  },
  variants: Object.fromEntries(
    sizes.map(([amount, unit]) => [sizeTexts(amount, unit).id, variant(amount, unit)]),
  ),
};
