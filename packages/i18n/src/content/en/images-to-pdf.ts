import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { PageContent, LocalContent } from '../types.ts';

const howTo: readonly string[] = [
  'Drag the images into order.',
  'Pick a page size and margin.',
  'Click Create PDF and download.',
];

const variant = (format: string, own: OwnText, en: string, ar: string): PageContent => ({
  title: `${format} to PDF converter free online - no sign-up`,
  h1: `Convert ${format} to PDF`,
  intro: `Turn one or more ${format} images into a PDF, one per page. ${en} Nothing is uploaded.`,
  howTo: howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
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
    ],
  },
  name: 'Images to PDF',
  summary: 'Combine photos and images into one PDF.',
  keywords: [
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
  labels: {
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
