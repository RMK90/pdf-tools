import type { LocalContent } from '../types.ts';

export const merge: LocalContent = {
  page: {
    title: 'Merge PDF files online free - combine PDFs into one',
    description:
      'Merge PDF files and combine PDFs into one, in any order. Free, no sign-up, and nothing is uploaded: it all runs in your browser.',
    h1: 'Merge PDF files',
    intro:
      'Combine PDFs into one file, in any order. Everything runs in your browser, so nothing is uploaded.',
    howTo: [
      'Add your PDFs.',
      'Drag them into the order you want.',
      'Click Merge PDF and download.',
    ],
    faq: [
      {
        question: 'Is there a limit on files or size?',
        answer:
          'No limit on the number of files. Size depends on your device: about 200 MB in total on a computer, 60 MB on a phone.',
      },
      {
        question: 'Are my files uploaded?',
        answer:
          "No. They're merged on your device, and it even works offline once the page has loaded.",
      },
      {
        question: 'Can I merge password-protected PDFs?',
        answer: 'Yes, if you know the password. The merged file comes out without one.',
      },
      {
        question: 'Do bookmarks, links and form fields survive?',
        answer:
          "Yes, along with comments and page sizes. Digital signatures don't, so sign again after merging.",
      },
    ],
    goodToKnow: [
      "Attachments and document properties (title, author) aren't carried over.",
      'If two files have a form field with the same name, the second is renamed so both keep their values.',
      'A file that opens without a password is merged as it is, even if printing or copying was limited.',
      "Files above 500 MB in total can't be added.",
    ],
  },
  name: 'Merge PDFs',
  summary: 'Combine several PDFs into one file.',
  keywords: [
    'combine',
    'join',
    'put together',
    'unite',
    'append',
    'one file',
    'combine pdf',
    'merge pdfs into one',
  ],
  labels: { start: 'Merge PDF', working: 'Merging…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
