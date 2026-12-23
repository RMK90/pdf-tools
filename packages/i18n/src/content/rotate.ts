import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const rotate: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Rotate PDF pages online for free',
      description:
        'Turn some or all pages of a PDF by 90, 180 or 270 degrees, without losing quality. Free, without an account, and your file is never uploaded.',
      h1: 'Rotate PDF pages',
      intro:
        'Turn single pages or the whole PDF by a quarter, a half or three quarters. The pages are not redrawn, so nothing is lost. Everything happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Turn single pages with their button. Or select pages, or none for all of them, and turn them left or right.',
        'Select “Save the rotation”, then download the result.',
      ],
      faq: [
        {
          question: 'Does rotating lower the quality?',
          answer:
            'No. The file only records which way up each page is shown. Text stays text, and pictures are not touched.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'تدوير صفحات PDF أونلاين مجانًا',
      description:
        'دوّر بعض صفحات ملف PDF أو كلها بزاوية 90 أو 180 أو 270 درجة من دون فقدان الجودة. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تدوير صفحات PDF',
      intro:
        'دوّر صفحات مفردة أو ملف PDF بأكمله ربع دورة أو نصف دورة أو ثلاثة أرباعها. لا يُعاد رسم الصفحات، فلا يضيع شيء. يتم كل شيء داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'دوّر الصفحات المفردة بزرّها، أو حدّد صفحات، أو لا تحدّد شيئًا لتشملها كلها، ثم دوّرها يمينًا أو يسارًا.',
        'اضغط «احفظ التدوير»، ثم نزّل النتيجة.',
      ],
      faq: [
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
    en: ['turn', 'sideways', 'upside down', 'orientation', 'landscape', 'portrait'],
    ar: ['لف', 'قلب', 'اتجاه', 'أفقي', 'عمودي'],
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
