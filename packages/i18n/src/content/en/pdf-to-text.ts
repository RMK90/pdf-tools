import type { LocalContent } from '../types.ts';

export const pdfToText: LocalContent = {
  page: {
    title: 'PDF to text converter free online - extract text from PDF',
    description:
      'Extract text from a PDF, then copy it or save it as a TXT file. Works with English and Arabic. Free, no sign-up, nothing uploaded.',
    h1: 'Convert a PDF to text',
    intro:
      'Copy text from a PDF in one click, or convert PDF to TXT. You get the words without the layout. Nothing is uploaded.',
    howTo: [
      'Click Extract text and check the beginning.',
      'Copy all of it, or download the .txt file.',
    ],
    faq: [
      {
        question: 'Why does my scanned PDF give no text?',
        answer:
          "A scan is a photo of a page: it shows letters, but the file has none. Text in images isn't read here, and you'll see which pages have no text.",
        next: { text: 'To read the text of a scan: {page}', tool: 'ocr' },
      },
      {
        question: 'Does it work with Arabic?',
        answer:
          'Usually, yes. Many PDFs store Arabic backwards or as shapes, so the reading order is worked out from where the letters stand on the page.',
      },
      {
        question: 'What happens to tables and columns?',
        answer:
          'Columns follow one another. Each table row becomes one line with tabs between cells, so simple tables can be pasted into a spreadsheet.',
      },
      { question: 'Is my file uploaded?', answer: 'No. The text is read on your device.' },
    ],
    goodToKnow: [
      'Vowel marks, side notes, mixed-language headings and merged cells can come out wrong. Check names, dates and amounts.',
      'Lines stay as they are on the page, with an empty line between pages.',
      'The file is saved as UTF-8. If you see strange characters instead of Arabic, choose UTF-8 when you open it.',
      "Images, fonts and colours aren't part of a text file. Keep the PDF for the layout.",
    ],
  },
  name: 'PDF to text',
  summary: 'Copy the text of a PDF, or save it as a TXT file.',
  keywords: ['pdf to txt', 'extract text', 'copy text from pdf', 'plain text', 'words', 'arabic'],
  labels: { start: 'Extract text', working: 'Extracting…', done: 'Extracted text', options: {} },
  variants: {},
};
