import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const extractPages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Extract pages from PDF online free',
      description:
        'Extract pages from PDF files and save them as a new PDF, or as one file for each page. Free, without an account, and your file is never uploaded.',
      h1: 'Extract pages from a PDF',
      intro:
        'Pick the pages you want and extract them into a new PDF, or into one file for each page. Your original file stays as it is, and everything happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Select the pages you want, or type them, such as “1-3, 5”.',
        'If you like, choose to get one file for each page.',
        'Select “Extract pages”, then download the result.',
      ],
      faq: [
        {
          question: 'In which order do the pages come?',
          answer:
            'In the order they have in your file. To change the order, use the tool for reordering pages afterwards.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'استخراج صفحات من ملف PDF مجانًا - قص صفحات معينة',
      description:
        'أداة مجانية تتيح لك استخراج صفحات من ملف PDF وحفظها في ملف جديد. اختر صفحات معينة بالنقر أو بكتابة أرقامها. من دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'استخراج صفحات من PDF',
      intro:
        'تتيح لك هذه الأداة قص صفحات من ملف PDF وحفظها في ملف جديد. ويمكنك استخراج صفحات معينة في ملف واحد، أو في ملف لكل صفحة. يبقى ملفك الأصلي كما هو، ويتم كل شيء داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'حدّد الصفحات التي تريدها، أو اكتبها مثل «1-3، 5».',
        'اختر الحصول على ملف لكل صفحة إن أردت.',
        'اضغط «استخرج الصفحات»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'بأي ترتيب تأتي الصفحات؟',
          answer: 'بترتيبها في ملفك. ولتغيير الترتيب، استخدم أداة ترتيب الصفحات بعد ذلك.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Make a new PDF from only the pages you pick.',
    ar: 'أنشئ ملف PDF جديدًا من الصفحات التي تختارها فقط.',
  },
  keywords: {
    en: [
      'take out',
      'keep pages',
      'save pages',
      'pull out',
      'select pages',
      'extract pages into a new pdf',
    ],
    ar: [
      'اقتطاع',
      'حفظ صفحات',
      'اختيار صفحات',
      'سحب صفحات',
      'قص صفحات من ملف pdf',
      'استخراج صفحات معينة',
    ],
  },
  labels: {
    en: {
      start: 'Extract pages',
      working: 'Extracting your pages…',
      done: 'Your pages are ready.',
      options: { separate: { label: 'One file for each page' } },
    },
    ar: {
      start: 'استخرج الصفحات',
      working: 'جارٍ استخراج صفحاتك…',
      done: 'صفحاتك جاهزة.',
      options: { separate: { label: 'ملف لكل صفحة' } },
    },
  },
  variants: {},
};
