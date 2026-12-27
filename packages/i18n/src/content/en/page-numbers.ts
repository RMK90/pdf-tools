import type { LocalContent } from '../types.ts';

export const pageNumbers: LocalContent = {
  page: {
    title: 'Add page numbers to PDF online free',
    description:
      'Add page numbers to a PDF, top or bottom, as 1, 1 / 9 or Page 1 of 9, in Western or Arabic digits. Free, and nothing is uploaded.',
    h1: 'Add page numbers to a PDF',
    intro:
      'Choose where page numbers go and how they look, and see them on the page before you save. You can skip the cover and start at any number.',
    howTo: [
      'Choose the position and format.',
      'To skip a cover, set “First page to number” to 2.',
      'Click Add page numbers and download.',
    ],
    faq: [
      {
        question: 'How do I skip the cover page?',
        answer: 'Set “First page to number” to 2. The second page then gets the first number.',
      },
      {
        question: 'What if the pages already have numbers?',
        answer:
          "The new ones are added on top, and the old ones stay. They're part of the page and can't be removed here.",
      },
      {
        question: 'A number covers my text. What can I do?',
        answer:
          'Move it to another corner, or use a smaller margin or font size. The preview shows how it looks.',
      },
      { question: 'Is my file uploaded?', answer: 'No. The numbers are added on your device.' },
    ],
    goodToKnow: [
      "In “1 / 9”, the total is the last number used. A cover without a number isn't counted.",
      'Arabic digits (١ ٢ ٣) and “صفحة ١ من ٩” work in a document of any language.',
      'Numbering several files in one sequence? Use Bates numbers.',
      'Merge or reorder first and add numbers last, so they match the final order.',
      'The numbers are part of the page, so they print and show in every viewer.',
    ],
  },
  name: 'Add page numbers',
  summary: 'Number the pages, in Western or Arabic digits.',
  keywords: ['number', 'numbering', 'paginate', 'count'],
  labels: {
    start: 'Add page numbers',
    working: 'Adding page numbers…',
    done: 'Your PDF is ready',
    options: {
      position: {
        label: 'Position',
        choices: {
          'top-left': 'Top left',
          'top-center': 'Top centre',
          'top-right': 'Top right',
          'bottom-left': 'Bottom left',
          'bottom-center': 'Bottom centre',
          'bottom-right': 'Bottom right',
        },
      },
      format: {
        label: 'Format',
        choices: {
          number: '1',
          of: '1 / 9',
          'words-en': 'Page 1 of 9',
          'words-ar': 'صفحة 1 من 9',
        },
      },
      digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      firstPage: { label: 'First page to number' },
      start: { label: 'Start at' },
      margin: { label: 'Distance from the edge in mm' },
      size: { label: 'Font size in points' },
      bold: { label: 'Bold' },
    },
  },
  variants: {},
};
