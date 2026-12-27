import type { Locale } from '../locales.ts';
import { convertImagePages } from './convert-image-pages.ts';
import type { ToolContent } from './types.ts';

export const convertImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Image converter free online - JPG, PNG, WebP and more',
      description:
        'Convert images to JPG, PNG or WebP, one or a whole batch. Reads GIF and BMP too. Free, no sign-up, and nothing is uploaded.',
      h1: 'Convert an image',
      intro:
        'Convert images to JPG, PNG or WebP, one at a time or many at once. It all happens in your browser, so nothing is uploaded.',
      howTo: [
        'Add images, in any mix of formats.',
        'Choose the new format.',
        'Click Convert images, then download each one or a ZIP.',
      ],
      faq: [
        {
          question: 'Which format should I choose?',
          answer:
            'JPG for photos: small, and accepted everywhere. PNG for screenshots and logos: exact, with transparency. WebP for websites: usually the smallest, but not every program opens it.',
        },
        {
          question: 'Do images lose quality?',
          answer:
            "Not in PNG. JPG and WebP are saved at high quality, where you shouldn't see a difference.",
        },
        {
          question: 'Does converting to PNG remove the background?',
          answer:
            'No. Transparent areas stay transparent in PNG and WebP and turn white in JPG, but no new ones are made.',
        },
        { question: 'Are my images uploaded?', answer: "No. They're converted on your device." },
      ],
      goodToKnow: [
        'Reads JPG, JPEG, JFIF, PNG, WebP, GIF and BMP. AVIF and HEIC work only in browsers that can show them.',
        'Location and camera details are removed. An image already in the chosen format is returned untouched, details included.',
        "Some browsers can't save WebP. You'll get a message, not a file in the wrong format.",
        'Need images in one document? Turn them into a PDF instead.',
      ],
    },
    ar: {
      title: 'تحويل صيغة الصورة إلى JPG أو PNG مجانًا أونلاين',
      description:
        'حوّل صيغة الصورة إلى JPG أو PNG أو WebP، صورة واحدة أو عدة صور معًا، ومن GIF وBMP أيضًا. مجانًا وبدون تسجيل، ولا تُرفع صورك أبدًا.',
      h1: 'تحويل صيغة الصورة',
      intro:
        'حوّل الصور إلى JPG أو PNG أو WebP، واحدة واحدة أو معًا. يجري التحويل داخل متصفحك، ولا تُرفع صورك.',
      howTo: [
        'أضف الصور، ولو اختلفت صيغها.',
        'اختر الصيغة الجديدة.',
        'اضغط «حوّل الصور»، ثم نزّلها منفصلة أو في ملف ZIP.',
      ],
      faq: [
        {
          question: 'أي صيغة أختار؟',
          answer:
            'JPG للصور الفوتوغرافية: صغيرة ومقبولة في كل مكان. وPNG للقطات الشاشة والشعارات: دقيقة وتدعم الشفافية. وWebP للمواقع: الأصغر عادةً، ولا تفتحها كل البرامج.',
        },
        {
          question: 'هل تفقد الصورة جودتها عند التحويل؟',
          answer: 'لا في PNG. أما JPG وWebP فتُحفظان بجودة عالية لا يُفترض أن تلاحظ معها فرقًا.',
        },
        {
          question: 'هل يزيل التحويل إلى PNG خلفية الصورة؟',
          answer:
            'لا. الأجزاء الشفافة تبقى شفافة في PNG وWebP وتصبح بيضاء في JPG، ولا تُضاف شفافية جديدة.',
        },
        { question: 'هل تُرفع صوري؟', answer: 'لا. يجري التحويل على جهازك.' },
      ],
      goodToKnow: [
        'تُقبل صيغ JPG وJPEG وJFIF وPNG وWebP وGIF وBMP. ولا تعمل AVIF وHEIC إلا في متصفح يعرضها.',
        'يُحذف مكان التصوير وبيانات الكاميرا. أما الصورة التي بالصيغة المطلوبة أصلًا فتعود كما هي ببياناتها.',
        'لا تستطيع بعض المتصفحات الحفظ بصيغة WebP. تظهر لك عندها رسالة، لا ملف بصيغة أخرى.',
        'تريد الصور في مستند واحد؟ حوّلها إلى PDF بدلًا من ذلك.',
      ],
    },
  },
  name: { en: 'Convert images', ar: 'تحويل صيغة الصور' },
  summary: {
    en: 'Change images to JPG, PNG or WebP, many at once.',
    ar: 'حوّل عدة صور معًا إلى JPG أو PNG أو WebP.',
  },
  keywords: {
    en: [
      'image converter',
      'jpg',
      'jpeg',
      'png',
      'webp',
      'jfif',
      'avif',
      'gif',
      'bmp',
      'photo format',
    ],
    ar: ['تحويل الصور', 'صيغة', 'امتداد', 'jpg', 'jpeg', 'png', 'webp', 'jfif', 'avif'],
  },
  labels: {
    en: {
      start: 'Convert images',
      working: 'Converting…',
      done: 'Your images are ready',
      options: {
        format: {
          label: 'New format',
          choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
          hints: {
            jpg: 'Small, for photos. Transparent areas turn white.',
            png: "Exact, for drawings and screenshots. Doesn't remove a background.",
            webp: 'Usually the smallest. Not every program opens it.',
          },
        },
      },
    },
    ar: {
      start: 'حوّل الصور',
      working: 'جارٍ التحويل…',
      done: 'صورك جاهزة',
      options: {
        format: {
          label: 'الصيغة الجديدة',
          choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
          hints: {
            jpg: 'صغيرة، للصور الفوتوغرافية. تصبح الأجزاء الشفافة بيضاء.',
            png: 'دقيقة، للرسوم ولقطات الشاشة. لا تزيل الخلفية.',
            webp: 'الأصغر عادةً. لا تفتحها كل البرامج.',
          },
        },
      },
    },
  },
  variants: convertImagePages,
};
