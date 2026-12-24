import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const rotate: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Rotate PDF pages online free and save them',
      description:
        'Rotate PDF pages by 90, 180 or 270 degrees, one page or the whole file, and save them without losing quality. Free, and your file is never uploaded.',
      h1: 'Rotate PDF pages',
      intro:
        'Rotate a PDF and save it the right way up: turn single pages or the whole file by a quarter, a half or three quarters. The pages are not redrawn, so nothing is lost. Everything happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Turn single pages with their button. Or select pages, or none for all of them, and turn them left or right.',
        'Select “Save the rotation”, then download the result.',
      ],
      faq: [
        {
          question: 'Is the rotation saved in the file?',
          answer:
            'Yes. The file you download keeps the new direction of its pages, wherever you open it. Your original stays as it is.',
        },
        {
          question: 'Does rotating lower the quality?',
          answer:
            'No. The file only records which way up each page is shown. Text stays text, and pictures are not touched.',
        },
        {
          question: 'How do I turn only some of the pages?',
          answer:
            'Use the button on a page to turn that one. For several, click them or type their numbers, such as “2, 4, 6-9”, and then select “Rotate left” or “Rotate right”.',
        },
        {
          question: 'Why does my viewer turn the page back again?',
          answer:
            'Turning a page in a viewer often changes only what you see on that screen. Here the direction is written into the file, so the next person sees it the right way up too.',
        },
        {
          question: 'Can I straighten a page that was scanned at an angle?',
          answer:
            'No. Pages turn by quarters only: 90, 180 or 270 degrees. A page that is a few degrees off stays that way.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'تدوير صفحات PDF وحفظها مجانًا - تدوير ملف PDF',
      description:
        'دوّر صفحات PDF بزاوية 90 أو 180 أو 270 درجة واحفظها من دون فقدان الجودة، صفحة واحدة أو الملف كله. مجانًا، ولا يُرفع ملفك أبدًا.',
      h1: 'تدوير صفحات PDF',
      intro:
        'يمكنك تدوير PDF كاملًا أو صفحات مفردة منه ربع دورة أو نصف دورة أو ثلاثة أرباعها، ثم حفظه. لا يُعاد رسم الصفحات، فلا يضيع شيء. تعمل الأداة داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'دوّر الصفحات المفردة بزرّها، أو حدّد صفحات، أو لا تحدّد شيئًا لتشملها كلها، ثم دوّرها يمينًا أو يسارًا.',
        'اضغط «احفظ التدوير»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'هل يُحفظ التدوير في الملف؟',
          answer:
            'نعم. يحتفظ الملف الذي تنزّله بالاتجاه الجديد لصفحاته أينما فتحته. ويبقى ملفك الأصلي كما هو.',
        },
        {
          question: 'هل يقلل التدوير من الجودة؟',
          answer: 'لا. يسجّل الملف فقط الاتجاه الذي تُعرض به كل صفحة. يبقى النص نصًا، ولا تُمسّ الصور.',
        },
        {
          question: 'كيف أدوّر بعض الصفحات فقط؟',
          answer:
            'استخدم الزر الموجود على الصفحة لتدويرها وحدها. ولتدوير عدة صفحات، انقرها أو اكتب أرقامها مثل «2، 4، 6-9»، ثم اضغط «تدوير لليسار» أو «تدوير لليمين».',
        },
        {
          question: 'لماذا تعود الصفحة إلى اتجاهها القديم في برنامج العرض؟',
          answer:
            'كثيرًا ما يغيّر التدوير في برنامج العرض ما تراه على شاشتك فقط. أما هنا فيُكتب الاتجاه داخل الملف، فيراه من يفتحه بعدك صحيحًا أيضًا.',
        },
        {
          question: 'هل يمكنني تعديل صفحة مُسحت مائلة؟',
          answer:
            'لا. تدور الصفحات بأرباع الدورة فقط: 90 أو 180 أو 270 درجة. والصفحة المائلة بضع درجات تبقى كما هي.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Turn some or all pages of a PDF the right way up.',
    ar: 'دوّر بعض صفحات ملف PDF أو كلها إلى الاتجاه الصحيح.',
  },
  keywords: {
    en: [
      'turn',
      'sideways',
      'upside down',
      'orientation',
      'landscape',
      'portrait',
      'rotate pdf and save',
    ],
    ar: ['لف', 'قلب', 'اتجاه', 'أفقي', 'عمودي', 'تدوير pdf', 'تدوير ملف pdf وحفظه'],
  },
  labels: {
    en: {
      start: 'Save the rotation',
      working: 'Rotating your pages…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ التدوير',
      working: 'جارٍ تدوير صفحاتك…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
