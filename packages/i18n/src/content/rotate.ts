import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const rotate: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Rotate PDF pages online free and save them',
      description:
        'Rotate PDF pages by 90, 180 or 270 degrees, one page or the whole file, and save them without losing quality. Free, and your file is never uploaded.',
      h1: 'Rotate PDF pages',
      intro:
        'Rotate a PDF and save it the right way up: turn single pages or the whole file by a quarter, a half or three quarters. The pages are not redrawn, so nothing is lost. Everything happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Turn single pages with their button. Or select pages, or none for all of them, and turn them left or right.',
        'Select “Save the rotation”, then download the result.',
      ],
      faq: [
        {
          question: 'Is the rotation saved in the file?',
          answer:
            'Yes. The file you download keeps the new direction of its pages, wherever you open it. Your original stays as it is.',
        },
        {
          question: 'Does rotating lower the quality?',
          answer:
            'No. The file only records which way up each page is shown. Text stays text, and pictures are not touched.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'تدوير صفحات PDF وحفظها مجانًا - تدوير ملف PDF',
      description:
        'أداة مجانية تتيح لك تدوير صفحات PDF بزاوية 90 أو 180 أو 270 درجة وحفظها من دون فقدان الجودة. دوّر صفحة أو الملف كله، ولا يُرفع ملفك أبدًا.',
      h1: 'تدوير صفحات PDF',
      intro:
        'يمكنك تدوير PDF كاملًا أو صفحات مفردة منه ربع دورة أو نصف دورة أو ثلاثة أرباعها، ثم حفظه. لا يُعاد رسم الصفحات، فلا يضيع شيء. يتم كل شيء داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'دوّر الصفحات المفردة بزرّها، أو حدّد صفحات، أو لا تحدّد شيئًا لتشملها كلها، ثم دوّرها يمينًا أو يسارًا.',
        'اضغط «احفظ التدوير»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'هل يُحفظ التدوير في الملف؟',
          answer:
            'نعم. يحتفظ الملف الذي تنزّله بالاتجاه الجديد لصفحاته أينما فتحته. ويبقى ملفك الأصلي كما هو.',
        },
        {
          question: 'هل يقلل التدوير من الجودة؟',
          answer: 'لا. يسجّل الملف فقط الاتجاه الذي تُعرض به كل صفحة. يبقى النص نصًا، ولا تُمسّ الصور.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Turn some or all pages of a PDF the right way up.',
    ar: 'دوّر بعض صفحات ملف PDF أو كلها إلى الاتجاه الصحيح.',
  },
  keywords: {
    en: [
      'turn',
      'sideways',
      'upside down',
      'orientation',
      'landscape',
      'portrait',
      'rotate pdf and save',
    ],
    ar: ['لف', 'قلب', 'اتجاه', 'أفقي', 'عمودي', 'تدوير pdf', 'تدوير ملف pdf وحفظه'],
  },
  labels: {
    en: {
      start: 'Save the rotation',
      working: 'Rotating your pages…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ التدوير',
      working: 'جارٍ تدوير صفحاتك…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
