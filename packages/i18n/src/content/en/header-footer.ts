import { languageChoices } from '../../drawn.ts';
import type { LocalContent } from '../types.ts';

export const headerFooter: LocalContent = {
  page: {
    title: 'Add header and footer to PDF online free',
    description:
      'Add a header and footer to a PDF, with page numbers, the date or your own text, in one of six places. Free, no sign-up, and nothing is uploaded.',
    h1: 'Add a header and footer to a PDF',
    intro:
      "Type a title, a name or a note right on the page, in any of six places. Page numbers and today's date are one click away. Nothing is uploaded.",
    howTo: [
      'Click a place at the top or bottom of the page and type.',
      'Add the page number or the date with the buttons.',
      'Click Add header and footer and download.',
    ],
    faq: [
      {
        question: 'How do I add “Page 3 of 12”?',
        answer:
          "Click a place, then “Page X of Y”. You'll see {page} and {pages}, which become the right numbers on each page. You can edit the words around them.",
      },
      {
        question: 'Which language is the date in?',
        answer:
          'The language of this page, or the one you choose under “Language of the date and page count”. You can also type the date yourself.',
      },
      {
        question: 'What if the PDF already has a header?',
        answer:
          'The old one stays and yours is added on top. Change the distance from the edge if they overlap.',
      },
      { question: 'Is my file uploaded?', answer: 'No. The text is added on your device.' },
    ],
    goodToKnow: [
      'Long text stays on one line and can run into the text beside it. The preview shows this.',
      'If the document runs right to left, the two sides swap places.',
      'The text goes on every page. To leave out a cover, split it off first and merge it back afterwards.',
    ],
  },
  name: 'Add header and footer',
  summary: 'Add a title, page numbers or the date to every page.',
  keywords: ['top', 'bottom', 'date', 'title', 'letterhead'],
  labels: {
    start: 'Add header and footer',
    working: 'Adding header and footer…',
    done: 'Your PDF is ready',
    options: {
      direction: {
        label: 'Document direction',
        choices: { ltr: 'Left to right', rtl: 'Right to left' },
      },
      language: { label: 'Language of the date and page count', choices: languageChoices },
      headerStart: { label: 'Header, start' },
      headerCenter: { label: 'Header, middle' },
      headerEnd: { label: 'Header, end' },
      footerStart: { label: 'Footer, start' },
      footerCenter: { label: 'Footer, middle' },
      footerEnd: { label: 'Footer, end' },
      digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distance from the edge in mm' },
      size: { label: 'Font size in points' },
      bold: { label: 'Bold' },
    },
  },
  variants: {},
};
