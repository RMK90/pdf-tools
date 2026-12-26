import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { PageContent, ToolContent } from './types.ts';

const howTo: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'Click the pages you want, or keep them all.',
    'Pick a resolution.',
    'Click Convert to images and download.',
  ],
  ar: ['اختر الصفحات التي تريدها، أو اتركها كلها.', 'اختر الدقة.', 'اضغط «حوّل إلى صور» ثم نزّلها.'],
};

const variant = (
  format: string,
  own: Readonly<Record<Locale, OwnText>>,
  en: string,
  ar: string,
): Readonly<Record<Locale, PageContent>> => ({
  en: {
    title: `PDF to ${format} converter free online - no sign-up`,
    h1: `Convert PDF to ${format}`,
    intro: `Turn each page of your PDF into a ${format} image. ${en} Nothing is uploaded.`,
    howTo: howTo.en,
    ...own.en,
  },
  ar: {
    title: `تحويل PDF إلى ${format} مجانًا أونلاين - بجودة عالية`,
    h1: `تحويل PDF إلى ${format}`,
    intro: `حوّل كل صفحة من ملف PDF إلى صورة ${format}. ${ar} لا يُرفع ملفك.`,
    howTo: howTo.ar,
    ...own.ar,
  },
});

export const pdfToImages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'PDF to image converter free - PDF to JPG or PNG',
      description:
        'Convert PDF pages to JPG or PNG images in high quality, up to 300 dpi. Pick all pages or only some. Free, no sign-up, nothing uploaded.',
      h1: 'Convert a PDF to images',
      intro:
        'Convert a PDF to images in high quality: every page, or only the ones you pick, as JPG or PNG. Nothing is uploaded.',
      howTo: [
        'Pick the pages, or keep them all.',
        'Choose JPG or PNG and a resolution.',
        'Click Convert to images and download.',
      ],
      faq: [
        {
          question: 'Should I choose JPG or PNG?',
          answer:
            'JPG for photos and scans: the files are small. PNG for text and drawings: edges stay crisp, but the files are larger.',
        },
        {
          question: 'Which resolution do I need?',
          answer:
            '150 dpi is sharp on most screens. Use 300 dpi for printing, and 72 dpi for a quick look.',
        },
        {
          question: 'Can I get the photos out of a PDF this way?',
          answer: 'No. You get an image of each whole page, not the separate photos on it.',
        },
        { question: 'Is my file uploaded?', answer: 'No. The images are made on your device.' },
      ],
      goodToKnow: [
        'You get one image per page. With more than one, download them separately or as a ZIP.',
        "Very large pages, such as posters, may not fit in the browser's memory at 300 dpi. A lower resolution helps.",
        'You see how many pixels a page will have before you convert.',
        "Text in an image can't be selected or searched, and links no longer work. Keep the PDF.",
        'Pages always get a white background, also in PNG.',
        'Form answers and comments on a page show in its image.',
        'Images are named after your file and numbered by page.',
      ],
    },
    ar: {
      title: 'تحويل PDF إلى صورة JPG أو PNG بجودة عالية مجانًا',
      description:
        'حوّل صفحات PDF إلى صور JPG أو PNG بجودة عالية تصل إلى 300 نقطة في البوصة، كلها أو بعضها. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تحويل PDF إلى صور',
      intro:
        'يمكنك تحويل PDF إلى صور بصيغة JPG أو PNG: صورة لكل صفحة، أو للصفحات التي تختارها فقط. لا يُرفع ملفك.',
      howTo: [
        'اختر الصفحات، أو اتركها كلها.',
        'اختر JPG أو PNG والدقة.',
        'اضغط «حوّل إلى صور» ثم نزّلها.',
      ],
      faq: [
        {
          question: 'هل أختار JPG أم PNG؟',
          answer:
            'JPG للصور والصفحات الممسوحة ضوئيًا، وملفاتها صغيرة. وPNG للنصوص والرسوم، فحوافها أوضح لكن ملفاتها أكبر.',
        },
        {
          question: 'ما الدقة المناسبة؟',
          answer: '150 نقطة في البوصة واضحة على معظم الشاشات. اختر 300 للطباعة، و72 لنظرة سريعة.',
        },
        {
          question: 'هل أحصل بهذا على الصور الموجودة داخل الملف؟',
          answer: 'لا. تحصل على صورة لكل صفحة كاملة، لا على الصور المنفصلة التي فيها.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. تُنشأ الصور على جهازك.' },
      ],
      goodToKnow: [
        'تحصل على صورة لكل صفحة. وإذا كانت أكثر من واحدة، نزّلها منفصلة أو في ملف ZIP.',
        'قد لا تتسع ذاكرة المتصفح للصفحات الكبيرة جدًا، كالملصقات، بدقة 300. اختر دقة أقل.',
        'ترى عدد بكسلات الصفحة قبل التحويل.',
        'لا يمكن تحديد النص في الصورة أو البحث فيه، ولا تعمل الروابط، فاحتفظ بملف PDF.',
        'خلفية الصفحات بيضاء دائمًا، حتى في PNG.',
        'تظهر في الصورة إجابات النموذج والتعليقات الموجودة على الصفحة.',
        'تحمل كل صورة اسم ملفك ورقم صفحتها، فيسهل ترتيب الصور.',
      ],
    },
  },
  summary: {
    en: 'Save PDF pages as JPG or PNG images.',
    ar: 'احفظ صفحات PDF صورًا بصيغة JPG أو PNG.',
  },
  keywords: {
    en: [
      'pdf to jpg',
      'jpeg',
      'png',
      'photo',
      'picture',
      'convert',
      'export',
      'pdf to images',
      'high quality',
    ],
    ar: ['صورة', 'إلى صور', 'jpg', 'jpeg', 'png', 'تحويل', 'تصدير', 'تحويل pdf إلى صور'],
  },
  labels: {
    en: {
      start: 'Convert to images',
      working: 'Converting…',
      done: 'Your images are ready',
      options: {
        format: {
          label: 'Format',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'Small files. Good for photos and scans.',
            png: 'Exact, with larger files.',
          },
        },
        dpi: {
          label: 'Resolution',
          choices: { '72': '72 dpi', '150': '150 dpi', '300': '300 dpi' },
          hints: {
            '72': 'For a quick look on a screen.',
            '150': 'Sharp on most screens.',
            '300': 'For printing.',
          },
        },
      },
    },
    ar: {
      start: 'حوّل إلى صور',
      working: 'جارٍ التحويل…',
      done: 'صورك جاهزة',
      options: {
        format: {
          label: 'الصيغة',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'ملفات صغيرة. مناسبة للصور والمستندات الممسوحة.',
            png: 'مطابقة تمامًا، وملفاتها أكبر.',
          },
        },
        dpi: {
          label: 'الدقة',
          choices: {
            '72': '72 نقطة في البوصة',
            '150': '150 نقطة في البوصة',
            '300': '300 نقطة في البوصة',
          },
          hints: {
            '72': 'لنظرة سريعة على الشاشة.',
            '150': 'واضحة على معظم الشاشات.',
            '300': 'للطباعة.',
          },
        },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      pdfToPicturesFacts.jpg,
      'JPG files are small and open everywhere.',
      'ملفات JPG صغيرة وتُفتح في كل مكان.',
    ),
    png: variant(
      'PNG',
      pdfToPicturesFacts.png,
      'PNG keeps text and drawings perfectly sharp.',
      'تحافظ صيغة PNG على وضوح النصوص والرسوم تمامًا.',
    ),
  },
};
