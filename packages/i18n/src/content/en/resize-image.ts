import { pictureSizes } from './picture-sizes.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import type { PageContent, LocalContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const en = `${String(amount)} ${unit}`;
  /** As it is typed: "500KB". */
  const closed = `${String(amount)}${unit}`;
  const own = ownText(id);
  return {
    title: `Resize image to ${closed} free - compress image to ${en}`,
    h1: `Resize an image to ${en}`,
    intro: `Get a photo down to ${en} or less, at the best quality that fits. Nothing is uploaded.`,
    howTo: [
      `Leave the limit at ${en}. Add a pixel size if needed.`,
      'Click Resize image, compare, and download.',
    ],
    ...own,
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const own = ownText(`${String(width)}x${String(height)}`);
  const en = `${String(width)} x ${String(height)}`;
  return {
    title: `Resize image to ${en} pixels online free`,
    h1: `Resize an image to ${en} pixels`,
    intro: `Get an image exactly ${String(width)} pixels wide and ${String(height)} pixels high. Show all of it with space around it, or fill the size and cut off the sides. Nothing is uploaded.`,
    howTo: [
      'If the shape differs, show the whole image or fill the size.',
      'Click Resize image, compare, and download.',
    ],
    ...own,
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'Resize image online free - by pixels or to a size in KB',
    description:
      'Resize an image to exact pixels, or reduce its file size to a limit in KB for an upload form. Free, no sign-up, and nothing is uploaded.',
    h1: 'Resize an image',
    intro:
      'Set an exact size in pixels, reduce the image size in KB, or do both. To compress an image, enter the largest file size it may have. Nothing is uploaded.',
    howTo: [
      'Enter a size in pixels, a limit in KB, or both.',
      'Click Resize image, compare, and download.',
    ],
    faq: [
      {
        question: 'How do I get an image under a number of KB?',
        answer:
          "Enter it as the “Maximum size (KB)”. JPG quality is lowered only as far as needed. If that isn't enough, the image gets fewer pixels too.",
      },
      {
        question: 'My form asks for exact pixels. What do I enter?',
        answer:
          'Open the lock and enter both the width and the height. If the shape differs, “Show the whole image” adds white space around it and “Fill the size” cuts off the sides.',
      },
      {
        question: 'Can any image reach a small limit?',
        answer:
          "Almost any, but small limits cost detail. If it can't be done, you get the smallest version and its size. Choose JPG, since PNG has no quality to lower.",
      },
      { question: 'Is my image uploaded?', answer: "No. It's resized on your device." },
    ],
    goodToKnow: [
      'JPG, PNG, WebP, GIF and BMP work, and HEIC in browsers that can show it, such as Safari. You get a JPG or a PNG.',
      'Location, date and camera details are removed.',
      'With both exact pixels and a tight limit, the result may have fewer pixels than you asked for. Its size is shown.',
      'One KB is 1,000 bytes here, so the result also fits where 1,024 are counted.',
    ],
  },
  name: 'Resize image',
  summary: 'Set an image to exact pixels, or under a limit such as 100 KB.',
  keywords: [
    'photo',
    'picture',
    'smaller image',
    'pixels',
    'dimensions',
    'jpg',
    'png',
    'compress image',
    'KB',
    'reduce image size in kb',
  ],
  labels: {
    start: 'Resize image',
    working: 'Resizing…',
    done: 'Your image is ready',
    options: {
      width: { label: 'Width (pixels)' },
      height: { label: 'Height (pixels)' },
      kilobytes: { label: 'Maximum size (KB)' },
      fit: {
        label: 'If the shape differs',
        choices: { fit: 'Show the whole image', crop: 'Fill the size' },
        hints: { fit: 'Adds space around the image.', crop: 'Cuts off the sides.' },
      },
      format: {
        label: 'Format',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'Small files. Transparent areas turn white.',
          png: 'Exact, but larger. Keeps transparency.',
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      pictureSizeList.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
    ),
    '480x640': inPixels(480, 640),
  },
};
