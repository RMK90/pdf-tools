import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const extractPages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Extract pages from PDF online free',
      description:
        "Extract pages from a PDF into a new PDF, or save each page as its own file. Free, no sign-up, and your file isn't uploaded.",
      h1: 'Extract pages from a PDF',
      intro:
        "Extract pages into a new PDF, or into one file per page. Your original isn't changed, and nothing is uploaded.",
      howTo: [
        'Click the pages you want, or type them: 1-3, 5.',
        'Turn on “One file per page” if you want them separate.',
        'Click Extract pages and download.',
      ],
      faq: [
        {
          question: 'Can I save each page as a separate file?',
          answer:
            'Yes. Select the pages, or All, and turn on “One file per page”. Download them one by one or as a ZIP, with the page number in each name.',
        },
        {
          question: 'Do the pages lose quality?',
          answer:
            "No. They're copied exactly, so text stays selectable, and images and page size stay the same.",
        },
        {
          question: 'How do I keep everything except a few pages?',
          answer: 'Use “Delete pages from a PDF”. It saves the file without the pages you mark.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The pages are copied on your device, and it works offline once the file is open.',
        },
      ],
      goodToKnow: [
        'Pages come out in their original order. To change it, reorder the new file.',
        "Comments, form fields, and bookmarks and links between the pages you picked come along. The title and author don't.",
        "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      ],
    },
    ar: {
      title: 'استخراج صفحات من ملف PDF مجانًا - قص صفحات معينة',
      description:
        'استخرج صفحات من ملف PDF إلى ملف جديد، أو احفظ كل صفحة في ملف مستقل. انقر الصفحات أو اكتب أرقامها. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'استخراج صفحات من PDF',
      intro:
        'استخرج صفحات معينة من ملف PDF واحفظها في ملف جديد، أو في ملف لكل صفحة. لا يتغير ملفك الأصلي، ولا يُرفع.',
      howTo: [
        'انقر الصفحات التي تريدها، أو اكتبها: 1-3، 5.',
        'فعّل «ملف لكل صفحة» إن أردتها منفصلة.',
        'اضغط «استخرج الصفحات» ثم نزّل.',
      ],
      faq: [
        {
          question: 'هل يمكن حفظ كل صفحة في ملف مستقل؟',
          answer:
            'نعم. حدّد الصفحات أو اختر «الكل»، ثم فعّل «ملف لكل صفحة». نزّلها واحدًا واحدًا أو في ملف ZIP، ورقم الصفحة في اسم كل ملف.',
        },
        {
          question: 'هل تفقد الصفحات جودتها؟',
          answer: 'لا. تُنسخ كما هي: يبقى النص قابلًا للتحديد، ولا تتغير الصور ولا مقاس الصفحة.',
        },
        {
          question: 'كيف أحتفظ بالملف كله ما عدا صفحات قليلة؟',
          answer: 'استخدم «حذف صفحات من ملف PDF»، فهي تحفظ الملف من دون الصفحات التي تحددها.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. تُنسخ الصفحات على جهازك، ويستمر العمل بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'تخرج الصفحات بترتيبها الأصلي. لتغييره، رتّب صفحات الملف الجديد.',
        'تنتقل مع الصفحات تعليقاتها وحقولها والروابط والإشارات التي بينها، ولا ينتقل العنوان ولا المؤلف.',
        'إذا كان الملف محميًا بكلمة مرور، يبقى الملف الجديد محميًا بها. ولا تنتقل قيود الطباعة أو النسخ.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
      ],
    },
  },
  name: { en: 'Extract pages', ar: 'استخراج صفحات' },
  summary: {
    en: 'Save the pages you pick as a new PDF.',
    ar: 'احفظ الصفحات التي تختارها في ملف PDF جديد.',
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
      working: 'Extracting…',
      done: 'Your pages are ready',
      options: { separate: { label: 'One file per page' } },
    },
    ar: {
      start: 'استخرج الصفحات',
      working: 'جارٍ الاستخراج…',
      done: 'صفحاتك جاهزة',
      options: { separate: { label: 'ملف لكل صفحة' } },
    },
  },
  variants: {},
};
