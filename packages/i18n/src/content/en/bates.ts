import type { LocalContent } from '../types.ts';

export const bates: LocalContent = {
  page: {
    title: 'Bates numbering for PDF online free - add Bates stamps',
    description:
      'Add Bates stamps to one PDF or multiple PDFs at once. Numbering continues from file to file, with your own prefix. Nothing is uploaded.',
    h1: 'Add Bates numbers to PDFs',
    intro:
      'Bates stamp PDF files so every page has its own number, such as ABC-000123. The list shows the first and last number of each file before you start.',
    howTo: [
      'Add your files and drag them into order.',
      'Set the text, the first number and the number of digits.',
      'Click Add Bates numbers and download.',
    ],
    faq: [
      {
        question: 'What is Bates numbering?',
        answer:
          'One continuous numbering for a set of documents, so “ABC-000123” means a single page. Law firms, auditors and archives use it.',
      },
      {
        question: 'How do I continue an earlier set?',
        answer:
          'Enter the next number as the first number, and use the same text and number of digits.',
      },
      {
        question: 'Do I get one PDF or several?',
        answer:
          'As many as you added, one by one or as a ZIP. For a single PDF, merge the files first.',
      },
      { question: 'Are my files uploaded?', answer: "No. They're numbered on your device." },
    ],
    goodToKnow: [
      'Numbers follow the order of the list. Move a file, and its range updates right away.',
      'After 999 with three digits comes 1000. Choose enough digits at the start, so files and lists sort correctly.',
      'The stamps are searchable text, so a PDF editor can change them. Protect the finished files if that matters.',
      'Text and numbers together identify one page and no other, so never reuse a range.',
    ],
  },
  name: 'Bates numbering',
  summary: 'Number several PDFs in one sequence.',
  keywords: ['bates stamp pdf', 'multiple pdfs', 'legal', 'exhibit', 'sequence', 'numbering'],
  labels: {
    start: 'Add Bates numbers',
    working: 'Adding Bates numbers…',
    done: 'Your PDFs are ready',
    options: {
      prefix: { label: 'Text before the number' },
      start: { label: 'First number' },
      length: { label: 'Number of digits, with leading zeros' },
      suffix: { label: 'Text after the number' },
      position: {
        label: 'Position',
        choices: {
          'bottom-right': 'Bottom right',
          'bottom-center': 'Bottom centre',
          'bottom-left': 'Bottom left',
          'top-right': 'Top right',
          'top-center': 'Top centre',
          'top-left': 'Top left',
        },
      },
      digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
      margin: { label: 'Distance from the edge in mm' },
      size: { label: 'Font size in points' },
      bold: { label: 'Bold' },
    },
  },
  variants: {},
};
