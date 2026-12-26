import type { Locale } from '../locales.ts';
import { convertImagePages } from './convert-image-pages.ts';
import type { ToolContent } from './types.ts';

export const convertImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Image converter free online - JPG, PNG, WebP and more',
      description:
        'Free image converter for JPG, PNG, WebP, GIF and BMP. Pick a format, add as many pictures as you like, and keep them on your device the whole time.',
      h1: 'Convert an image',
      intro:
        'Turn pictures into JPG, PNG or WebP, one or a whole batch. Your browser does the work, so nothing is sent anywhere.',
      howTo: [
        'Add one or more pictures. They may be of different kinds.',
        'Choose the format you need.',
        'Select “Convert”.',
        'Download the picture. Several come together in a ZIP file, or one by one.',
      ],
      faq: [
        {
          question: 'Which formats can the converter read?',
          answer:
            'JPG (also with the endings .jpeg and .jfif), PNG, WebP, GIF and BMP. AVIF and HEIC work only where the browser itself can show them. If yours cannot, the tool says so next to the picture.',
        },
        {
          question: 'Which format should I choose?',
          answer:
            'JPG for photos: small, and accepted everywhere. PNG for screenshots, drawings and logos: exact, with see-through parts. WebP for your own website: usually the smallest, but not every program opens it.',
        },
        {
          question: 'Does converting to PNG remove the background?',
          answer:
            'No. A PNG can have see-through parts, but the converter does not make any. What was see-through before stays so in PNG and WebP, and becomes white in JPG.',
        },
        {
          question: 'Do my pictures lose quality?',
          answer:
            'Not in PNG, which keeps every pixel. JPG and WebP are written at a high quality, where you should not see a difference. A picture that has the chosen format already is handed over untouched.',
        },
        {
          question: 'Is the place where a photo was taken still in the new file?',
          answer:
            'No, a converted picture holds nothing but the picture. The exception is one that already had the chosen format: it stays as it was, with everything stored in it.',
        },
        {
          question: 'Why does my browser refuse to write WebP?',
          answer:
            'Some browsers can show WebP but not write it. The tool checks every result, and tells you instead of handing over a file of another kind.',
        },
      ],
    },
    ar: {
      title: 'تحويل صيغة الصورة إلى JPG أو PNG مجانًا أونلاين',
      description:
        'حوّل صيغة الصورة بين JPG وPNG وWebP، أو من GIF وBMP إليها. اختر الصيغة وأضف ما تشاء من الصور، وتبقى على جهازك طوال الوقت. مجانًا ومن دون حساب.',
      h1: 'تحويل صيغة الصورة',
      intro:
        'حوّل الصور إلى JPG أو PNG أو WebP، صورة واحدة أو مجموعة كاملة. يجري التحويل داخل متصفحك، فلا يُرسل شيء إلى أي مكان.',
      howTo: [
        'أضف صورة أو أكثر، ويمكن أن تكون من أنواع مختلفة.',
        'اختر الصيغة التي تحتاجها.',
        'اضغط «حوّل».',
        'نزّل الصورة. وتأتي الصور المتعددة معًا في ملف ZIP، أو واحدةً تلو الأخرى.',
      ],
      faq: [
        {
          question: 'ما الصيغ التي تقرؤها الأداة؟',
          answer:
            'JPG (وبالامتدادين ‎.jpeg و‎.jfif أيضًا) وPNG وWebP وGIF وBMP. أما AVIF وHEIC فتعملان فقط حيث يستطيع المتصفح نفسه عرضهما. وإن لم يستطع متصفحك ذلك، تخبرك الأداة بجانب الصورة.',
        },
        {
          question: 'أي صيغة أختار؟',
          answer:
            'JPG للصور الفوتوغرافية: صغيرة ومقبولة في كل مكان. PNG للقطات الشاشة والرسوم والشعارات: دقيقة وفيها أجزاء شفافة. WebP لموقعك: هي الأصغر عادةً، لكن لا تفتحها كل البرامج.',
        },
        {
          question: 'هل يزيل التحويل إلى PNG خلفية الصورة؟',
          answer:
            'لا. يمكن أن تحتوي صورة PNG على أجزاء شفافة، لكن الأداة لا تصنعها. وما كان شفافًا من قبل يبقى شفافًا في PNG وWebP، ويصبح أبيض في JPG.',
        },
        {
          question: 'هل تفقد الصور جودتها عند تغيير الصيغة؟',
          answer:
            'ليس في PNG، فهي تحتفظ بكل بكسل. وتحفظ الأداة JPG وWebP بجودة عالية لا يُفترض أن تلاحظ معها فرقًا. أما الصورة التي هي بالصيغة المختارة أصلًا فتحصل عليها كما هي.',
        },
        {
          question: 'هل يبقى مكان التقاط الصورة في الملف الجديد؟',
          answer:
            'لا، لا تحمل الصورة المحوّلة إلا الصورة نفسها. والاستثناء صورة كانت بالصيغة المختارة أصلًا: تبقى كما كانت بكل ما هو محفوظ فيها.',
        },
        {
          question: 'لماذا يرفض متصفحي الحفظ بصيغة WebP؟',
          answer:
            'تستطيع بعض المتصفحات عرض WebP ولا تستطيع حفظها. تتحقق الأداة من كل نتيجة، وتخبرك بذلك بدل أن تعطيك ملفًا من نوع آخر.',
        },
      ],
    },
  },
  summary: {
    en: 'Turn pictures into JPG, PNG or WebP, many at once.',
    ar: 'حوّل الصور إلى JPG أو PNG أو WebP، عدة صور معًا.',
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
      start: 'Convert',
      working: 'Converting your pictures…',
      done: 'Your pictures are ready.',
      options: {
        format: {
          label: 'New format',
          choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
          hints: {
            jpg: 'Small, for photos. See-through parts become white.',
            png: 'Exact, for drawings and screenshots. Does not remove a background.',
            webp: 'Usually the smallest. Not every program opens it.',
          },
        },
      },
    },
    ar: {
      start: 'حوّل',
      working: 'جارٍ تحويل صورك…',
      done: 'صورك جاهزة.',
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
