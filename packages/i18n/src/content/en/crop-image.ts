import type { LocalContent } from '../types.ts';
import { idPhotoPages } from './id-photo-pages.ts';

export const cropImage: LocalContent = {
  page: {
    title: 'Crop image online free - crop a photo to an exact size',
    description:
      'Crop a photo with a box, or to an exact size in pixels or centimetres. You can also crop an image to a circle. Free, and nothing is uploaded.',
    h1: 'Crop an image',
    intro:
      'Draw a box around the part to keep, choose a shape such as a square or circle, or set an exact size such as 4 × 6 cm. Nothing is uploaded.',
    howTo: [
      'Draw a box, then drag its corners to adjust it.',
      'Or choose a shape or size, such as Square or 4 × 6 cm.',
      'Click Crop image and download.',
    ],
    faq: [
      {
        question: 'How do I crop a photo to 4 × 6 cm?',
        answer:
          'Choose “4 × 6 cm” and move the box. The image is saved at 300 dpi, so it prints at that size when you print at actual size.',
      },
      {
        question: 'How do I crop an image to a circle?',
        answer: "Choose Circle. You get a PNG with transparent corners, which JPG doesn't support.",
      },
      {
        question: 'Does cropping make a photo less sharp?',
        answer:
          "Not with a free or fixed shape: the pixels you keep are unchanged. With an exact size, a small box has to be enlarged, and you're told when that happens.",
      },
      {
        question: 'Is this right for a passport photo?',
        answer:
          'You get the size you choose, nothing more. Rules differ by country, so check what the office asks for.',
      },
      { question: 'Is my image uploaded?', answer: "No. It's cropped on your device." },
    ],
    goodToKnow: [
      "The part you cut off isn't in the new file, and neither are location and camera details. Your original isn't changed.",
      'With a keyboard, Tab goes to the box, arrow keys move it, and Shift with an arrow key resizes it.',
    ],
  },
  name: 'Crop image',
  summary: 'Crop to a part, an exact size or a circle.',
  keywords: ['crop photo', 'crop picture', 'circle', 'round', '4x6', 'square', 'cut', 'trim'],
  labels: {
    start: 'Crop image',
    working: 'Cropping…',
    done: 'Your image is ready',
    options: {
      shape: {
        label: 'Shape and size',
        choices: {
          free: 'Free shape',
          '1x1': 'Square',
          '4x5': '4:5',
          '3x2': '3:2',
          '16x9': '16:9',
          '9x16': '9:16',
          round: 'Circle',
          '4x6cm': '4 × 6 cm',
          cm: 'Centimetres',
          pixels: 'Pixels',
        },
      },
      widthCm: { label: 'Width in centimetres' },
      heightCm: { label: 'Height in centimetres' },
      width: { label: 'Width in pixels' },
      height: { label: 'Height in pixels' },
      format: {
        label: 'Format',
        choices: { same: 'Same as the original', jpg: 'JPG', png: 'PNG' },
      },
    },
  },
  variants: idPhotoPages,
};
