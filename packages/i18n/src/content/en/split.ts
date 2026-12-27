import type { LocalContent } from '../types.ts';

export const split: LocalContent = {
  page: {
    title: 'Split PDF online free - separate pages into files',
    description:
      'Split a PDF into multiple files or individual pages: click between two pages to cut, or set a size limit. Free, no sign-up, nothing uploaded.',
    h1: 'Split a PDF',
    intro:
      'Split PDF pages into multiple files or into individual pages. Click between two pages to cut there, or split every few pages, by file size or at bookmarks. Nothing is uploaded.',
    howTo: [
      'Click between two pages to cut there, or choose another way to split.',
      "Click “Leave out” next to any file you don't need.",
      'Click Split PDF, then download the files or one ZIP.',
    ],
    faq: [
      {
        question: 'How do I split a PDF into files small enough to email?',
        answer:
          'Choose “By file size” and enter a maximum, such as 10 MB. Each file gets as many pages as fit, in order.',
      },
      {
        question: 'Can I put separate pages into one file?',
        answer:
          'Yes. Choose “Pick pages for each file” and click the pages, or type them: 1-3, 8. You can also change the order of the files there.',
      },
      {
        question: 'Can I split by chapter?',
        answer:
          'Yes, if the PDF has bookmarks. “At bookmarks” cuts at each top-level one, and you can add or remove cuts afterwards.',
      },
      {
        question: 'Is my file uploaded?',
        answer:
          "No. It's split on your device, and that keeps working offline once the file is open.",
      },
    ],
    goodToKnow: [
      'Links and bookmarks to pages that end up in another file are removed. Comments and form fields stay with their page.',
      'When you pick pages for each file, Shift-click adds a range, and Ctrl-click (Cmd-click on a Mac) starts a new file.',
      "A single page above your size limit gets its own file. Compress the PDF first if that's too large.",
      'If the PDF needs a password, every new file keeps it.',
      'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
    ],
  },
  name: 'Split PDF',
  summary: 'Cut a PDF into several files, or into single pages.',
  keywords: [
    'divide',
    'cut',
    'separate',
    'break up',
    'several files',
    'chapters',
    'by size',
    'split pdf pages',
    'into multiple files',
    'into individual pages',
  ],
  labels: { start: 'Split PDF', working: 'Splitting…', done: 'Your PDFs are ready', options: {} },
  variants: {},
};
