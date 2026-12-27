import type { OptionLabels, LocalContent } from '../types.ts';

/** Options both compression tools have. */
export const extraLabels: Readonly<Record<string, OptionLabels>> = {
  grayscale: { label: 'Convert images to grayscale' },
  stripMetadata: { label: 'Remove title, author and other metadata' },
};

export const compress: LocalContent = {
  page: {
    title: 'Compress PDF online free - reduce PDF file size',
    description:
      'Compress a PDF for email or upload forms and pick how far to reduce the file size. Text stays sharp. Free, no sign-up, nothing uploaded.',
    h1: 'Compress a PDF',
    intro:
      'Reduce PDF size by shrinking the images inside it. Text stays sharp and searchable, and you can compare the first page before you download. Nothing is uploaded.',
    howTo: [
      'Add your PDF.',
      'Pick a level. Balanced suits most files.',
      'Click Compress PDF, compare, and download.',
    ],
    faq: [
      {
        question: 'Which level should I pick?',
        answer:
          'Balanced suits most files and looks clear on screen (150 dpi). Use Light for printing (220 dpi) and Strong when only size matters (100 dpi).',
      },
      {
        question: 'How much smaller will it get?',
        answer:
          'It depends on the file. Scans and photo-heavy PDFs often shrink to a fraction. A text-only PDF barely changes. You see both sizes before downloading.',
      },
      {
        question: 'Will the text still be searchable?',
        answer:
          'Yes. Only images are reduced. Text, links, bookmarks and form fields are untouched.',
      },
      { question: 'Is my file uploaded?', answer: "No. It's compressed on your device." },
    ],
    goodToKnow: [
      "If the result isn't smaller, you get your original back.",
      'A password-protected file keeps its password.',
      'Need an exact size, like under 200 KB? Use “Compress to a size”.',
      "Black and white scans, transparent areas and attachments aren't touched.",
      'Compress once, from the original. Repeating it costs quality and saves little.',
    ],
  },
  name: 'Compress PDF',
  summary: 'Make a PDF smaller. Text stays sharp.',
  keywords: [
    'smaller',
    'reduce',
    'shrink',
    'size',
    'optimise',
    'optimize',
    'light',
    'email',
    'reduce pdf size',
    'compress pdf file size',
  ],
  labels: {
    start: 'Compress PDF',
    working: 'Compressing…',
    done: 'Your PDF is ready',
    options: {
      preset: {
        label: 'Compression level',
        choices: { light: 'Light', balanced: 'Balanced', strong: 'Strong' },
        hints: {
          light: 'Images stay sharp, even in print.',
          balanced: 'Images stay clear on screen. Good for email and uploads.',
          strong: 'The smallest file. Images lose detail when you zoom in.',
        },
      },
      ...extraLabels,
    },
  },
  variants: {},
};
