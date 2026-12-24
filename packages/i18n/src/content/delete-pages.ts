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
        {
          question: 'Can someone bring the deleted pages back?',
          answer:
            'Not from the new file: the pages are not hidden, they are not in it. Your original still has them, so keep it if you may need them, and send only the new one.',
        },
        {
          question: 'How do I remove blank pages?',
          answer:
            'Look for them in the small pictures of the pages and click each one. The tool does not search for blank pages by itself, because a page that looks empty can still hold a stamp or a note.',
        },
        {
          question: 'I marked the wrong page. What now?',
          answer:
            'Click it again to keep it, or select “Clear” to begin again. Nothing is deleted until you select “Delete pages”, and the file on your device is never changed.',
        },
        {
          question: 'Do the printed page numbers change?',
          answer:
            'No. A number that is printed on a page is part of it, so a gap stays where pages were removed. Bookmarks and links to a removed page are taken out with it.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'حذف صفحات من ملف PDF مجانًا أونلاين',
      description:
        'احذف صفحات من ملف PDF واحفظ الباقي في ملف جديد. حدّد صفحة فارغة أو أي صفحة لا تحتاجها. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'حذف صفحات من PDF',
      intro:
        'يمكنك حذف صفحة من PDF (بي دي اف) أو عدة صفحات، أو حذف صفحة فارغة لا تحتاجها. حدّد الصفحات واحصل على ملف جديد من دونها. تعمل الأداة داخل متصفحك، فلا يغادر ملفك جهازك أبدًا.',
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
        {
          question: 'هل يستطيع أحد استعادة الصفحات المحذوفة؟',
          answer:
            'ليس من الملف الجديد: لا تُخفى الصفحات فيه، بل لا وجود لها. وتبقى في ملفك الأصلي، فاحتفظ به إن كنت قد تحتاج إليها، وأرسل الملف الجديد وحده.',
        },
        {
          question: 'كيف أحذف الصفحات الفارغة؟',
          answer:
            'ابحث عنها في الصور المصغّرة للصفحات وانقر كل واحدة منها. لا تبحث الأداة عن الصفحات الفارغة بنفسها، فالصفحة التي تبدو فارغة قد يكون فيها ختم أو ملاحظة.',
        },
        {
          question: 'حدّدت صفحة بالخطأ، فماذا أفعل؟',
          answer:
            'انقرها مرة أخرى للاحتفاظ بها، أو اضغط «إلغاء التحديد» لتبدأ من جديد. لا يُحذف شيء قبل أن تضغط «احذف الصفحات»، ولا يتغير الملف الموجود على جهازك أبدًا.',
        },
        {
          question: 'هل تتغير أرقام الصفحات المطبوعة؟',
          answer:
            'لا. الرقم المطبوع على الصفحة جزء منها، لذلك تبقى فجوة في الترقيم مكان الصفحات المحذوفة. وتُزال معها الإشارات المرجعية والروابط التي كانت تؤدي إليها.',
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
