import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { PageContent, Question, ToolContent } from './types.ts';

const faq: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'Should I choose JPG or PNG?',
      answer:
        'JPG makes small files and suits photos and scans. PNG keeps every pixel exactly, so text and drawings have clean edges, but the files are larger.',
    },
    {
      question: 'Which resolution do I need?',
      answer:
        '72 DPI is enough for a quick look on a screen. 150 DPI is sharp on most screens. 300 DPI is for printing, and makes the largest files.',
    },
    {
      question: 'Do I get one file or several?',
      answer:
        'One picture for each page. With more than one page, you can download each picture, or all of them together as a ZIP file.',
    },
    {
      question: 'Does this take the photos out of my PDF?',
      answer:
        'No. It makes a picture of each whole page, as you see it. It does not pull out the separate photos that a page contains.',
    },
    {
      question: 'Why does it say the pages are too large?',
      answer:
        'Posters and plans can be so large that a picture of them at a high resolution does not fit in the memory of a browser. Choose a lower resolution and try again.',
    },
    {
      question: 'Is my file uploaded?',
      answer:
        'No. The pictures are made in your browser, on your device. Your file is never sent to a server.',
    },
  ],
  ar: [
    {
      question: 'هل أختار JPG أم PNG؟',
      answer:
        'ينتج JPG ملفات صغيرة ويناسب الصور والمستندات الممسوحة. أما PNG فيحفظ كل بكسل بدقة، فتبقى حواف النصوص والرسوم واضحة، لكن ملفاته أكبر.',
    },
    {
      question: 'ما الدقة التي أحتاجها؟',
      answer:
        'تكفي 72 نقطة في البوصة لنظرة سريعة على الشاشة، و150 واضحة على معظم الشاشات، و300 للطباعة وتنتج أكبر الملفات.',
    },
    {
      question: 'هل أحصل على ملف واحد أم عدة ملفات؟',
      answer:
        'صورة لكل صفحة. وعندما تكون الصفحات أكثر من واحدة، يمكنك تنزيل كل صورة وحدها أو تنزيلها كلها معًا في ملف ZIP.',
    },
    {
      question: 'هل تستخرج هذه الأداة الصور الموجودة داخل ملف PDF؟',
      answer:
        'لا. تصنع الأداة صورة لكل صفحة كاملة كما تراها، ولا تستخرج الصور المنفصلة الموجودة في الصفحة.',
    },
    {
      question: 'لماذا تظهر رسالة بأن الملفات كبيرة جدًا؟',
      answer:
        'قد تكون الملصقات والمخططات كبيرة إلى حدّ لا تتسع معه ذاكرة المتصفح لصورتها بدقة عالية. اختر دقة أقل وحاول من جديد.',
    },
    {
      question: 'هل يُرفع ملفي؟',
      answer: 'لا. تُصنع الصور داخل متصفحك وعلى جهازك، ولا يُرسل ملفك إلى أي خادم أبدًا.',
    },
  ],
};

const howTo: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'Choose your PDF file, or drop it on the tool.',
    'Choose the pages you want, or leave them all.',
    'Choose the format and the resolution.',
    'Select “Make the pictures”, then download them.',
  ],
  ar: [
    'اختر ملف PDF، أو أفلِته فوق الأداة.',
    'اختر الصفحات التي تريدها، أو اتركها كلها.',
    'اختر الصيغة والدقة.',
    'اضغط «أنشئ الصور»، ثم نزّلها.',
  ],
};

const variant = (
  format: string,
  own: Readonly<Record<Locale, OwnText>>,
  en: string,
  ar: string,
): Readonly<Record<Locale, PageContent>> => ({
  en: {
    title: `PDF to ${format} converter free online - no sign-up`,
    description: `Convert PDF to ${format} in high quality: a picture of every page, or only of the pages you choose. Free, no sign-up, and your file is never uploaded.`,
    h1: `Convert PDF to ${format}`,
    intro: `Get a ${format} picture of each page of your PDF. ${en} It all happens in your browser.`,
    howTo: howTo.en,
    ...own.en,
  },
  ar: {
    title: `تحويل PDF إلى ${format} مجانًا أونلاين - بجودة عالية`,
    description: `أداة مجانية تتيح لك تحويل PDF إلى ${format} بجودة عالية: صورة لكل صفحة، أو للصفحات التي تختارها فقط. من دون حساب، ولا يُرفع ملفك أبدًا.`,
    h1: `تحويل PDF إلى ${format}`,
    intro: `احصل على صورة ${format} لكل صفحة من ملف PDF. ${ar} يتم كل ذلك داخل متصفحك.`,
    howTo: howTo.ar,
    ...own.ar,
  },
});

export const pdfToImages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'PDF to image converter free - PDF to JPG or PNG',
      description:
        'Use this PDF to image converter to turn pages into JPG or PNG pictures in high quality, at up to 300 DPI. Free, and your file is never uploaded.',
      h1: 'Convert a PDF to images',
      intro:
        'Turn a PDF into images in high quality: a picture of every page, or only of the pages you choose, as JPG or PNG. It all happens in your browser.',
      howTo: howTo.en,
      faq: faq.en,
    },
    ar: {
      title: 'تحويل PDF إلى صورة JPG أو PNG بجودة عالية مجانًا',
      description:
        'أداة مجانية تتيح لك تحويل PDF إلى صورة JPG أو PNG بجودة عالية تصل إلى 300 نقطة في البوصة، لكل الصفحات أو لبعضها. من دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تحويل PDF إلى صور',
      intro:
        'يمكنك تحويل PDF إلى صور بصيغة JPG أو PNG: صورة لكل صفحة، أو للصفحات التي تختارها فقط. يتم كل ذلك داخل متصفحك.',
      howTo: howTo.ar,
      faq: faq.ar,
    },
  },
  summary: {
    en: 'Turn the pages of a PDF into JPG or PNG pictures.',
    ar: 'حوّل صفحات ملف PDF إلى صور JPG أو PNG.',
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
      start: 'Make the pictures',
      working: 'Making a picture of each page…',
      done: 'Your pictures are ready.',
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
          choices: { '72': '72 DPI', '150': '150 DPI', '300': '300 DPI' },
          hints: {
            '72': 'For a quick look on a screen.',
            '150': 'Sharp on most screens.',
            '300': 'For printing.',
          },
        },
      },
    },
    ar: {
      start: 'أنشئ الصور',
      working: 'جارٍ إنشاء صورة لكل صفحة…',
      done: 'صورك جاهزة.',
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
      'PNG keeps text and drawings perfectly clean.',
      'تحافظ صيغة PNG على وضوح النصوص والرسوم تمامًا.',
    ),
  },
};
