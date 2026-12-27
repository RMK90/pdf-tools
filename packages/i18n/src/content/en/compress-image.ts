import type { LocalContent } from '../types.ts';

export const compressImage: LocalContent = {
  page: {
    title: 'Compress image online free - reduce JPG and PNG file size',
    description:
      'Compress images without changing their width and height. Pick a quality and compare file sizes before and after. Free, nothing uploaded.',
    h1: 'Compress an image',
    intro:
      'Make photos small enough for email or a website. Pick a quality: the file shrinks, and the image keeps all its pixels. Nothing is uploaded.',
    howTo: [
      'Add one or more images.',
      'Pick a quality. Balanced is a good start.',
      'Click Compress images, compare, and download.',
    ],
    faq: [
      {
        question: 'Which quality should I choose?',
        answer:
          'Start with Balanced and check faces, text and smooth skies. If you see marks, choose “Best quality”. “Smallest file” is for previews and messages.',
      },
      {
        question: 'How do I get an image under a number of KB?',
        answer:
          'Use “Resize an image”. Enter the limit there, and you get the best quality that fits.',
      },
      {
        question: "Why didn't my image get smaller?",
        answer:
          "It was probably compressed before. If the new version isn't smaller, you get your original back.",
      },
      { question: 'Are my images uploaded?', answer: "No. They're compressed on your device." },
    ],
    goodToKnow: [
      'JPG loses some fine detail. PNG is limited to 256 colours and keeps transparency. If it has fewer colours, nothing is lost.',
      'WebP stays WebP. Other formats become JPG.',
      'Location, date and camera details are removed, unless you get your original back.',
      "Don't compress a JPG twice. Start from the original with a lower quality.",
      'For printing, choose “Best quality” or send the original.',
    ],
  },
  name: 'Compress images',
  summary: 'Make JPG and PNG files smaller.',
  keywords: [
    'compress image',
    'compress jpg',
    'compress png',
    'smaller photo',
    'reduce',
    'quality',
    'webp',
  ],
  labels: {
    start: 'Compress images',
    working: 'Compressing…',
    done: 'Your images are ready',
    options: {
      quality: {
        label: 'Quality',
        choices: { high: 'Best quality', medium: 'Balanced', low: 'Smallest file' },
        hints: {
          high: 'Hard to tell from the original.',
          medium: 'For websites and email.',
          low: 'Marks can show. For previews and messages.',
        },
      },
    },
  },
  variants: {},
};
