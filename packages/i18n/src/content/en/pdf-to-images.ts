import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { PageContent, LocalContent } from '../types.ts';

const howTo: readonly string[] = [
  'Click the pages you want, or keep them all.',
  'Pick a resolution.',
  'Click Convert to images and download.',
];

const variant = (format: string, own: OwnText, en: string, ar: string): PageContent => ({
  title: `PDF to ${format} converter free online - no sign-up`,
  h1: `Convert PDF to ${format}`,
  intro: `Turn each page of your PDF into a ${format} image. ${en} Nothing is uploaded.`,
  howTo: howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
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
      "Very large pages, such as posters, may not fit in the browser's memory at 300 dpi. A lower resolution helps.",
      "Text in an image can't be selected or searched, and links no longer work. Keep the PDF.",
      'Pages always get a white background, also in PNG.',
      'Form answers and comments on a page show in its image.',
    ],
  },
  name: 'PDF to images',
  summary: 'Save PDF pages as JPG or PNG images.',
  keywords: [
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
  labels: {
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
