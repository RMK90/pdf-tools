import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const reorder: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Reorder PDF pages online for free',
      description:
        'Put the pages of a PDF in a new order by dragging them, or with the keyboard. Free, without an account, and your file is never uploaded.',
      h1: 'Reorder PDF pages',
      intro:
        'Drag the pages of your PDF into the order you want, or move them with the keyboard. Everything happens in your browser, so your file never leaves your device.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Drag pages to their new place. Or select pages, then move them to a position.',
        'Select “Save the new order”, then download the result.',
      ],
      faq: [
        {
          question: 'Can I move pages with the keyboard?',
          answer:
            'Yes. Move to a page with the arrow keys, then hold Alt and press an arrow key to move the page. You can also select pages and move them to a position by number.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'ترتيب صفحات PDF أونلاين مجانًا',
      description:
        'رتّب صفحات ملف PDF من جديد بسحبها أو باستخدام لوحة المفاتيح. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'ترتيب صفحات PDF',
      intro:
        'اسحب صفحات ملف PDF إلى الترتيب الذي تريده، أو انقلها باستخدام لوحة المفاتيح. يتم كل شيء داخل متصفحك، فلا يغادر ملفك جهازك أبدًا.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اسحب الصفحات إلى مكانها الجديد، أو حدّد صفحات ثم انقلها إلى موضع معيّن.',
        'اضغط «احفظ الترتيب الجديد»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'هل يمكنني نقل الصفحات باستخدام لوحة المفاتيح؟',
          answer:
            'نعم. انتقل إلى الصفحة بمفاتيح الأسهم، ثم اضغط مع الاستمرار على Alt واضغط سهمًا لنقل الصفحة. ويمكنك أيضًا تحديد صفحات ونقلها إلى موضع برقمه.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Put the pages of a PDF in a new order.',
    ar: 'رتّب صفحات ملف PDF بترتيب جديد.',
  },
  labels: {
    en: {
      start: 'Save the new order',
      working: 'Putting your pages in order…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ الترتيب الجديد',
      working: 'جارٍ ترتيب صفحاتك…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
