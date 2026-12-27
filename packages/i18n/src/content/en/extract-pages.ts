import type { LocalContent } from '../types.ts';

export const extractPages: LocalContent = {
  page: {
    title: 'Extract pages from PDF online free',
    description:
      "Extract pages from a PDF into a new PDF, or save each page as its own file. Free, no sign-up, and your file isn't uploaded.",
    h1: 'Extract pages from a PDF',
    intro:
      "Extract pages into a new PDF, or into one file per page. Your original isn't changed, and nothing is uploaded.",
    howTo: [
      'Click the pages you want, or type them: 1-3, 5.',
      'Turn on “One file per page” if you want them separate.',
      'Click Extract pages and download.',
    ],
    faq: [
      {
        question: 'Can I save each page as a separate file?',
        answer:
          'Yes. Select the pages, or All, and turn on “One file per page”. Download them one by one or as a ZIP, with the page number in each name.',
      },
      {
        question: 'Do the pages lose quality?',
        answer:
          "No. They're copied exactly, so text stays selectable, and images and page size stay the same.",
      },
      {
        question: 'How do I keep everything except a few pages?',
        answer: 'Use “Delete pages from a PDF”. It saves the file without the pages you mark.',
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. The pages are copied on your device, and it works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'Pages come out in their original order. To change it, reorder the new file.',
      "Comments, form fields, and bookmarks and links between the pages you picked come along. The title and author don't.",
      "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
      'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
    ],
  },
  name: 'Extract pages',
  summary: 'Save the pages you pick as a new PDF.',
  keywords: [
    'take out',
    'keep pages',
    'save pages',
    'pull out',
    'select pages',
    'extract pages into a new pdf',
  ],
  labels: {
    start: 'Extract pages',
    working: 'Extracting…',
    done: 'Your pages are ready',
    options: { separate: { label: 'One file per page' } },
  },
  variants: {},
};
