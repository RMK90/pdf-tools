import type { LocalContent } from '../types.ts';

export const repair: LocalContent = {
  page: {
    title: 'Repair PDF online free - fix a corrupted or damaged PDF',
    description:
      "Repair a PDF that's damaged or won't open, and see which pages came back. This free PDF repair tool runs in your browser, with nothing uploaded.",
    h1: 'Repair a PDF',
    intro:
      "When a PDF won't open, some of it is often still there. This PDF repair tool finds the pages, puts them in a new file and tells you what's missing.",
    howTo: [
      'Click Repair PDF.',
      'Check which pages came back, and whether any are empty.',
      'Download the new file, and keep the damaged one for now.',
    ],
    faq: [
      {
        question: 'What kind of damage can be fixed?',
        answer:
          'Broken structure: a missing page index, a lost beginning or extra data in front. To fix a corrupted PDF like this, its structure is rebuilt from the pages that are found.',
      },
      {
        question: 'Why did nothing come back?',
        answer:
          'A download probably stopped early. Many PDFs keep their page list at the very end, and without it no program can help. Download the file again.',
      },
      {
        question: "My PDF won't open. Is it damaged?",
        answer:
          "Not always. It may need a password, or be another file type named .pdf. You'll see which. If no damage is found, try another program.",
      },
      {
        question: 'Is my file uploaded?',
        answer: "No. It's repaired on your device, and your original isn't changed.",
      },
    ],
    goodToKnow: [
      'Empty pages, and pages with unreadable images, are listed by number.',
      'Not all damage can be detected, such as a missing line or wrong colours. Look through the pages before you rely on the file.',
      'A repaired file keeps its password. If the encryption data is lost, not even the right password helps.',
    ],
  },
  name: 'Repair PDF',
  summary: 'Get pages back from a damaged PDF.',
  keywords: [
    'fix',
    'corrupt',
    'corrupted',
    'damaged',
    'broken',
    'pdf repair tool',
    'fix corrupted pdf',
    "pdf won't open",
  ],
  labels: { start: 'Repair PDF', working: 'Repairing…', done: 'Your PDF was checked', options: {} },
  variants: {},
};
