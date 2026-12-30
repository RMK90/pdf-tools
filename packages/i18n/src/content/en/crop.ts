import type { LocalContent } from '../types.ts';

export const crop: LocalContent = {
  page: {
    title: 'Crop PDF online free - trim PDF page margins',
    description:
      'Crop PDF pages with a box, exact margins or automatic trimming. Cropped parts are hidden, not deleted. Free, and nothing is uploaded.',
    h1: 'Crop a PDF',
    intro:
      'Draw a box around the part you need, or trim each page to its content. The rest is hidden, not deleted from the file.',
    howTo: [
      'Draw a box around the part to keep, or choose “Trim to content”.',
      'Give a page its own box with “This page only”.',
      'Click Crop PDF and download.',
    ],
    faq: [
      {
        question: 'Is the cropped part deleted?',
        answer:
          "No, it's hidden and still in the file. Anyone with a PDF editor can bring it back, so don't use cropping for private details.",
      },
      {
        question: 'How do I delete the hidden part permanently?',
        answer:
          "Convert the cropped PDF to images, then make a new PDF from them. Its text can't be selected any more.",
        next: {
          text: 'To remove private details from the file itself, use: {page}',
          tool: 'redact',
        },
      },
      {
        question: "Why isn't my scan trimmed?",
        answer:
          'Dark edges and specks count as content. Draw a box or enter exact margins instead.',
      },
      {
        question: 'How do I save only some pages of a PDF?',
        answer:
          'Use “Extract pages from a PDF”. Cropping only changes how much of each page you see.',
      },
      { question: 'Is my file uploaded?', answer: "No. It's cropped on your device." },
    ],
    goodToKnow: [
      'The box scales with the page, so one box fits pages of different sizes. Exact margins are the same on every page.',
      'Trimming gives each page its own size. Empty pages stay as they are.',
    ],
  },
  name: 'Crop pages',
  summary: 'Trim the margins of PDF pages.',
  keywords: ['trim', 'cut margins', 'white space', 'borders', 'resize page', 'crop pdf pages'],
  labels: {
    start: 'Crop PDF',
    working: 'Cropping…',
    done: 'Your PDF is ready. The cropped parts are hidden, not deleted.',
    options: {
      top: { label: 'Top in mm' },
      right: { label: 'Right in mm' },
      bottom: { label: 'Bottom in mm' },
      left: { label: 'Left in mm' },
      space: { label: 'Space around the content in mm' },
    },
  },
  variants: {},
};
