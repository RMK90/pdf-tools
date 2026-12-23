import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const deletePages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Delete pages from PDF online free - remove PDF pages',
      description:
        'Delete pages from PDF files online: mark the pages to remove, and save the rest as a new file. Free, without an account, and nothing is uploaded.',
      h1: 'Delete pages from a PDF',
      intro:
        'Remove pages from a PDF: mark the ones you do not need, and get a new file without them. Everything happens in your browser, so your file never leaves your device.',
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
      title: 'حذف صفحات من ملف PDF مجانًا أونلاين',
      description:
        'أداة مجانية تتيح لك حذف صفحات من ملف PDF وحفظ الباقي في ملف جديد. حدّد صفحة فارغة أو أي صفحة لا تحتاجها. من دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'حذف صفحات من PDF',
      intro:
        'يمكنك حذف صفحة من PDF (بي دي اف) أو عدة صفحات، أو حذف صفحة فارغة لا تحتاجها. حدّد الصفحات واحصل على ملف جديد من دونها. يتم كل شيء داخل متصفحك، فلا يغادر ملفك جهازك أبدًا.',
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
    en: ['remove', 'erase', 'drop pages', 'take away', 'remove pages from pdf'],
    ar: ['إزالة', 'مسح', 'إلغاء صفحات', 'حذف صفحة من pdf', 'حذف صفحة فارغة'],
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
