import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const rotate: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Rotate PDF pages online free and save them',
      description:
        'Rotate PDF pages 90°, 180° or 270°, one page or the whole file, and save them for good. Free, no sign-up, and nothing is uploaded.',
      h1: 'Rotate PDF pages',
      intro:
        "Rotate a PDF and save it the right way up, one page or all of them. Quality doesn't change, and nothing is uploaded.",
      howTo: [
        'Click the rotate button on a page. To rotate several, select them first.',
        'Click Save changes and download.',
      ],
      faq: [
        {
          question: 'Is the rotation saved in the file?',
          answer:
            'Yes. The PDF you download opens the right way up everywhere. Rotating a page in a viewer often changes only your own screen.',
        },
        {
          question: 'Does rotating reduce the quality?',
          answer:
            'No. Only the direction of the page is changed, so text and images stay exactly as they were.',
        },
        {
          question: 'Can I straighten a crooked scan?',
          answer:
            "No. Pages rotate 90° at a time, so a page that's a few degrees off stays that way.",
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The pages are rotated on your device, and it works offline once the file is open.',
        },
      ],
      goodToKnow: [
        'With no page selected, “Rotate left” and “Rotate right” rotate the whole file.',
        'You can type pages too, such as 2, 4, 6-9.',
        "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
        'Is a page upside down? Click its rotate button twice.',
        'Pages keep their size, so a rotated PDF prints on the same paper.',
      ],
    },
    ar: {
      title: 'تدوير صفحات PDF وحفظها مجانًا - تدوير ملف PDF',
      description:
        'دوّر صفحات PDF بزاوية 90° أو 180° أو 270° واحفظها بالاتجاه الصحيح، صفحة واحدة أو الملف كله. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تدوير صفحات PDF',
      intro:
        'يمكنك تدوير ملف PDF وحفظه بالاتجاه الصحيح، صفحة واحدة أو كل الصفحات. لا تتغير الجودة، ولا يُرفع ملفك.',
      howTo: [
        'اضغط زر التدوير على الصفحة. ولتدوير عدة صفحات، حدّدها أولًا.',
        'اضغط «احفظ التغييرات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يُحفظ التدوير في الملف؟',
          answer:
            'نعم. يُفتح الملف الذي تنزّله بالاتجاه الصحيح في كل مكان. أما التدوير في برنامج العرض فكثيرًا ما يغيّر ما تراه على شاشتك فقط.',
        },
        {
          question: 'هل يقلل التدوير الجودة؟',
          answer: 'لا. يتغير اتجاه الصفحة فقط، ويبقى النص والصور كما كانت تمامًا.',
        },
        {
          question: 'هل يمكن تعديل صفحة مُسحت مائلة؟',
          answer: 'لا. تدور الصفحات 90° في كل مرة، فالصفحة المائلة بضع درجات تبقى مائلة.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يجري التدوير على جهازك، ويستمر العمل بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'إذا لم تحدّد أي صفحة، يدوّر الزران «يسارًا» و«يمينًا» الملف كله.',
        'يمكنك كتابة أرقام الصفحات أيضًا، مثل 2، 4، 6-9.',
        'إذا كان الملف محميًا بكلمة مرور، يبقى الملف الجديد محميًا بها. ولا تنتقل قيود الطباعة أو النسخ.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
        'الصفحة مقلوبة رأسًا على عقب؟ انقر زر تدويرها مرتين.',
        'تحتفظ الصفحات بمقاسها، فيُطبع الملف على الورق نفسه.',
      ],
    },
  },
  summary: {
    en: 'Rotate one page or the whole PDF, and save it.',
    ar: 'دوّر صفحة واحدة أو الملف كله واحفظه.',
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
    en: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'احفظ التغييرات', working: 'جارٍ الحفظ…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
