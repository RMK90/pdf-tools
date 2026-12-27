import type { LocalContent } from '../types.ts';

export const deletePages: LocalContent = {
  page: {
    title: 'Delete pages from PDF online free - remove PDF pages',
    description:
      'Delete pages from a PDF and save the rest as a new file. Click the pages to remove, or type their numbers. Free, no sign-up, nothing uploaded.',
    h1: 'Delete pages from a PDF',
    intro:
      "Remove pages from a PDF by clicking them, and get a new file without them. Your original isn't changed, and nothing is uploaded.",
    howTo: ['Click the pages to delete, or type them: 2, 4-6.', 'Click Delete pages and download.'],
    faq: [
      {
        question: 'Can deleted pages be recovered?',
        answer:
          "Not from the new file: they're removed, not hidden. Your original still has them, so keep it if you might need them.",
      },
      {
        question: 'How do I remove blank pages?',
        answer:
          "Click each one in the page view. They aren't found automatically, because a page that looks empty can still hold a stamp or a note.",
      },
      {
        question: 'Do printed page numbers change?',
        answer:
          "No. A printed number is part of its page, so there's a gap where pages were removed.",
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. The pages are removed on your device, and it works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'Bookmarks and links that lead to a deleted page are removed with it.',
      'At least one page has to stay.',
      "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
      'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
    ],
  },
  name: 'Delete pages',
  summary: "Remove the pages you don't need.",
  keywords: ['remove', 'erase', 'drop pages', 'take away', 'remove pages from pdf'],
  labels: {
    start: 'Delete pages',
    working: 'Deleting pages…',
    done: 'Your PDF is ready',
    options: {},
  },
  variants: {},
};
