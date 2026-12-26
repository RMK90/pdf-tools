import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const deletePages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Delete pages from PDF online free - remove PDF pages',
      description:
        'Delete pages from a PDF and save the rest as a new file. Click the pages to remove, or type their numbers. Free, no sign-up, nothing uploaded.',
      h1: 'Delete pages from a PDF',
      intro:
        "Remove pages from a PDF by clicking them, and get a new file without them. Your original isn't changed, and nothing is uploaded.",
      howTo: [
        'Click the pages to delete, or type them: 2, 4-6.',
        'Click Delete pages and download.',
      ],
      faq: [
        {
          question: 'Can deleted pages be recovered?',
          answer:
            "Not from the new file: they're removed, not hidden. Your original still has them, so keep it if you might need them.",
        },
        {
          question: 'How do I remove blank pages?',
          answer:
            "Click each one in the page view. They aren't found automatically, because a page that looks empty can still hold a stamp or a note.",
        },
        {
          question: 'Do printed page numbers change?',
          answer:
            "No. A printed number is part of its page, so there's a gap where pages were removed.",
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The pages are removed on your device, and it works offline once the file is open.',
        },
      ],
      goodToKnow: [
        'Clicked the wrong page? Click it again to keep it. Nothing is deleted until you click Delete pages.',
        'Bookmarks and links that lead to a deleted page are removed with it.',
        'At least one page has to stay.',
        "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      ],
    },
    ar: {
      title: 'حذف صفحات من ملف PDF مجانًا أونلاين',
      description:
        'احذف صفحات من ملف PDF واحفظ الباقي في ملف جديد. انقر الصفحة الفارغة أو أي صفحة لا تحتاجها، أو اكتب رقمها. مجانًا، ولا يُرفع ملفك.',
      h1: 'حذف صفحات من PDF',
      intro:
        'يمكنك حذف صفحة من PDF (بي دي اف) أو عدة صفحات بالنقر عليها، أو حذف صفحة فارغة لا تحتاجها. لا يتغير ملفك الأصلي، ولا يُرفع.',
      howTo: [
        'انقر الصفحات التي تريد حذفها، أو اكتبها: 2، 4-6.',
        'اضغط «احذف الصفحات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يمكن استعادة الصفحات المحذوفة؟',
          answer:
            'ليس من الملف الجديد، فهي محذوفة منه لا مخفية. لكنها باقية في ملفك الأصلي، فاحتفظ به إن كنت قد تحتاجها.',
        },
        {
          question: 'كيف أحذف الصفحات الفارغة؟',
          answer:
            'انقر كل صفحة فارغة تراها. لا يجري البحث عنها آليًا، لأن الصفحة التي تبدو فارغة قد يكون فيها ختم أو ملاحظة.',
        },
        {
          question: 'هل تتغير أرقام الصفحات المطبوعة؟',
          answer: 'لا. الرقم المطبوع جزء من صفحته، فتبقى فجوة في الترقيم مكان الصفحات المحذوفة.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. تُحذف الصفحات على جهازك، ويستمر العمل بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'نقرت صفحة بالخطأ؟ انقرها مرة أخرى لتبقى. لا يُحذف شيء قبل أن تضغط «احذف الصفحات».',
        'تُحذف مع الصفحة الإشارات المرجعية والروابط التي تؤدي إليها.',
        'لا بد أن تبقى في الملف صفحة واحدة على الأقل.',
        'إذا كان الملف محميًا بكلمة مرور، يبقى الملف الجديد محميًا بها. ولا تنتقل قيود الطباعة أو النسخ.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
      ],
    },
  },
  summary: { en: "Remove the pages you don't need.", ar: 'احذف الصفحات التي لا تحتاجها.' },
  keywords: {
    en: ['remove', 'erase', 'drop pages', 'take away', 'remove pages from pdf'],
    ar: ['إزالة', 'مسح', 'إلغاء صفحات', 'حذف صفحة من pdf', 'حذف صفحة فارغة'],
  },
  labels: {
    en: {
      start: 'Delete pages',
      working: 'Deleting pages…',
      done: 'Your PDF is ready',
      options: {},
    },
    ar: { start: 'احذف الصفحات', working: 'جارٍ حذف الصفحات…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
