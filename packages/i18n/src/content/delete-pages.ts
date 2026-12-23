import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const deletePages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Delete pages from a PDF online for free',
      description:
        'Remove the pages you do not need from a PDF and save the rest. Free, without an account, and your file is never uploaded.',
      h1: 'Delete pages from a PDF',
      intro:
        'Mark the pages you want to remove, and get a new PDF without them. Everything happens in your browser, so your file never leaves your device.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Mark the pages to delete, or type them, such as “2, 4-6”.',
        'Select “Delete pages”, then download the result.',
      ],
      faq: [
        {
          question: 'Can I delete every page?',
          answer: 'No. At least one page has to stay, so that the result is still a document.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'حذف صفحات من PDF أونلاين مجانًا',
      description:
        'احذف الصفحات التي لا تحتاجها من ملف PDF واحفظ الباقي. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'حذف صفحات من PDF',
      intro:
        'حدّد الصفحات التي تريد حذفها، واحصل على ملف PDF جديد من دونها. يتم كل شيء داخل متصفحك، فلا يغادر ملفك جهازك أبدًا.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'حدّد الصفحات المراد حذفها، أو اكتبها مثل «2، 4-6».',
        'اضغط «احذف الصفحات»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'هل يمكنني حذف كل الصفحات؟',
          answer: 'لا. يجب أن تبقى صفحة واحدة على الأقل حتى تظل النتيجة مستندًا.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Take unwanted pages out of a PDF.',
    ar: 'احذف الصفحات التي لا تريدها من ملف PDF.',
  },
  keywords: {
    en: ['remove', 'erase', 'drop pages', 'take away'],
    ar: ['إزالة', 'مسح', 'إلغاء صفحات'],
  },
  labels: {
    en: {
      start: 'Delete pages',
      working: 'Deleting pages…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'احذف الصفحات',
      working: 'جارٍ حذف الصفحات…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
