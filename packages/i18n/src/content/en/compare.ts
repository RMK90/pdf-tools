import type { LocalContent } from '../types.ts';

export const compare: LocalContent = {
  page: {
    title: 'Compare PDF files online free - find the differences',
    description:
      'Compare two PDFs side by side and highlight differences in words, drawings and pages. Free, no sign-up, and both files stay on your device.',
    h1: 'Compare two PDFs',
    intro:
      'This PDF diff shows what changed between two versions of a contract, report or drawing. Changes are marked on both pages, and a list takes you through them.',
    howTo: [
      'Add the older version first, then the newer one.',
      'Click Compare PDFs.',
      'Step through the changes with the arrows or the list.',
    ],
    faq: [
      {
        question: 'What counts as a difference?',
        answer:
          "Words that were changed, added or removed, new or missing pages, a new page size, and anything else that looks different. A word that only moved to the next line doesn't count.",
      },
      {
        question: 'Can I compare scanned PDFs?',
        answer:
          'Only by how they look, since scans contain no words. Two scans of the same sheet always differ slightly, so expect many false marks.',
      },
      {
        question: 'Why is so much marked when the text is the same?',
        answer:
          'Tables and images that moved down the page look different there. Check the list for entries that quote words.',
      },
      { question: 'Are my files uploaded?', answer: "No. They're compared on your device." },
    ],
    goodToKnow: [
      "Use it to find what to read, not instead of reading. Text inside images and hidden notes aren't compared as words.",
      'A page that moved shows up as removed in one place and new in another, or as changed.',
      'Arabic usually works. Vowel marks and unusual fonts can cause false differences.',
    ],
  },
  name: 'Compare PDFs',
  summary: 'See what changed between two versions.',
  keywords: [
    'compare two pdfs side by side',
    'highlight differences',
    'pdf diff',
    'versions',
    'changes',
  ],
  labels: { start: 'Compare PDFs', working: 'Comparing…', done: 'Differences', options: {} },
  variants: {},
};
