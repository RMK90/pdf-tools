import type { LocalContent } from '../types.ts';

export const pdfToWord: LocalContent = {
  page: {
    title: 'PDF to Word converter free - no sign up, no upload',
    description:
      'Convert a PDF to a Word file you can edit, with its headings, lists, tables and images. Works with Arabic. Free, no sign-up, and nothing is uploaded.',
    h1: 'Convert a PDF to an editable Word file',
    intro:
      "Turn a PDF into a Word file (.docx) whose text you can edit. Headings, lists, tables and images come along. Before you start, you see which pages hold something Word can't take over.",
    howTo: [
      'Choose a PDF and see what the Word file will leave out.',
      'Click Convert to Word.',
      'Compare the pages that the tool names, then download.',
    ],
    faq: [
      {
        question: 'Will the Word file look like my PDF?',
        answer:
          'Not quite. You get text to edit, so fonts change, and lines and pages break in other places. Keep the PDF if the layout matters.',
      },
      {
        question: 'Can I convert a scanned PDF?',
        answer:
          'Not on its own. A scan is a photo of a page, so it has no text to edit. You see which pages are scans before you start.',
      },
      {
        question: 'What happens to tables?',
        answer:
          'A table with lines around its cells becomes a Word table. Others often become lines of text with tabs between the cells, and you see on which pages.',
      },
      {
        question: 'Does it convert an Arabic PDF to Word?',
        answer:
          'Yes. Arabic paragraphs, lists and tables run from right to left. Letters that copy wrong from the PDF are repaired first, where its fonts say what they are.',
      },
      {
        question: 'Can I turn a PDF into Word for free and offline?',
        answer:
          'Yes. Nothing is uploaded: the PDF is converted to Word on your device, free, and that works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'Headers, footers and page numbers are left out. You can add them again in Word.',
      'Links and comments are left out. The words of a link stay.',
      'Charts drawn with lines are left out. Only their words come along.',
      'If your PDF opens with a password, the Word file opens without one.',
      'The text is compared with the PDF, but not its order. Check names, numbers and tables yourself.',
    ],
  },
  name: 'PDF to Word',
  summary: 'Turn a PDF into a Word file with text you can edit.',
  keywords: [
    'pdf to docx',
    'pdf to doc',
    'convert pdf to word',
    'edit pdf in word',
    'arabic pdf to word',
    'pdf to word free offline',
    'docx',
  ],
  labels: {
    start: 'Convert to Word',
    working: 'Converting page by page…',
    done: 'Your Word file is ready',
    options: {},
    says: {
      text: 'You get text to edit. Fonts change, and lines and pages break in other places.',
      looking: 'Looking for what Word cannot take over',
      found: 'Not in the Word file',
      nothing: 'No scans, form fields or unreadable letters were found.',
      scans: 'Text inside images. It stays an image.',
      forms: 'Form fields, and what was typed into them.',
      unreadable: 'Letters the PDF does not name. You get other signs instead.',
      pages: { one: 'Page {pages}', other: 'Pages {pages}' },
      onlyScans: 'These pages are images. They have no text to edit yet.',
      empty: 'There is no text on these pages.',
      readFirst: 'To get the text out of images first, choose the file there again:',
      flattenFirst: 'To keep the answers, first make them part of the page:',
      compared: 'The text of the Word file was compared with the PDF, page by page.',
      same: 'No page differs.',
      differs: 'The text differs from the PDF. Compare these pages.',
      tables: 'Tables that became lines of text with tabs.',
      shown: 'The page you see here is from your PDF.',
    },
  },
  variants: {},
};
