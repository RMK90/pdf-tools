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
      h1: `ضغط ملف PDF إلى ${ar}`,
      intro: `تقبل نماذج كثيرة ملفات لا يتجاوز حجمها ${typed}. اختر ملف PDF وستجد الأداة أفضل جودة تناسب هذا الحجم، مع الاحتفاظ بالنصوص والروابط والإشارات المرجعية. تعمل الأداة داخل متصفحك.`,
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
        {
          question: 'How does the tool find the right quality?',
          answer:
            'It makes up to five versions of your file, from pictures in print quality down to small ones, and measures each. You get the best version that is not larger than the size you typed. If your file already fits, its pictures are not touched.',
        },
        {
          question: 'Why is a size sometimes out of reach?',
          answer:
            'Because text, fonts and drawings are not reduced, and pictures only down to 72 dots per inch, where they can still be read. When even that version is above your target, the tool says so and offers it with its size.',
        },
        {
          question: 'What can I do when the file is still too large?',
          answer:
            'Turn the pictures grey, or split the PDF into two files and send both. As a last resort the tool offers to turn every page into one picture. Text can then no longer be selected, searched or read aloud, and links, comments and form fields are gone, so keep your original.',
        },
        {
          question: 'The form counts in KB. Is that the same here?',
          answer:
            'One KB is 1,000 bytes here, and one MB is 1,000,000. Some systems count 1,024 bytes to a KB, which is a little more, so a file that fits here fits there too.',
        },
        {
          question: 'Can I still search the text and use the links?',
          answer:
            'Yes, as long as you do not turn the pages into pictures. A password that the file needs to open is kept too.',
        },
        ...compressQuestions.en,
      ],
    },
    ar: {
      title: 'ضغط PDF إلى حجم محدد مجانًا - 1 ميجا أو 500 كيلو بايت',
      description:
        'اضغط PDF إلى حجم محدد مثل 1 ميجا أو 500 كيلو بايت، لنموذج يحدّد حجم الملفات. تجد الأداة أفضل جودة تناسبه. مجانًا، ولا يُرفع ملفك أبدًا.',
      h1: 'ضغط ملف PDF إلى حجم محدد',
      intro:
        'هل تحتاج إلى ضغط PDF إلى 1 ميجا أو 500 كيلو بايت؟ اكتب أكبر حجم يقبله النموذج أو البوابة، وستصغّر الأداة ملفك ليناسبه بأفضل جودة ممكنة. يبقى النص نصًا، وتعمل الأداة داخل متصفحك.',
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
        {
          question: 'كيف تجد الأداة الجودة المناسبة؟',
          answer:
            'تصنع من ملفك حتى خمس نسخ، من صور بجودة الطباعة نزولًا إلى صور صغيرة، وتقيس كل نسخة. وتحصل على أفضل نسخة لا يزيد حجمها على ما كتبته. وإذا كان ملفك ضمن الحجم من البداية، فلا تُمسّ صوره.',
        },
        {
          question: 'لماذا يتعذّر الوصول إلى حجم معيّن أحيانًا؟',
          answer:
            'لأن النصوص والخطوط والرسوم لا تُصغَّر، ولا تنزل دقة الصور عن 72 نقطة في البوصة حتى تبقى مقروءة. وإذا تجاوزت هذه النسخة أيضًا الحجم المطلوب، تخبرك الأداة بذلك وتعرضها عليك مع حجمها.',
        },
        {
          question: 'ماذا أفعل إذا بقي الملف كبيرًا؟',
          answer:
            'حوّل الصور إلى الرمادي، أو قسّم ملف PDF إلى ملفين وأرسلهما. وكحلّ أخير تعرض عليك الأداة تحويل كل صفحة إلى صورة واحدة. عندها لا يمكن تحديد النص أو البحث فيه أو قراءته بصوت عالٍ، وتختفي الروابط والتعليقات وحقول النماذج، فاحتفظ بملفك الأصلي.',
        },
        {
          question: 'يحسب النموذج بالكيلوبايت، فهل الحساب هنا مماثل؟',
          answer:
            'الكيلوبايت هنا 1000 بايت، والميجابايت 1000000 بايت. وتحسب بعض الأنظمة الكيلوبايت 1024 بايت، وهو أكبر قليلًا، فالملف الذي يناسب الحجم هنا يناسبه هناك أيضًا.',
        },
        {
          question: 'هل يبقى البحث في النص واستخدام الروابط ممكنًا؟',
          answer:
            'نعم، ما دمت لم تحوّل الصفحات إلى صور. وتبقى كذلك كلمة المرور التي يحتاجها الملف لفتحه.',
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
