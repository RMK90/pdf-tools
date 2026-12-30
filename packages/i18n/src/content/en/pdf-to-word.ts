import type { LocalContent, Question } from '../types.ts';

/** Answers that are true with the layout and without it. */
const scanned: Question = {
  question: 'Can I convert a scanned PDF?',
  answer:
    'Not on its own. A scan is a photo of a page, so it has no text to edit. You see which pages are scans before you start.',
  next: { text: 'If your PDF is a scan, use {page}.', tool: 'pdf-to-word/scan' },
};
const further: Question = {
  question: 'Does it convert an Arabic PDF to Word?',
  answer:
    'Yes. Arabic paragraphs, lists and tables run from right to left. Letters that copy wrong from the PDF are repaired first, where its fonts say what they are.',
};
const last: Question = {
  question: 'Can I turn a PDF into Word for free and offline?',
  answer:
    'Yes. Nothing is uploaded: the PDF is converted to Word on your device, free, and that works offline once the file is open.',
};
const limits = [
  'Links and comments are left out. The words of a link stay.',
  'Charts drawn with lines are left out. Only their words come along.',
  'If your PDF opens with a password, the Word file opens without one.',
  'The text is compared with the PDF, but not its order. Check names, numbers and tables yourself.',
];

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
      scanned,
      {
        question: 'What happens to tables?',
        answer:
          'A table with lines around its cells becomes a Word table. Others often become lines of text with tabs between the cells, and you see on which pages.',
      },
      further,
      last,
    ],
    goodToKnow: [
      'Headers, footers and page numbers are left out. You can add them again in Word.',
      ...limits,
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
      flattenFirst: 'To keep the answers, first make them part of the page:',
      compared: 'The text of the Word file was compared with the PDF, page by page.',
      same: 'No page differs.',
      sameBut: 'Apart from what is named below, no page differs.',
      headers: 'Lines that repeat at the top or foot of pages, such as headers and page numbers.',
      margins: 'Text at an angle, such as a watermark or a note in the margin.',
      differs: 'The text differs from the PDF. Compare these pages.',
      tables: 'Tables that became lines of text with tabs.',
      shown: 'The page you see here is from your PDF.',
    },
    more: {
      option: 'result',
      options: {
        result: {
          label: 'In the Word file',
          choices: { layout: 'Keep the layout', text: 'Text only' },
          hints: {
            layout:
              'Fonts, tables, images, headers and footers stay where they are. You can edit all of it.',
            text: 'Running text with headings, lists and tables. Easier to rewrite. Lines and pages break in other places.',
          },
        },
      },
      says: {
        layout:
          'Fonts that your computer does not have are replaced, and long edits push what follows further down.',
      },
      page: {
        description:
          'Convert a PDF to a Word file you can edit and keep its layout: fonts, tables, headers and footers. Works with Arabic. Free, and nothing is uploaded.',
        intro:
          "Turn a PDF into a Word file (.docx) you can edit. Keep the layout, with tables, images, headers and footers, or take the text only. Before you start, you see what Word can't take over.",
        howTo: [
          'Choose a PDF and see what the Word file will leave out.',
          'Keep the layout or take the text only, then click Convert to Word.',
          'Compare the pages that the tool names, then download.',
        ],
        faq: [
          {
            question: 'Will the Word file look like my PDF?',
            answer:
              'Much like it for letters and reports. Forms, magazines and crowded pages differ more, and can need work by hand. Fonts that your computer does not have are replaced, so some lines end elsewhere.',
          },
          {
            question: 'When is “Text only” the better choice?',
            answer:
              'When you want to rewrite the text or paste it elsewhere. You get headings, lists, tables and images, but lines and pages break in other places.',
          },
          scanned,
          further,
          last,
        ],
        goodToKnow: [
          '“Text only” leaves out headers, footers and page numbers, and says on which pages.',
          ...limits,
        ],
      },
    },
    scans: {
      pages: 'For scans',
      choice: 'My PDF is a scan',
      choiceHint: 'Tick this before you choose the file, to read the text in its images.',
      text: 'The words are read from the images, and the images themselves are left out.',
      willRead: 'Images. Their text will be read.',
      tickFirst: 'To get their text, tick “My PDF is a scan” and choose the file again.',
      again: 'Choose the file again',
      ifStopped: 'If you stop, the pages that were not read stay images.',
      read: 'Read from images. Check all names and numbers.',
      unread: 'Hard to read. Much of the text may be missing.',
      notReached: 'Not read, because you stopped. They stay images.',
      withoutWords: 'No words were found here. An image stays an image.',
      compared:
        'The text of the Word file was compared with your PDF and with what was read from its images.',
      noWords: 'No words were found in the images, so there is nothing to edit.',
    },
  },
  variants: {
    scan: {
      title: 'Scanned PDF to Word free - text you can edit, no upload',
      description:
        'Get a Word file you can edit from a scan. The words are read from the images of the pages, in seven languages. Free, and nothing is uploaded.',
      h1: 'Turn a scanned PDF into a Word file',
      intro:
        "Get a Word file (.docx) from a scanned PDF. The words are read from the images and become text you can edit, in paragraphs, headings and lists. You don't have to run OCR on the file first.",
      howTo: [
        'Wait until the language is ready, then choose your scan.',
        'Click Convert to Word.',
        'Check names and numbers, then download.',
      ],
      faq: [
        {
          question: 'What gets lost from a scan?',
          answer:
            'Photos, logos, stamps, signatures and handwriting: only printed words come along. Old print and blurred pages are read badly, so check names and numbers before you rely on them.',
        },
        {
          question: 'Do tables stay tables?',
          answer:
            'Sometimes. A table with clear columns can become a Word table. Others become lines of text with tabs between the cells, and you see on which pages.',
        },
        {
          question: 'What if only some of the pages are scans?',
          answer:
            'Only those are read. The other pages keep the text and the images they have, and the result says which ones were read.',
        },
        {
          question: 'Can it read two languages in one scan?',
          answer:
            'Yes. Choose the second one before you choose the file. English, Arabic, Spanish, Portuguese, French, German and Italian are there.',
        },
        {
          question: 'Is my scan uploaded?',
          answer:
            'No. It is read and converted on your device. Only the language is loaded, before you choose the file.',
        },
      ],
      goodToKnow: [
        'Pages that were hard to read are named, so you know where to look first.',
        'If you stop halfway, the pages read so far are in the Word file as text, and the others as images.',
        "A page that lies on its side can't be read. Turn it first with “Rotate pages”.",
        'Vowel marks in Arabic are not read.',
        'Headers, footers and page numbers are left out.',
      ],
      details: {
        heading: 'What becomes of a scanned page',
        note: 'Tried on pages of public documents that we turned into images, in English, Spanish and Arabic.',
        items: [
          {
            name: 'Letters and reports',
            text: 'Lines are joined into paragraphs again. A line becomes a heading only if it is clearly larger, and on a poor scan it often stays plain text. Bold and italic are lost.',
          },
          {
            name: 'Two columns',
            text: 'Each column is read from top to bottom, in Arabic the right one first. The Word file has two columns as well.',
          },
          {
            name: 'Lists',
            text: 'Numbers and dots before the lines make a list in Word. Where a number was read wrong, that line stays an ordinary paragraph.',
          },
        ],
        next: {
          text: 'Can you select the words in your PDF? Then nothing has to be read, and {page} is quicker.',
        },
      },
      keywords: [
        'scanned pdf to word',
        'ocr pdf to word',
        'scan to word',
        'image pdf to word',
        'scanned document to docx',
      ],
    },
  },
};
