import type { LocalContent } from '../types.ts';

export const repairArabic: LocalContent = {
  page: {
    title: 'Fix Arabic text in a PDF - for copying and searching',
    description:
      'Fix Arabic text that turns into symbols or wrong letters when you copy it from a PDF. The pages look the same. Free, and nothing is uploaded.',
    h1: 'Fix Arabic text that copies wrong from a PDF',
    intro:
      'Repair Arabic letters that turn into symbols or other letters when you copy them. You get a new PDF whose pages look the same.',
    howTo: ['Choose a PDF and compare the words before and after.', 'Click Repair text.'],
    faq: [
      {
        question: "What can't it repair?",
        answer:
          "Scans, because their pages are images. Letters that the font doesn't identify. Gaps inside words and lines in the wrong order, because the fonts don't cause them.",
      },
      {
        question: 'Why does copying Arabic text from a PDF to Word give symbols?',
        answer:
          'A PDF draws shapes, and a table in each font links them to letters. If that table is missing or wrong, the page looks fine, but copying and searching find other letters.',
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
      'The pages look exactly the same afterwards. If they would look different, you get no file.',
      'Firefox copies the pair لا as one joined character. It looks right, but some programs may not find it.',
      "Fonts that aren't stored in the PDF are left as they are.",
      'The copy opens with the same password as your file.',
      'A digital signature is removed, because the copy is no longer the signed file.',
    ],
  },
  name: 'Fix Arabic text',
  summary: 'Fix Arabic text that copies wrong from a PDF.',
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
      judge: "Check that these words are correct. The tool can't judge that.",
      unreadable: {
        one: "{count} letter couldn't be read. The font doesn't identify it.",
        other: "{count} letters couldn't be read. The font doesn't identify them.",
      },
      nothing: 'Nothing can be repaired here',
      right: 'The fonts of this file show no errors.',
      places:
        "If it still copies wrong, the cause is the position of the letters. That can't be repaired here.",
      pictures: "The pages are images, so there's no text to repair.",
      empty: "There's no text on these pages.",
      repaired: { one: '{count} letter was repaired', other: '{count} letters were repaired' },
      same: 'The pages look the same as before.',
      refused: "The copy would have changed more than the letters. Your original isn't changed.",
    },
  },
  variants: {},
};
