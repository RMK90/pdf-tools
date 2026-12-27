import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const split: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Split PDF online free - separate pages into files',
      description:
        'Split a PDF into multiple files or individual pages: click between two pages to cut, or set a size limit. Free, no sign-up, nothing uploaded.',
      h1: 'Split a PDF',
      intro:
        'Split PDF pages into multiple files or into individual pages. Click between two pages to cut there, or split every few pages, by file size or at bookmarks. Nothing is uploaded.',
      howTo: [
        'Click between two pages to cut there, or choose another way to split.',
        "Click “Leave out” next to any file you don't need.",
        'Click Split PDF, then download the files or one ZIP.',
      ],
      faq: [
        {
          question: 'How do I split a PDF into files small enough to email?',
          answer:
            'Choose “By file size” and enter a maximum, such as 10 MB. Each file gets as many pages as fit, in order.',
        },
        {
          question: 'Can I put separate pages into one file?',
          answer:
            'Yes. Choose “Pick pages for each file” and click the pages, or type them: 1-3, 8. You can also change the order of the files there.',
        },
        {
          question: 'Can I split by chapter?',
          answer:
            'Yes, if the PDF has bookmarks. “At bookmarks” cuts at each top-level one, and you can add or remove cuts afterwards.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            "No. It's split on your device, and that keeps working offline once the file is open.",
        },
      ],
      goodToKnow: [
        'Links and bookmarks to pages that end up in another file are removed. Comments and form fields stay with their page.',
        'When you pick pages for each file, Shift-click adds a range, and Ctrl-click (Cmd-click on a Mac) starts a new file.',
        "A single page above your size limit gets its own file. Compress the PDF first if that's too large.",
        'If the PDF needs a password, every new file keeps it.',
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      ],
    },
    ar: {
      title: 'تقسيم ملف PDF إلى عدة ملفات مجانًا - فصل صفحات PDF',
      description:
        'قسّم ملف PDF إلى عدة ملفات أو إلى صفحات منفردة: انقر بين صفحتين لتقسمه هناك، أو حدّد حجمًا أقصى. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تقسيم ملف PDF',
      intro:
        'قسّم ملف PDF (بي دي اف) إلى صفحات منفردة أو إلى أجزاء أو إلى ملفين. انقر بين صفحتين لتقسمه عند ذلك الموضع، أو قسّمه كل بضع صفحات أو حسب الحجم أو الفصول. لا يُرفع ملفك.',
      howTo: [
        'انقر بين صفحتين لتقسيم الملف هناك، أو اختر طريقة أخرى.',
        'اضغط «استبعد» بجانب أي ملف لا تحتاجه.',
        'اضغط «قسّم الملف»، ثم نزّل الملفات أو ملف ZIP واحدًا.',
      ],
      faq: [
        {
          question: 'كيف أقسّم ملف PDF إلى ملفات تصلح للإرسال بالبريد؟',
          answer:
            'اختر «حسب الحجم» واكتب الحجم الأقصى، مثل 10 ميجابايت. يأخذ كل ملف ما يتسع له من الصفحات بالترتيب.',
        },
        {
          question: 'هل يمكن جمع صفحات متفرقة في ملف واحد؟',
          answer:
            'نعم. اختر «اختيار صفحات كل ملف» وانقر الصفحات، أو اكتب أرقامها مثل 1-3. ويمكنك هناك أيضًا تغيير ترتيب الملفات.',
        },
        {
          question: 'هل يمكن التقسيم حسب الفصول؟',
          answer:
            'نعم، إذا كانت في الملف إشارات مرجعية. يقسّم خيار «عند الإشارات المرجعية» الملف عند كل إشارة رئيسية، ويمكنك إضافة تقسيمات أو إزالتها بعد ذلك.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يجري التقسيم على جهازك، ويستمر حتى بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'تُحذف الروابط والإشارات التي تؤدي إلى صفحة صارت في ملف آخر، وتبقى التعليقات وحقول النماذج مع صفحاتها.',
        'عند اختيار صفحات كل ملف، يضيف النقر مع Shift كل الصفحات بين نقرتين، ويبدأ النقر مع Ctrl (أو Cmd على ماك) ملفًا جديدًا.',
        'الصفحة التي يتجاوز حجمها وحدها الحد تأخذ ملفًا مستقلًا. اضغط ملف PDF أولًا إن كان ذلك كبيرًا.',
        'إذا كان الملف محميًا بكلمة مرور، تبقى الكلمة نفسها على كل ملف جديد.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
      ],
    },
  },
  name: { en: 'Split PDF', ar: 'تقسيم الملف' },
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
