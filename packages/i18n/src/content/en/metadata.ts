import type { LocalContent } from '../types.ts';

export const metadata: LocalContent = {
  page: {
    title: 'Remove or edit PDF metadata free - PDF metadata remover',
    description:
      'Remove metadata from PDF files before you share them, or edit the title, author, subject and keywords. Free, and nothing is uploaded.',
    h1: 'Edit or remove PDF metadata',
    intro:
      'A PDF can reveal who made it, when, and with which program. Use this PDF metadata editor to change those details, or remove them all. Nothing is uploaded.',
    howTo: [
      'Edit the title, author, subject or keywords, or choose “Remove everything”.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: 'What does “Remove everything” remove?',
        answer:
          'Title, author, subject, keywords, dates and the program that made the file. Camera and editor details stored with pages and images go too.',
      },
      {
        question: "What isn't removed?",
        answer:
          'Anything on the pages: names in the text, signatures, comments and their authors, form fields, bookmarks and attachments. Check those before you share the file.',
        next: {
          text: 'To see comments, attachments and hidden text, and remove them: {page}',
          tool: 'inspect',
        },
      },
      {
        question: 'Why did another program show a different title?',
        answer:
          'Some files store the title in two places, and programs disagree on which counts. After saving here, only the one you see is left.',
      },
      { question: 'Is my file uploaded?', answer: "No. It's read and changed on your device." },
    ],
    goodToKnow: [
      'Pages look exactly the same afterwards.',
      "The file name isn't cleaned: it can still hold a name or a date, so rename the file if needed.",
      'A digital signature becomes invalid, and a PDF/A file loses its PDF/A label.',
      'To hide names that are printed on the pages, use “Redact a PDF”.',
      'Leave a field empty to remove just that detail.',
    ],
  },
  name: 'Edit metadata',
  summary: 'Edit the title and author, or remove all metadata.',
  keywords: [
    'properties',
    'author',
    'title',
    'privacy',
    'hidden information',
    'details',
    'pdf metadata editor',
    'remove metadata from pdf',
  ],
  labels: {
    start: 'Save changes',
    working: 'Saving…',
    done: 'Your PDF is ready',
    options: {
      what: {
        label: 'What to do',
        choices: { edit: 'Edit metadata', remove: 'Remove everything' },
      },
    },
  },
  variants: {},
};
