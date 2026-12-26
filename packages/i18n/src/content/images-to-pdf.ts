import type { Locale } from '../locales.ts';
import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { PageContent, ToolContent } from './types.ts';

const howTo: Readonly<Record<Locale, readonly string[]>> = {
  en: [
    'Drag the images into order.',
    'Pick a page size and margin.',
    'Click Create PDF and download.',
  ],
  ar: ['اسحب الصور لترتيبها.', 'اختر مقاس الصفحة والهامش.', 'اضغط «أنشئ ملف PDF» ثم نزّله.'],
};

const variant = (
  format: string,
  own: Readonly<Record<Locale, OwnText>>,
  en: string,
  ar: string,
): Readonly<Record<Locale, PageContent>> => ({
  en: {
    title: `${format} to PDF converter free online - no sign-up`,
    h1: `Convert ${format} to PDF`,
    intro: `Turn one or more ${format} images into a PDF, one per page. ${en} Nothing is uploaded.`,
    howTo: howTo.en,
    ...own.en,
  },
  ar: {
    title: `تحويل ${format} إلى PDF مجانًا أونلاين - في ملف واحد وبجودة عالية`,
    h1: `تحويل صور ${format} إلى PDF`,
    intro: `اجمع صور ${format} في ملف PDF واحد، صورة في كل صفحة. ${ar} لا تُرفع صورك.`,
    howTo: howTo.ar,
    ...own.ar,
  },
});

export const imagesToPdf: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Image to PDF converter free - JPG, PNG and WebP to PDF',
      description:
        'Turn JPG, PNG and WebP images into a PDF, one image per page, in the order you want. Free, no sign-up, and nothing is uploaded.',
      h1: 'Convert images to PDF',
      intro:
        'Combine images into one PDF, one per page. Photos keep their quality and come out the right way up. Nothing is uploaded.',
      howTo: [
        'Drag the images into order.',
        'Pick a page size and margin.',
        'Click Create PDF and download.',
      ],
      faq: [
        {
          question: 'Which image formats work?',
          answer:
            'JPG, PNG, WebP, GIF and BMP. HEIC photos from an iPhone work in browsers that can show them, such as Safari. In other browsers, save them as JPG first.',
        },
        {
          question: 'Do my images lose quality?',
          answer:
            "JPG and PNG don't: every pixel is kept. WebP and HEIC are saved again at high quality, where you shouldn't see a difference.",
        },
        {
          question: 'Can I put several images on one page?',
          answer: 'No. Each image gets its own page, in the order of the list.',
        },
        { question: 'Are my images uploaded?', answer: 'No. The PDF is created on your device.' },
      ],
      goodToKnow: [
        'Location, date and camera details stored in a photo are left out of the PDF.',
        'Transparent areas stay transparent, and only the first frame of an animated GIF is used.',
        'Very large WebP and HEIC photos can lose some resolution on a phone.',
        'The PDF is about as large as the images in it. Compress it afterwards if a form limits the size.',
        'Pick A4 or Letter if you want to print, and “Same as the image” for the screen.',
      ],
    },
    ar: {
      title: 'تحويل الصور إلى PDF مجانًا - دمج الصور في ملف PDF واحد',
      description:
        'حوّل الصور إلى PDF بصيغ JPG وPNG وWebP وغيرها، كل صورة في صفحة وبالترتيب الذي تريده. مجانًا وبدون تسجيل، ولا تُرفع صورك أبدًا.',
      h1: 'تحويل الصور إلى PDF',
      intro:
        'يمكنك تحويل صورة إلى PDF أو جمع عدة صور في ملف واحد بجودة عالية، صورة في كل صفحة وبالاتجاه الصحيح. لا تُرفع صورك.',
      howTo: ['اسحب الصور لترتيبها.', 'اختر مقاس الصفحة والهامش.', 'اضغط «أنشئ ملف PDF» ثم نزّله.'],
      faq: [
        {
          question: 'ما صيغ الصور المدعومة؟',
          answer:
            'JPG وPNG وWebP وGIF وBMP. وتعمل صور HEIC من الآيفون في المتصفحات التي تعرضها مثل Safari، وفي غيرها احفظها بصيغة JPG أولًا.',
        },
        {
          question: 'هل تفقد الصور جودتها؟',
          answer:
            'لا في JPG وPNG، إذ تبقى كل البكسلات. أما WebP وHEIC فتُحفظ من جديد بجودة عالية لا يُفترض أن تلاحظ معها فرقًا.',
        },
        {
          question: 'هل يمكن وضع عدة صور في صفحة واحدة؟',
          answer: 'لا. لكل صورة صفحة، حسب ترتيب القائمة.',
        },
        { question: 'هل تُرفع صوري؟', answer: 'لا. يُنشأ ملف PDF على جهازك.' },
      ],
      goodToKnow: [
        'لا ينتقل إلى الملف مكان التقاط الصورة ولا تاريخها ولا بيانات الكاميرا.',
        'تبقى الأجزاء الشفافة شفافة، ولا تُستخدم من صورة GIF المتحركة إلا اللقطة الأولى.',
        'قد تفقد صور WebP وHEIC الكبيرة جدًا شيئًا من دقتها على الهاتف.',
        'حجم ملف PDF قريب من مجموع أحجام الصور. اضغطه بعد ذلك إذا كان النموذج يحدّ الحجم.',
        'اختر A4 أو Letter للطباعة، و«بمقاس الصورة» للعرض على الشاشة.',
      ],
    },
  },
  summary: { en: 'Combine photos and images into one PDF.', ar: 'اجمع الصور في ملف PDF واحد.' },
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
      start: 'Create PDF',
      working: 'Creating your PDF…',
      done: 'Your PDF is ready',
      options: {
        page: {
          label: 'Page size',
          choices: { image: 'Same as the image', a4: 'A4', letter: 'Letter' },
        },
        orientation: {
          label: 'Orientation',
          choices: { auto: 'Match each image', portrait: 'Portrait', landscape: 'Landscape' },
        },
        margin: { label: 'Margin', choices: { none: 'None', small: 'Small', large: 'Large' } },
      },
    },
    ar: {
      start: 'أنشئ ملف PDF',
      working: 'جارٍ إنشاء ملف PDF…',
      done: 'ملفك جاهز',
      options: {
        page: {
          label: 'مقاس الصفحة',
          choices: { image: 'بمقاس الصورة', a4: 'A4', letter: 'Letter' },
        },
        orientation: {
          label: 'اتجاه الصفحة',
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
      'Photos go in unchanged, with no loss of quality.',
      'تدخل الصور كما هي من دون أي فقد في الجودة.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Every pixel is kept, and so is transparency.',
      'يبقى كل بكسل كما هو، وكذلك الأجزاء الشفافة.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      "Handy for images saved from websites, which many programs can't open.",
      'مفيد لصور المواقع التي لا تفتحها برامج كثيرة.',
    ),
  },
};
