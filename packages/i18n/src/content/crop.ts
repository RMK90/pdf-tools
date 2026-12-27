import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const crop: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Crop PDF online free - trim PDF page margins',
      description:
        'Crop PDF pages with a box, exact margins or automatic trimming. Cropped parts are hidden, not deleted. Free, and nothing is uploaded.',
      h1: 'Crop a PDF',
      intro:
        'Crop PDF pages to the part you need: draw a box, or trim each page to its content. The rest is hidden, not deleted from the file.',
      howTo: [
        'Draw a box around the part to keep, or choose “Trim to content”.',
        'Give a page its own box with “This page only”.',
        'Click Crop PDF and download.',
      ],
      faq: [
        {
          question: 'Is the cropped part deleted?',
          answer:
            "No, it's hidden and still in the file. Anyone with a PDF editor can bring it back, so don't use cropping for private details.",
        },
        {
          question: 'How do I remove the hidden part for good?',
          answer:
            "Convert the cropped PDF to images, then make a new PDF from them. Its text can't be selected any more.",
          next: { text: 'To take private details out of the file itself, use:', tool: 'redact' },
        },
        {
          question: "Why isn't my scan trimmed?",
          answer:
            'Dark edges and specks count as content. Draw a box or enter exact margins instead.',
        },
        {
          question: 'How do I take pages out of a PDF?',
          answer:
            'Use “Extract pages from a PDF”. Cropping only changes how much of each page you see.',
        },
        { question: 'Is my file uploaded?', answer: "No. It's cropped on your device." },
      ],
      goodToKnow: [
        'The box scales with the page, so one box fits pages of different sizes. Exact margins are the same on every page.',
        'Trimming gives each page its own size. Empty pages stay as they are.',
      ],
    },
    ar: {
      title: 'قص هوامش ملف PDF مجانًا - اقتصاص صفحات PDF',
      description:
        'قص هوامش ملف PDF برسم مربع أو بهوامش دقيقة أو تلقائيًا حسب المحتوى. الأجزاء المقصوصة مخفية وليست محذوفة. مجانًا، ولا يُرفع ملفك.',
      h1: 'قص هوامش PDF',
      intro:
        'اقتصاص PDF يُظهر الجزء الذي تحتاجه من الصفحة: ارسم مربعًا، أو قص كل صفحة حسب محتواها. الباقي يختفي ولا يُحذف من الملف.',
      howTo: [
        'ارسم مربعًا حول الجزء الذي تريده، أو اختر «قص حسب المحتوى».',
        'لمربع خاص بصفحة، اختر «هذه الصفحة فقط».',
        'اضغط «قص الصفحات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يُحذف الجزء المقصوص؟',
          answer:
            'لا، يختفي ويبقى في الملف، ويستطيع من لديه برنامج تحرير PDF إظهاره. لا تستخدم القص لإخفاء معلومات خاصة.',
        },
        {
          question: 'كيف أزيل الجزء المخفي نهائيًا؟',
          answer:
            'حوّل الملف المقصوص إلى صور، ثم أنشئ منها ملف PDF جديدًا. لن يعود النص فيه قابلًا للتحديد.',
          next: { text: 'لحذف معلومات خاصة من الملف نفسه، استخدم:', tool: 'redact' },
        },
        {
          question: 'لماذا لا تُقص الصفحة الممسوحة ضوئيًا؟',
          answer:
            'الحواف الرمادية والبقع تُعد من المحتوى. ارسم مربعًا أو اكتب هوامش دقيقة بدلًا من ذلك.',
        },
        {
          question: 'كيف يمكنني قص صفحات من ملف PDF؟',
          answer: 'استخدم «استخراج صفحات من ملف PDF». فالقص هنا يغيّر الجزء الظاهر من كل صفحة فقط.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يجري القص على جهازك.' },
      ],
      goodToKnow: [
        'يتغير المربع بنسبة مقاس الصفحة، فيناسب صفحات مختلفة المقاس. أما الهوامش الدقيقة فهي نفسها في كل الصفحات.',
        'القص حسب المحتوى يعطي كل صفحة مقاسها، وتبقى الصفحات الفارغة كما هي.',
      ],
    },
  },
  name: { en: 'Crop pages', ar: 'قص الصفحات' },
  summary: {
    en: 'Cut margins, or trim pages to their content.',
    ar: 'قص الهوامش، أو قص الصفحات حسب محتواها.',
  },
  keywords: {
    en: ['trim', 'cut margins', 'white space', 'borders', 'resize page', 'crop pdf pages'],
    ar: ['اقتصاص', 'هوامش', 'حواف', 'بياض', 'تقليم', 'اقتصاص pdf'],
  },
  labels: {
    en: {
      start: 'Crop PDF',
      working: 'Cropping…',
      done: 'Your PDF is ready. The cropped parts are hidden, not deleted.',
      options: {
        top: { label: 'Top in mm' },
        right: { label: 'Right in mm' },
        bottom: { label: 'Bottom in mm' },
        left: { label: 'Left in mm' },
        space: { label: 'Space around the content in mm' },
      },
    },
    ar: {
      start: 'قص الصفحات',
      working: 'جارٍ القص…',
      done: 'ملفك جاهز. الأجزاء المقصوصة مخفية وليست محذوفة.',
      options: {
        top: { label: 'أعلى (مم)' },
        right: { label: 'يمين (مم)' },
        bottom: { label: 'أسفل (مم)' },
        left: { label: 'يسار (مم)' },
        space: { label: 'المسافة حول المحتوى (مم)' },
      },
    },
  },
  variants: {},
};
