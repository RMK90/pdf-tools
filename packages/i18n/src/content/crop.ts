import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const crop: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Crop PDF online free - trim PDF page margins',
      description:
        'Crop PDF pages by drawing a box, entering the margins or trimming to the content. What is cut is hidden and stays in the file. Nothing is uploaded.',
      h1: 'Crop a PDF',
      intro:
        'Crop PDF pages to show only a part of them: draw a box, enter the margins, or let the tool trim each page to its content. Cropping hides what is outside the box. It does not delete it from the file.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose the pages, or leave them all unchosen for every page.',
        'Draw a box on the page, enter the margins, or trim to the content.',
        'Select “Crop the pages”, then download the file.',
      ],
      faq: [
        {
          question: 'Is what I crop away deleted?',
          answer:
            'No. It is hidden, and it stays in the file. Anyone with a PDF editor can bring it back. Do not use cropping to remove private information.',
        },
        {
          question: 'How do I remove the hidden part for good?',
          answer:
            'Crop the file, turn its pages into pictures with the tool for PDF to images, and make a new PDF from the pictures. The text can then no longer be selected.',
        },
        {
          question: 'What does “trim to the content” do?',
          answer:
            'It looks for the first thing that is not white on each side of a page, and keeps the space that you choose around it. Each page gets its own size. Empty pages stay as they are.',
        },
        {
          question: 'Why is a scanned page not trimmed?',
          answer:
            'Scans often have grey edges or specks, which count as content. Draw a box or enter the margins instead.',
        },
        {
          question: 'What happens on pages of different sizes?',
          answer: 'The same margins are taken off the edges of each page.',
        },
        {
          question: 'How do I take pages out of a PDF?',
          answer:
            'Use the tool “Extract pages from a PDF”. It saves the pages you choose as a new file. Cropping only changes how much of each page is shown.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The pages are cropped in your browser, on your device, and the file is never sent to a server.',
        },
      ],
    },
    ar: {
      title: 'قص هوامش ملف PDF مجانًا - اقتصاص صفحات PDF',
      description:
        'أداة مجانية تتيح لك قص هوامش ملف PDF برسم مستطيل أو بإدخال المليمترات أو حسب المحتوى. يُخفي الاقتصاص الأجزاء ولا يحذفها، ولا يُرفع ملفك أبدًا.',
      h1: 'قص هوامش PDF',
      intro:
        'عند اقتصاص PDF يظهر جزء فقط من الصفحات: ارسم مستطيلًا أو أدخل الهوامش أو دع الأداة تقص كل صفحة حسب محتواها. القص يخفي ما هو خارج المستطيل ولا يحذفه من الملف.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر الصفحات، أو اتركها من دون اختيار ليشمل القص كل الصفحات.',
        'ارسم مستطيلًا على الصفحة أو أدخل الهوامش أو اختر القص حسب المحتوى.',
        'اضغط «قص الصفحات»، ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يُحذف ما أقصّه؟',
          answer:
            'لا. يُخفى فقط ويبقى داخل الملف، ويستطيع من لديه محرّر PDF إظهاره من جديد. لا تستخدم القص لإزالة معلومات خاصة.',
        },
        {
          question: 'كيف أزيل الجزء المخفي نهائيًا؟',
          answer:
            'قص الملف، ثم حوّل صفحاته إلى صور بأداة تحويل PDF إلى صور، ثم أنشئ ملف PDF جديدًا من الصور. ولن يمكن بعد ذلك تحديد النص.',
        },
        {
          question: 'ماذا يفعل القص حسب المحتوى؟',
          answer:
            'يبحث عن أول شيء غير أبيض من كل جهة في الصفحة، ويُبقي حوله المسافة التي تختارها. تحصل كل صفحة على مقاسها الخاص، وتبقى الصفحات الفارغة كما هي.',
        },
        {
          question: 'لماذا لا تُقص الصفحة الممسوحة ضوئيًا؟',
          answer:
            'كثيرًا ما تكون في الصفحات الممسوحة حواف رمادية أو نقاط تُحسب من المحتوى. ارسم مستطيلًا أو أدخل الهوامش بدلًا من ذلك.',
        },
        {
          question: 'ماذا يحدث إذا اختلفت مقاسات الصفحات؟',
          answer: 'تُقص الهوامش نفسها من حواف كل صفحة.',
        },
        {
          question: 'كيف يمكنني قص صفحات من ملف PDF؟',
          answer:
            'لقص صفحات كاملة وحفظها في ملف جديد، استخدم أداة «استخراج صفحات من PDF». أما هذه الأداة فتغيّر الجزء الظاهر من كل صفحة فقط.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. تُقص الصفحات داخل متصفحك وعلى جهازك، ولا يُرسل الملف إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Cut margins, or trim each page to its content.',
    ar: 'قص الهوامش، أو قص كل صفحة حسب محتواها.',
  },
  keywords: {
    en: ['trim', 'cut margins', 'white space', 'borders', 'resize page', 'crop pdf pages'],
    ar: ['اقتصاص', 'هوامش', 'حواف', 'بياض', 'تقليم', 'اقتصاص pdf'],
  },
  labels: {
    en: {
      start: 'Crop the pages',
      working: 'Cropping the pages…',
      done: 'Your cropped file is ready. What was cut is hidden, not deleted.',
      options: {
        how: {
          label: 'How to crop',
          choices: {
            margins: 'By a box or margins',
            trim: 'Trim to the content',
          },
        },
        top: {
          label: 'Top, in millimetres',
        },
        right: {
          label: 'Right, in millimetres',
        },
        bottom: {
          label: 'Bottom, in millimetres',
        },
        left: {
          label: 'Left, in millimetres',
        },
        space: {
          label: 'Space around the content, in millimetres',
        },
      },
    },
    ar: {
      start: 'قص الصفحات',
      working: 'جارٍ قص الصفحات…',
      done: 'ملفك المقصوص جاهز. ما قُصّ مخفي وليس محذوفًا.',
      options: {
        how: {
          label: 'طريقة القص',
          choices: {
            margins: 'بمستطيل أو هوامش',
            trim: 'حسب المحتوى',
          },
        },
        top: {
          label: 'من الأعلى، بالمليمتر',
        },
        right: {
          label: 'من اليمين، بالمليمتر',
        },
        bottom: {
          label: 'من الأسفل، بالمليمتر',
        },
        left: {
          label: 'من اليسار، بالمليمتر',
        },
        space: {
          label: 'المسافة حول المحتوى، بالمليمتر',
        },
      },
    },
  },
  variants: {},
};
