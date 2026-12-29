import type { LocalContent } from '../types.ts';

export const repairArabic: LocalContent = {
  page: {
    title: 'Fix Arabic text in a PDF - for copying and searching',
    description:
      'Fix Arabic text that turns into symbols or wrong letters when you copy it from a PDF. The pages look the same. Free, and nothing is uploaded.',
    h1: 'Fix Arabic text that copies wrong from a PDF',
    intro:
      'Copying Arabic text from a PDF to Word can give symbols or swapped letters, although the page looks fine. You get a copy of the PDF with those letters repaired, as far as its fonts say what they are.',
    howTo: ['Choose a PDF and compare the words before and after.', 'Click Repair text.'],
    faq: [
      {
        question: "What can't it repair?",
        answer:
          "Scans, because their pages are images. Letters whose font doesn't say what they are. Gaps inside words, and lines in the wrong order: those come from the page, not from its fonts.",
      },
      {
        question: 'Why does Arabic turn into symbols when I copy it?',
        answer:
          'A PDF draws shapes, and a table in each font says which letters they are. If that table is missing or wrong, the page looks fine, but copying and searching find other letters.',
      },
      {
        question: 'Will copying and searching work afterwards?',
        answer:
          'Usually, for the letters that were repaired. You see how many there are, with a few words before and after. Check names and numbers yourself.',
      },
      {
        question: 'Can I get the text without the PDF?',
        answer: 'Yes, as plain text.',
        next: { text: 'To copy the text or save it as a TXT file: {page}', tool: 'pdf-to-text' },
      },
      {
        question: 'Is my file uploaded?',
        answer: "No. It's read and repaired on your device.",
      },
    ],
    goodToKnow: [
      'The pages look exactly the same afterwards. If anything else would change, you get no file.',
      'Firefox copies the pair لا as one joined sign. It looks right, but some programs may not find it.',
      "Fonts that aren't stored in the PDF are left as they are.",
      'The copy opens with the same password as your file.',
      'A digital signature is removed, because the copy is no longer the signed file.',
    ],
  },
  name: 'Fix Arabic text',
  summary: 'Repair Arabic letters that copy wrong from a PDF.',
  keywords: [
    'copy arabic text from pdf',
    'copying arabic text from pdf to word',
    'search arabic pdf',
    'arabic symbols',
    'garbled arabic',
    'unicode',
  ],
  labels: {
    start: 'Repair text',
    working: 'Repairing and checking…',
    done: 'Your copy is ready',
    options: {},
    says: {
      looking: 'Reading the fonts of this file',
      count: {
        one: '{count} letter can be repaired',
        other: '{count} letters can be repaired',
      },
      fonts: { one: 'In {count} font', other: 'In {count} fonts' },
      examples: 'A few of the words',
      before: 'Before',
      after: 'After',
      judge: 'Do they read right now? Only a person can tell.',
      unreadable: {
        one: '{count} letter could not be read. Its font does not say what it is.',
        other: '{count} letters could not be read. Their font does not say what they are.',
      },
      nothing: 'Nothing can be repaired here',
      right: 'The text of this file is already right as far as its fonts tell.',
      places:
        "If it still copies wrong, the cause is where the letters stand. That can't be repaired here.",
      pictures: 'The pages are images. There is no text to repair.',
      empty: 'There is no text on these pages.',
      repaired: { one: '{count} letter was repaired', other: '{count} letters were repaired' },
      same: 'The pages look the same as before.',
      refused: "The copy would have changed more than the letters. Your original isn't changed.",
    },
  },
  variants: {},
};
