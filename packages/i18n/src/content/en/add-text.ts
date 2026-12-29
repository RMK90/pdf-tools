import type { LocalContent } from '../types.ts';

export const addText: LocalContent = {
  page: {
    title: 'Add text to PDF online free - write or type on a PDF',
    description:
      'Add text to a PDF online: click anywhere and type, in English or Arabic. Add ticks and dates too. Free, no sign-up, nothing uploaded.',
    h1: 'Add text to a PDF',
    intro:
      "Write on a PDF by clicking where you want to type. You can fill in a PDF without form fields, tick boxes and add the date. Text already in the file can't be edited.",
    howTo: [
      'Choose text, a mark or the date, then click the page.',
      'Type on the PDF. Drag to move, and set size and colour.',
      'Click Save changes and download.',
    ],
    faq: [
      {
        question: "Can I edit text that's already in the PDF?",
        answer:
          'No, you can only add. To fix a word, change it in the original document and export a new PDF.',
      },
      {
        question: "Does the white background delete what's under it?",
        answer:
          "No, it only covers it. The text underneath can still be copied, so don't use it for private details. “Redact a PDF” removes them.",
      },
      {
        question: 'How do I fill in a form that has no fields?',
        answer:
          'Click a line and type your answer, and use the tick or cross for boxes. If the form has real fields, “Fill in a PDF form” is quicker.',
      },
      {
        question: 'Is my file uploaded?',
        answer:
          "No. Your text is added on your device. It's gone when you close the page, so save first.",
      },
    ],
    goodToKnow: [
      "You can mix Arabic and English in one line, with digits as 123 or ١٢٣. There's bold, but no italic.",
      'Added text can be selected and searched. Firefox copies Arabic words without the spaces between them, and Chrome can break words with vowel marks.',
      'Up to 500 items per file and 1,000 characters per text box.',
    ],
  },
  name: 'Add text',
  summary: 'Type text, ticks and dates anywhere on a PDF.',
  keywords: [
    'write on pdf',
    'type on pdf',
    'add text to pdf',
    'text box',
    'tick',
    'check mark',
    'date',
    'fill in a pdf without form fields',
  ],
  labels: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
  variants: {},
};
