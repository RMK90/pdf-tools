import { convertImagePages } from './convert-image-pages.ts';
import type { LocalContent } from '../types.ts';

export const convertImage: LocalContent = {
  page: {
    title: 'Image converter free online - JPG, PNG, WebP and more',
    description:
      'Convert images to JPG, PNG or WebP, one or a whole batch. Reads GIF and BMP too. Free, no sign-up, and nothing is uploaded.',
    h1: 'Convert an image',
    intro:
      'Convert images to JPG, PNG or WebP, one at a time or many at once. It all happens in your browser, so nothing is uploaded.',
    howTo: [
      'Add images, in any mix of formats.',
      'Choose the new format.',
      'Click Convert images, then download each one or a ZIP.',
    ],
    faq: [
      {
        question: 'Which format should I choose?',
        answer:
          'JPG for photos: small, and accepted everywhere. PNG for screenshots and logos: exact, with transparency. WebP for websites: usually the smallest, but not every program opens it.',
      },
      {
        question: 'Do images lose quality?',
        answer:
          "Not in PNG. JPG and WebP are saved at high quality, where you shouldn't see a difference.",
      },
      {
        question: 'Does converting to PNG remove the background?',
        answer:
          'No. Transparent areas stay transparent in PNG and WebP and turn white in JPG, but no new ones are made.',
      },
      { question: 'Are my images uploaded?', answer: "No. They're converted on your device." },
    ],
    goodToKnow: [
      'Reads JPG, JPEG, JFIF, PNG, WebP, GIF and BMP. AVIF and HEIC work only in browsers that can show them.',
      'Location and camera details are removed. An image already in the chosen format is returned untouched, details included.',
      "Some browsers can't save WebP. You'll get a message, not a file in the wrong format.",
      'Need images in one document? Turn them into a PDF instead.',
    ],
  },
  name: 'Convert images',
  summary: 'Change images to JPG, PNG or WebP, many at once.',
  keywords: [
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
  labels: {
    start: 'Convert images',
    working: 'Converting…',
    done: 'Your images are ready',
    options: {
      format: {
        label: 'New format',
        choices: { jpg: 'JPG', png: 'PNG', webp: 'WebP' },
        hints: {
          jpg: 'Small, for photos. Transparent areas turn white.',
          png: "Exact, for drawings and screenshots. Doesn't remove a background.",
          webp: 'Usually the smallest. Not every program opens it.',
        },
      },
    },
  },
  variants: convertImagePages,
};
