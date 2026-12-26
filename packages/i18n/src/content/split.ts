import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const split: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Split PDF online free - separate pages into files',
      description:
        'Split a PDF into multiple files or individual pages: click the pages, type ranges or set a size limit. Free, no sign-up, nothing uploaded.',
      h1: 'Split a PDF',
      intro:
        'Split PDF pages into multiple files or into individual pages. Click the pages for each file, type ranges like 1-3, or split by file size or bookmarks. Nothing is uploaded.',
      howTo: [
        'Click the pages for the first file, or pick a quick start.',
        'Click “Add another file” and choose its pages.',
        'Click Split PDF, then download the files or one ZIP.',
      ],
      faq: [
        {
          question: 'How do I split a PDF into files small enough to email?',
          answer:
            'Enter a maximum size, such as 10 MB, and choose “By file size”. Each file gets as many pages as fit, in order.',
        },
        {
          question: "What happens to pages I don't put in a file?",
          answer:
            "They're left out. You see their numbers below the pages, and “Put the rest in a new file” adds them all.",
        },
        {
          question: 'Can I split by chapter?',
          answer:
            'Yes, if the PDF has bookmarks. “At bookmarks” starts a new file at each top-level one, and you can move pages around afterwards.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            "No. It's split on your device, and that keeps working offline once the file is open.",
        },
      ],
      goodToKnow: [
        'Links and bookmarks to pages that end up in another file are removed. Comments and form fields stay with their page.',
        'Shift-click adds a range of pages. Ctrl-click (Cmd-click on a Mac) starts a new file at that page.',
        "A single page above your size limit gets its own file. Compress the PDF first if that's too large.",
        'If the PDF needs a password, every new file keeps it.',
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      ],
    },
    ar: {
      title: 'تقسيم ملف PDF إلى عدة ملفات مجانًا - فصل صفحات PDF',
      description:
        'قسّم ملف PDF إلى عدة ملفات أو إلى صفحات منفردة: انقر الصفحات أو اكتب أرقامها أو حدّد حجمًا أقصى. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تقسيم ملف PDF',
      intro:
        'يمكنك تقسيم PDF (بي دي اف) إلى صفحات منفردة أو إلى أجزاء أو إلى ملفين. انقر صفحات كل ملف، أو اكتب أرقامها مثل 1-3، أو قسّم حسب الحجم أو الفصول. لا يُرفع ملفك.',
      howTo: [
        'انقر صفحات الملف الأول، أو ابدأ بتقسيم جاهز.',
        'اضغط «أضف ملفًا آخر» وانقر صفحاته.',
        'اضغط «قسّم الملف»، ثم نزّل الملفات أو ملف ZIP واحدًا.',
      ],
      faq: [
        {
          question: 'كيف أقسّم ملف PDF إلى ملفات تصلح للإرسال بالبريد؟',
          answer:
            'اكتب الحجم الأقصى، مثل 10 ميجابايت، واختر «حسب الحجم». يأخذ كل ملف ما يتسع له من الصفحات بالترتيب.',
        },
        {
          question: 'ماذا يحدث للصفحات التي لم أضعها في أي ملف؟',
          answer:
            'لا تدخل في النتيجة. ترى أرقامها أسفل الصفحات، ويضعها زر «ضع الباقي في ملف جديد» كلها في ملف واحد.',
        },
        {
          question: 'هل يمكن التقسيم حسب الفصول؟',
          answer:
            'نعم، إذا كانت في الملف إشارات مرجعية. يبدأ «عند الإشارات المرجعية» ملفًا جديدًا عند كل إشارة رئيسية، ويمكنك تعديل التقسيم بعدها.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يجري التقسيم على جهازك، ويستمر حتى بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'تُحذف الروابط والإشارات التي تؤدي إلى صفحة صارت في ملف آخر، وتبقى التعليقات وحقول النماذج مع صفحاتها.',
        'على الكمبيوتر، يضيف النقر مع Shift كل الصفحات بين نقرتين، ويبدأ النقر مع Ctrl (أو Cmd على ماك) ملفًا جديدًا.',
        'الصفحة التي يتجاوز حجمها وحدها الحد تأخذ ملفًا مستقلًا. اضغط ملف PDF أولًا إن كان ذلك كبيرًا.',
        'إذا كان الملف محميًا بكلمة مرور، تبقى الكلمة نفسها على كل ملف جديد.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
      ],
    },
  },
  summary: {
    en: 'Cut a PDF into several files, or into single pages.',
    ar: 'قسّم ملف PDF إلى عدة ملفات أو صفحات منفردة.',
  },
  keywords: {
    en: [
      'divide',
      'cut',
      'separate',
      'break up',
      'several files',
      'chapters',
      'by size',
      'split pdf pages',
      'into multiple files',
      'into individual pages',
    ],
    ar: [
      'فصل',
      'تجزئة',
      'تقطيع',
      'عدة ملفات',
      'فصول',
      'حسب الحجم',
      'تقسيم pdf إلى صفحات',
      'إلى أجزاء',
      'إلى ملفين',
    ],
  },
  labels: {
    en: { start: 'Split PDF', working: 'Splitting…', done: 'Your PDFs are ready', options: {} },
    ar: { start: 'قسّم الملف', working: 'جارٍ التقسيم…', done: 'ملفاتك جاهزة', options: {} },
  },
  variants: {},
};
