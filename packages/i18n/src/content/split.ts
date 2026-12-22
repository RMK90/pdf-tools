import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const split: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Split a PDF online for free',
      description:
        'Split a PDF into several files by page ranges, every few pages, at its bookmarks, or one file per page. Free, without an account, and your file is never uploaded.',
      h1: 'Split a PDF',
      intro:
        'Cut one PDF into several smaller files. Choose the page ranges yourself, split every few pages, at each chapter bookmark, or make one file for every page. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose how to split it. For ranges, select pages or type them, such as “1-3, 5, 8-”.',
        'Select “Split the file”.',
        'Download each file, or all of them together as one ZIP file.',
      ],
      faq: [
        {
          question: 'How do I type page ranges?',
          answer:
            'Separate the parts with commas. “1-3” is pages 1 to 3, “8-” is page 8 to the end, and “last” is the last page. Each part becomes its own file, in the order you type them.',
        },
        {
          question: 'What does splitting at bookmarks do?',
          answer:
            'A new file starts at every page that a top-level bookmark leads to, such as each chapter. Pages before the first bookmark become a file of their own.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'تقسيم ملف PDF أونلاين مجانًا',
      description:
        'قسّم ملف PDF إلى عدة ملفات حسب نطاقات الصفحات، أو كل بضع صفحات، أو عند إشاراته المرجعية، أو ملف لكل صفحة. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تقسيم ملف PDF',
      intro:
        'قسّم ملف PDF واحدًا إلى ملفات أصغر. اختر نطاقات الصفحات بنفسك، أو قسّمه كل بضع صفحات، أو عند الإشارة المرجعية لكل فصل، أو اصنع ملفًا لكل صفحة. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر طريقة التقسيم. للنطاقات، حدّد الصفحات أو اكتبها مثل «1-3، 5، 8-».',
        'اضغط «قسّم الملف».',
        'نزّل كل ملف على حدة، أو نزّلها كلها معًا في ملف ZIP واحد.',
      ],
      faq: [
        {
          question: 'كيف أكتب نطاقات الصفحات؟',
          answer:
            'افصل بين الأجزاء بفواصل. «1-3» تعني الصفحات من 1 إلى 3، و«8-» تعني من الصفحة 8 إلى النهاية، و«الأخيرة» تعني الصفحة الأخيرة. ويصبح كل جزء ملفًا مستقلًا بالترتيب الذي تكتبه. ويمكنك كتابة الأرقام بالشكلين: 123 أو ١٢٣.',
        },
        {
          question: 'ماذا يعني التقسيم عند الإشارات المرجعية؟',
          answer:
            'يبدأ ملف جديد عند كل صفحة تؤدي إليها إشارة مرجعية رئيسية، مثل كل فصل. وتصبح الصفحات التي تسبق أول إشارة ملفًا مستقلًا.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Cut a PDF into several files, by pages, every few pages or at bookmarks.',
    ar: 'قسّم ملف PDF إلى عدة ملفات حسب الصفحات أو كل بضع صفحات أو عند الإشارات المرجعية.',
  },
  labels: {
    en: {
      start: 'Split the file',
      working: 'Splitting your file…',
      done: 'Your files are ready.',
      options: {
        mode: {
          label: 'How to split',
          choices: {
            ranges: 'By the page ranges I choose',
            every: 'Every few pages',
            bookmarks: 'At each top-level bookmark',
            pages: 'One file for every page',
          },
        },
        every: { label: 'Pages in each file' },
      },
    },
    ar: {
      start: 'قسّم الملف',
      working: 'جارٍ تقسيم ملفك…',
      done: 'ملفاتك جاهزة.',
      options: {
        mode: {
          label: 'طريقة التقسيم',
          choices: {
            ranges: 'حسب نطاقات الصفحات التي أختارها',
            every: 'كل بضع صفحات',
            bookmarks: 'عند كل إشارة مرجعية رئيسية',
            pages: 'ملف لكل صفحة',
          },
        },
        every: { label: 'عدد الصفحات في كل ملف' },
      },
    },
  },
  variants: {},
};
