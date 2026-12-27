import type { OwnText } from './compress-sizes.ts';
import { formatOf, pagePicture, photoText } from '../measured/index.ts';

const names = {
  size: 'File size',
  quality: 'Quality',
  clear: 'Transparent areas',
  when: 'Good for',
} as const;

const own = (
  description: string,
  heading: string,
  note: string,
  [size, quality, clear, when]: readonly [string, string, string, string],
  next: OwnText['details']['next'],
  faq: OwnText['faq'],
  goodToKnow: OwnText['goodToKnow'],
): OwnText => ({
  description,
  details: {
    heading,
    note,
    items: [
      { name: names.size, text: size },
      { name: names.quality, text: quality },
      { name: names.clear, text: clear },
      { name: names.when, text: when },
    ],
    next,
  },
  faq,
  goodToKnow,
});

const photoNote =
  `Measured on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.` as const;
const pageNote = 'Measured on two A4 test pages, one typed and one scanned in colour.' as const;
const imagesUploaded = {
  question: 'Are my images uploaded?',
  answer: 'No. The PDF is created on your device.',
} as const;
const fileUploaded = {
  question: 'Is my file uploaded?',
  answer: 'No. The images are made on your device.',
} as const;

const formats = () => ({
  jpg: formatOf('en', 'jpg'),
  png: formatOf('en', 'png'),
  webp: formatOf('en', 'webp'),
});
const pageOf = () => (kind: 'typed' | 'scan', format: 'jpg' | 'png', dpi: 72 | 150 | 300) =>
  pagePicture('en', kind, format, dpi);

const photo = formats();
const page = pageOf();

/** Pictures into a PDF, by the id of the variant. */
export const picturesToPdfFacts: Readonly<Record<'jpg' | 'png' | 'webp', OwnText>> = {
  jpg: own(
    'Convert JPG to PDF without losing quality. Put several photos into one file, in the order you want. Free, no sign-up, and nothing is uploaded.',
    'JPG in a PDF',
    photoNote,
    [
      `The PDF is as large as its images: a JPG of ${photo.jpg.file} gave a PDF of ${photo.jpg.pdf}.`,
      'Nothing is lost. A PDF can hold a JPG exactly as the camera saved it.',
      'JPG has none. They turned white or black when the image was saved as JPG.',
      'Photos, and paper that you photographed with your phone.',
    ],
    { text: 'Screenshots and drawings have cleaner edges in this format:', variant: 'png' },
    [
      {
        question: 'How do I keep a PDF of many JPGs small?',
        answer:
          'Create the PDF at full quality first, then compress it to a size you choose. All images are then reduced together and look alike.',
      },
      {
        question: 'Is a JPEG the same as a JPG?',
        answer:
          'Yes. Older systems allowed only three letters at the end of a file name, so both spellings stayed.',
      },
      imagesUploaded,
    ],
    [
      'Photos come out the right way up, however you held the phone.',
      'Location, date and camera details are left out of the PDF.',
      'JPG, PNG and other formats can go into the same PDF.',
    ],
  ),
  png: own(
    'Convert PNG to PDF with every pixel and transparent area kept, several images in one file and in your order. Free, and nothing is uploaded.',
    'PNG in a PDF',
    photoNote,
    [
      `Large for photos: ours took ${photo.png.file} as PNG and ${photo.png.pdf} in the PDF, but ${photo.jpg.file} as JPG. Screenshots and simple drawings stay small.`,
      'Every pixel is kept exactly, so thin lines and letters stay clean.',
      'They stay transparent. On an empty page you see white there.',
      'Screenshots, diagrams, logos and signatures with a transparent background.',
    ],
    { text: 'For photos, this format makes far smaller files:', variant: 'jpg' },
    [
      {
        question: 'My PDF of PNG images is huge. What can I do?',
        answer: `Save photos as JPG and start again: ours needed ${photo.jpg.file} instead of ${photo.png.file}. Or compress the PDF, which does this for you.`,
      },
      {
        question: 'Do screenshots stay readable in the PDF?',
        answer:
          'Yes, as sharp as on your screen. Keep the page size at “Same as the image” for long ones, because A4 shrinks them to fit.',
      },
      imagesUploaded,
    ],
    [
      'Transparent areas of a logo or a signature stay transparent inside the PDF.',
      'You can mix PNG with JPG, WebP, GIF and BMP in one PDF.',
    ],
  ),
  webp: own(
    'Convert WebP to PDF, so images saved from websites open everywhere. Put several into one file, in your order. Free, and nothing is uploaded.',
    'WebP in a PDF',
    photoNote,
    [
      `The PDF gets larger than the image: a WebP of ${photo.webp.file} became a PDF of ${photo.webp.pdf}, because a PDF can't hold WebP itself.`,
      "Photos are saved again as high-quality JPG, and you shouldn't see a difference. A lossless WebP keeps every pixel.",
      'They stay transparent.',
      'Images from a website, for someone who needs a file that opens everywhere.',
    ],
    {
      text: 'Have the same image in this format? Use it, because it goes in unchanged:',
      variant: 'jpg',
    },
    [
      {
        question: 'Why did my image arrive as WebP?',
        answer:
          "Websites use it because pages load faster. When you save an image, you get the file the page used, and many document and print programs can't open it.",
      },
      {
        question: 'Can I mix WebP with other images in one PDF?',
        answer: 'Yes. Add WebP, JPG, PNG, GIF and BMP together. Each image gets its own page.',
      },
      imagesUploaded,
    ],
    [
      'Only the first frame of an animated WebP is used.',
      'Very large WebP photos can lose some resolution on a phone.',
      'To print a WebP, convert it to PDF first. Almost every printer accepts a PDF.',
    ],
  ),
};

/** Pages of a PDF as pictures, by the id of the variant. */
export const pdfToPicturesFacts: Readonly<Record<'jpg' | 'png', OwnText>> = {
  jpg: own(
    'Convert PDF to JPG in high quality: an image of every page, or only of the pages you choose. Free, no sign-up, and your file is never uploaded.',
    'JPG images of your pages',
    pageNote,
    [
      `A scanned page at 150 dpi was ${page('scan', 'jpg', 150).size}, against ${page('scan', 'png', 150).size} as PNG. A typed page was ${page('typed', 'jpg', 150).size}, against ${page('typed', 'png', 150).size}.`,
      'High, but not exact. Zoom in far and you see faint marks around letters.',
      'None. Pages get a white background.',
      "Pages with photos, scans, and any chat or website that won't take a PDF.",
    ],
    { text: 'For pages of text and drawings, compare the other format:', variant: 'png' },
    [
      {
        question: 'How large is a page as a JPG?',
        answer: `Our scanned page was ${page('scan', 'jpg', 72).size} at 72 dpi, ${page('scan', 'jpg', 150).size} at 150 and ${page('scan', 'jpg', 300).size} at 300. At 150 dpi, an A4 page has ${page('scan', 'jpg', 150).pixels} pixels.`,
      },
      {
        question: 'Can I turn the JPGs back into a PDF?',
        answer:
          "Yes, with Convert images to PDF. The pages look the same, but their text can't be selected or searched any more, so keep the original.",
      },
      fileUploaded,
    ],
    [
      'One page gives one JPG. Several come in a ZIP, numbered in page order.',
      'Links, form fields and searchable text are not part of an image.',
    ],
  ),
  png: own(
    'Save PDF pages as PNG images with exact text and lines: every page, or only the pages you choose. Free, no sign-up, and your file is never uploaded.',
    'PNG images of your pages',
    pageNote,
    [
      `Small for text, large for scans. At 300 dpi our typed page was ${page('typed', 'png', 300).size} and the scanned one ${page('scan', 'png', 300).size}.`,
      'Exact. Saving the image again changes nothing.',
      'None. Pages are drawn on white, so they look like paper on any background.',
      'Text, tables, charts and plans, and images you want to edit further.',
    ],
    { text: 'For scans and photos, this one is far smaller:', variant: 'jpg' },
    [
      {
        question: 'Which resolution should I choose for PNG?',
        answer: `150 dpi for slides and websites (${page('typed', 'png', 150).pixels} pixels for an A4 page), 300 dpi for print or for cutting out details (${page('typed', 'png', 300).pixels} pixels).`,
      },
      {
        question: 'Is PNG ever better for a scan?',
        answer: `Only if you want to edit it or run text recognition on it. It looks the same as a JPG, at ${page('scan', 'png', 150).size} instead of ${page('scan', 'jpg', 150).size} for a page at 150 dpi.`,
      },
      fileUploaded,
    ],
    [
      'Letters are drawn anew at the resolution you pick, so typed text is sharp at any of them.',
      'One page gives one PNG. Several come in a ZIP.',
    ],
  ),
};
