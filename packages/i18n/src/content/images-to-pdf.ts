import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { PageContent, Question, ToolContent } from './types.ts';

const faq: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'Which pictures can I use?',
      answer:
        'JPG, PNG, WebP, GIF and BMP. Of a moving GIF, the first picture is used. HEIC photos from an iPhone work in browsers that can show them, such as Safari. In other browsers they are marked as files the tool cannot read, so save them as JPG first.',
    },
    {
      question: 'Do my pictures lose quality?',
      answer:
        'JPG and PNG pictures keep every pixel. JPG photos go into the PDF as they are, without being saved again. WebP and HEIC photos have to be saved again, at a quality where you should not see a difference. Very large pictures of these two kinds can lose some resolution on a phone.',
    },
    {
      question: 'Will photos from my phone be the right way up?',
      answer:
        'Yes. Phones store how they were held, and the tool turns each photo to match. See-through parts of a picture stay see-through.',
    },
    {
      question: 'Is the place where I took a photo in the PDF?',
      answer:
        'No. Place, date, camera and other details stored in a photo are left out. What can be seen in the picture itself stays, of course.',
    },
    {
      question: 'Can I put several pictures on one page?',
      answer: 'No. Each picture gets a page of its own, in the order of the list.',
    },
    {
      question: 'Are my pictures uploaded?',
      answer:
        'No. The PDF is made in your browser, on your device. Your pictures are never sent to a server.',
    },
  ],
  ar: [
    {
      question: 'ما الصور التي يمكنني استخدامها؟',
      answer:
        'صور JPG وPNG وWebP وGIF وBMP. ومن صورة GIF المتحركة تُستخدم الصورة الأولى. أما صور HEIC من هواتف iPhone فتعمل في المتصفحات القادرة على عرضها، مثل Safari، وفي غيرها تظهر على أنها ملفات لا يمكن للأداة قراءتها، فاحفظها بصيغة JPG أولًا.',
    },
    {
      question: 'هل تفقد صوري جودتها؟',
      answer:
        'تحتفظ صور JPG وPNG بكل بكسل فيها، وتدخل صور JPG في ملف PDF كما هي من دون حفظها من جديد. أما صور WebP وHEIC فلا بد من حفظها من جديد، وبجودة لا يُفترض أن تلاحظ معها فرقًا. وقد تفقد الصور الكبيرة جدًا من هاتين الصيغتين بعض الدقة على الهاتف.',
    },
    {
      question: 'هل تظهر صور هاتفي في وضعها الصحيح؟',
      answer:
        'نعم. يحفظ الهاتف كيف كان ممسوكًا عند التصوير، وتدير الأداة كل صورة وفق ذلك. وتبقى الأجزاء الشفافة شفافة.',
    },
    {
      question: 'هل يحتوي ملف PDF على مكان التقاط الصورة؟',
      answer:
        'لا. يُستبعد المكان والتاريخ ونوع الكاميرا وغيرها من البيانات المحفوظة في الصورة. أما ما يظهر في الصورة نفسها فيبقى بالطبع.',
    },
    {
      question: 'هل يمكنني وضع عدة صور في صفحة واحدة؟',
      answer: 'لا. لكل صورة صفحة خاصة بها، حسب ترتيب القائمة.',
    },
    {
      question: 'هل تُرفع صوري؟',
      answer: 'لا. يُنشأ ملف PDF داخل متصفحك وعلى جهازك، ولا تُرسل صورك إلى أي خادم أبدًا.',
    },
  ],
};

const howTo: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'Choose your pictures, or drop them on the tool.',
    'Put them in the order you want.',
    'Choose the size of the pages and the margin.',
    'Select “Make the PDF”, then download it.',
  ],
  ar: [
    'اختر صورك، أو أفلِتها فوق الأداة.',
    'رتّبها كما تريد.',
    'اختر حجم الصفحات والهامش.',
    'اضغط «أنشئ ملف PDF»، ثم نزّله.',
  ],
};

const variant = (
  format: string,
  own: Readonly<Record<Locale, OwnText>>,
  en: string,
  ar: string,
): Readonly<Record<Locale, PageContent>> => ({
  en: {
    title: `${format} to PDF converter free online - no sign-up`,
    description: `Convert ${format} to PDF in your browser and combine several pictures into one file, in the order you choose. Free, and your pictures are never uploaded.`,
    h1: `Convert ${format} to PDF`,
    intro: `Put one or more ${format} pictures into a PDF, a page for each. ${en} It all happens in your browser.`,
    howTo: howTo.en,
    ...own.en,
  },
  ar: {
    title: `تحويل ${format} إلى PDF مجانًا أونلاين - في ملف واحد وبجودة عالية`,
    description: `أداة مجانية تتيح لك تحويل ${format} إلى PDF بجودة عالية، وجمع عدة صور في ملف واحد بالترتيب الذي تختاره. من دون حساب، ولا تُرفع صورك أبدًا.`,
    h1: `تحويل صور ${format} إلى PDF`,
    intro: `ضع صورة ${format} أو أكثر في ملف PDF، لكل صورة صفحة. ${ar} يتم كل ذلك داخل متصفحك.`,
    howTo: howTo.ar,
    ...own.ar,
  },
});

export const imagesToPdf: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Image to PDF converter free - JPG, PNG and WebP to PDF',
      description:
        'Use this image to PDF converter to combine JPG, PNG and WebP images into one PDF, in the order you choose. Free, and your pictures are never uploaded.',
      h1: 'Convert images to PDF',
      intro:
        'Combine images into one PDF, a page for each picture: photos, scans or drawings. Photos keep their quality and come out the right way up. It all happens in your browser.',
      howTo: howTo.en,
      faq: faq.en,
    },
    ar: {
      title: 'تحويل الصور إلى PDF مجانًا - دمج الصور في ملف PDF واحد',
      description:
        'أداة مجانية تتيح لك تحويل الصور إلى PDF بصيغ JPG وPNG وWebP وغيرها، ودمجها في ملف واحد بالترتيب الذي تختاره. من دون حساب، ولا تُرفع صورك أبدًا.',
      h1: 'تحويل الصور إلى PDF',
      intro:
        'سواء أردت تحويل صورة إلى PDF أو جمع عدة صور في ملف واحد، تحصل كل صورة على صفحة بجودة عالية وفي وضعها الصحيح. يتم كل ذلك داخل متصفحك.',
      howTo: howTo.ar,
      faq: faq.ar,
    },
  },
  summary: {
    en: 'Put photos and pictures into one PDF, in the order you choose.',
    ar: 'اجمع الصور في ملف PDF واحد بالترتيب الذي تختاره.',
  },
  keywords: {
    en: [
      'jpg to pdf',
      'jpeg',
      'png',
      'photos',
      'pictures',
      'scan',
      'convert',
      'images to pdf',
      'combine images into one pdf',
    ],
    ar: [
      'صورة',
      'صور إلى',
      'jpg',
      'jpeg',
      'png',
      'سكان',
      'مسح ضوئي',
      'تحويل',
      'تحويل صورة إلى pdf',
      'بجودة عالية',
    ],
  },
  labels: {
    en: {
      start: 'Make the PDF',
      working: 'Putting your pictures into a PDF…',
      done: 'Your PDF is ready.',
      options: {
        page: {
          label: 'Size of the pages',
          choices: { image: 'Same as the picture', a4: 'A4', letter: 'Letter' },
        },
        orientation: {
          label: 'Direction of the paper',
          choices: {
            auto: 'Turned to suit each picture',
            portrait: 'Upright',
            landscape: 'Sideways',
          },
        },
        margin: { label: 'Margin', choices: { none: 'None', small: 'Small', large: 'Large' } },
      },
    },
    ar: {
      start: 'أنشئ ملف PDF',
      working: 'جارٍ وضع صورك في ملف PDF…',
      done: 'ملف PDF جاهز.',
      options: {
        page: {
          label: 'حجم الصفحات',
          choices: { image: 'بحجم الصورة', a4: 'A4', letter: 'Letter' },
        },
        orientation: {
          label: 'اتجاه الورقة',
          choices: { auto: 'حسب كل صورة', portrait: 'طولي', landscape: 'عرضي' },
        },
        margin: { label: 'الهامش', choices: { none: 'بلا هامش', small: 'صغير', large: 'كبير' } },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Your photos go in as they are, without losing quality.',
      'تدخل صورك في الملف كما هي من دون أن تفقد جودتها.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Every pixel stays, and so do see-through parts.',
      'يبقى كل بكسل كما هو، وكذلك الأجزاء الشفافة.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      'Useful for pictures saved from websites, which many programs cannot open.',
      'مفيد للصور المحفوظة من المواقع، والتي لا تفتحها برامج كثيرة.',
    ),
  },
};
