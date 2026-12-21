import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

/** Text for the placeholder tool. Remove it with the tool when the first real tool arrives. */
export const placeholder: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Example tool',
      description: 'An example page that shows how each tool page is laid out.',
      h1: 'Example tool',
      intro: 'This page is an example. It does not process files yet.',
      howTo: ['Choose a file.', 'Set the options you need.', 'Download the result.'],
      faq: [
        {
          question: 'Does this tool work?',
          answer: 'No. It is only here to test the layout of the site.',
        },
        {
          question: 'Is my file uploaded?',
          answer: 'No. This page cannot open or send files.',
        },
      ],
    },
    ar: {
      title: 'أداة تجريبية',
      description: 'صفحة تجريبية توضّح شكل صفحات الأدوات في الموقع.',
      h1: 'أداة تجريبية',
      intro: 'هذه الصفحة مثال توضيحي، وهي لا تعالج الملفات بعد.',
      howTo: ['اختر ملفًا.', 'اضبط الخيارات التي تحتاج إليها.', 'نزّل النتيجة.'],
      faq: [
        {
          question: 'هل تعمل هذه الأداة؟',
          answer: 'لا، فالغرض منها اختبار تصميم الموقع فقط.',
        },
        {
          question: 'هل يُرفع ملفي إلى خادم؟',
          answer: 'لا، فهذه الصفحة لا تستطيع فتح الملفات ولا إرسالها.',
        },
      ],
    },
  },
  variants: {
    example: {
      en: {
        title: 'Example tool with a preset',
        description: 'An example page for one exact need, with the options already set.',
        h1: 'Example tool with a preset',
        intro: 'This page is an example of a tool with its options already chosen.',
        howTo: [],
        faq: [],
      },
      ar: {
        title: 'أداة تجريبية بإعداد جاهز',
        description: 'صفحة تجريبية تلبّي حاجة محددة بخيارات مضبوطة مسبقًا.',
        h1: 'أداة تجريبية بإعداد جاهز',
        intro: 'هذه الصفحة مثال على أداة اختيرت خياراتها مسبقًا.',
        howTo: [],
        faq: [],
      },
    },
  },
};
