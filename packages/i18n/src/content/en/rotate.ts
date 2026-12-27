import type { LocalContent } from '../types.ts';

export const rotate: LocalContent = {
  page: {
    title: 'Rotate PDF pages online free and save them',
    description:
      'Rotate PDF pages 90°, 180° or 270°, one page or the whole file, and save them for good. Free, no sign-up, and nothing is uploaded.',
    h1: 'Rotate PDF pages',
    intro:
      "Rotate a PDF and save it the right way up, one page or all of them. Quality doesn't change, and nothing is uploaded.",
    howTo: [
      'Click the rotate button on a page. To rotate several, select them first.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'Is the rotation saved in the file?',
        answer:
          'Yes. The PDF you download opens the right way up everywhere. Rotating a page in a viewer often changes only your own screen.',
      },
      {
        question: 'Does rotating reduce the quality?',
        answer:
          'No. Only the direction of the page is changed, so text and images stay exactly as they were.',
      },
      {
        question: 'Can I straighten a crooked scan?',
        answer:
          "No. Pages rotate 90° at a time, so a page that's a few degrees off stays that way.",
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. The pages are rotated on your device, and it works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'With no page selected, “Rotate left” and “Rotate right” rotate the whole file.',
      "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
      'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      'Pages keep their size, so a rotated PDF prints on the same paper.',
    ],
  },
  name: 'Rotate pages',
  summary: 'Rotate one page or the whole PDF, and save it.',
  keywords: [
    'turn',
    'sideways',
    'upside down',
    'orientation',
    'landscape',
    'portrait',
    'rotate pdf and save',
  ],
  labels: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
