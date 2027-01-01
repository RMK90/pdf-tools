import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF to Excel converter free - no sign up, no upload',
    description:
      'Turn the tables of a PDF into an Excel file with real numbers, one sheet per table. Works with Arabic. Free, no sign-up, and nothing is uploaded.',
    h1: 'Convert the tables of a PDF to Excel',
    intro:
      'Get an .xlsx file you can calculate with, one sheet per table or everything on one. Before you start, you see on which pages tables were found.',
    howTo: [
      'Choose a PDF and see where its tables are.',
      'Click Convert to Excel.',
      'Compare the pages that the tool names, then download.',
    ],
    faq: [
      {
        question: 'What does it miss?',
        answer:
          'A table without lines between its cells is often not recognised. You see the pages where something looked like a table, and can convert whole pages instead.',
      },
      {
        question: 'Can I calculate with the numbers?',
        answer:
          'Usually yes. Amounts and percentages become numbers, with Arabic digits too. Codes, phone numbers and anything with leading zeros stay text, so that no digit is lost.',
      },
      {
        question: 'Why did some numbers and dates stay text?',
        answer:
          '1.234 can be a thousand or a fraction, and 03/04/2026 March or April. If neither the table nor the file settles it, the cell stays text.',
      },
      {
        question: 'Can I convert a scanned PDF?',
        answer:
          'Not on its own. A scan is a photo of a page, so it has no text to convert. You see which pages are scans before you start.',
        next: { text: 'To make the scan searchable first, use {page}.', tool: 'ocr' },
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. Your PDF is converted on your device, and that works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'A PDF has no formulas. A total becomes a number, not a sum.',
      'Colours, fonts, images and charts are left out. Header rows are bold and frozen.',
      'If your PDF opens with a password, the Excel file opens without one.',
      'A chart with a grid of lines can be mistaken for a table. Delete its sheet.',
      'The cells are compared with the PDF, but check important numbers yourself.',
    ],
  },
  name: 'PDF to Excel',
  summary: 'Turn the tables of a PDF into an Excel file.',
  keywords: [
    'pdf to xlsx',
    'convert pdf to excel',
    'pdf table to excel',
    'extract tables from pdf',
    'pdf to spreadsheet',
    'arabic pdf to excel',
    'xlsx',
    'csv',
  ],
  labels: {
    start: 'Convert to Excel',
    working: 'Converting page by page…',
    done: 'Your Excel file is ready',
    options: {
      what: {
        label: 'What to convert',
        choices: {
          tables: 'Tables',
          rows: 'Whole pages',
        },
      },
      sheets: {
        label: 'Sheets',
        choices: {
          each: 'One for each table',
          one: 'Everything on one sheet',
        },
      },
    },
    says: {
      sheet: 'Page {page}',
      allTables: 'Tables',
      willTables: 'Each table gets its own sheet.',
      willOne: 'The tables go on one sheet, one below the other.',
      willRows: 'Each page gets a sheet, and each line a row.',
      looking: 'Looking for tables',
      tables: 'Tables were found here.',
      found: 'Not in the Excel file',
      nothing: 'No scans, form fields or unreadable characters were found.',
      unsure: "This looked like a table, but couldn't be read as one.",
      scans: 'Text inside images.',
      forms: 'Form fields, and what was typed into them.',
      unreadable: "Characters the PDF doesn't identify. They come out as other symbols.",
      pages: {
        one: 'Page {pages}',
        other: 'Pages {pages}',
      },
      noTables:
        'No table was found. You can convert whole pages instead: each line becomes a row, split into cells at its gaps.',
      rowsToo:
        "Need what's on those pages? Convert whole pages: each line becomes a row, split into cells at its gaps.",
      asRows: 'Convert whole pages',
      noTablesTitle: 'No table was found',
      noTextTitle: 'No text to convert',
      onlyScans: 'These pages are images. They have no text to convert yet.',
      empty: "There's no text on these pages.",
      flattenFirst: 'To keep the answers, first make them part of the page:',
      sheets: {
        one: 'The file has {count} sheet.',
        other: 'The file has {count} sheets.',
      },
      compared: 'The cells were compared with the PDF, page by page.',
      same: 'No page differs.',
      differs: 'Something in the tables differs from the PDF, or is missing. Compare these pages.',
      byFile:
        '1,234 could mean two things here, and the rest of the file decided. Compare these pages.',
      shown: 'The page you see here is from your PDF.',
    },
    scans: {
      readFirst: 'To get the text out of images first, choose the file there again:',
    },
  },
  variants: {
    scan: {
      title: 'Scanned PDF to Excel free - OCR, no upload',
      description:
        'Convert a scanned PDF to Excel: tables with printed lines are read from the page images into cells. Check the numbers. Free, and nothing is uploaded.',
      h1: 'Convert a scanned PDF to Excel',
      intro:
        'Get the tables of a scan as an Excel file (.xlsx), one sheet per table. Digits can be misread, so every number has to be checked.',
      howTo: [
        'Wait until the language is ready, then choose your scan.',
        'Click Convert to Excel.',
        'Check every number against the scan, then download.',
      ],
      faq: [
        {
          question: 'Which tables does it miss?',
          answer:
            'Mostly those without printed lines between the columns, and those on pale or blurred pages. You can convert whole pages instead: each line of text becomes a row.',
        },
        {
          question: 'Can I rely on the numbers?',
          answer:
            'Not before you check them. A 3 can be read as an 8, and a decimal point can disappear. Nothing in the Excel file shows which digits are wrong.',
        },
        {
          question: 'Can I convert a photo of a table?',
          answer:
            'Yes, once it is a PDF. The page should be flat, sharp and evenly lit, and fill most of the photo.',
          next: { text: 'To make a PDF of your photos, use {page}.', tool: 'images-to-pdf' },
        },
        {
          question: 'Is my scan uploaded?',
          answer:
            'No. Your device does the OCR. It only downloads the data for the language, and that happens before you choose the file.',
        },
      ],
      goodToKnow: [
        'Handwritten numbers, stamps and signatures are left out.',
        'Two numbers printed close together can end up in one cell.',
        'Pages that already have text are converted without OCR.',
        'If you stop halfway, the file has only the pages read so far.',
        'Turn sideways pages upright with “Rotate pages” first.',
      ],
      details: {
        heading: 'What to look for in the Excel file',
        note: 'Seen on scanned pages of budgets, official journals and yearbooks in seven languages.',
        items: [
          {
            name: 'Totals',
            text: 'Add up a column in Excel and compare it with the printed total. If they differ, a digit was misread or a row is missing.',
          },
          {
            name: 'Rows and columns',
            text: 'Printed lines may be broken or missing at the edges. Where a name takes two lines, look whether its number is still in the same row.',
          },
          {
            name: 'Text that is no table',
            text: 'Newspaper columns and the boxes of a form usually get no sheet. A chart sometimes does, so delete that sheet.',
          },
        ],
        next: {
          text: 'Can you select the numbers in your PDF? Then they need no OCR, and {page} reads them as they are.',
        },
      },
      keywords: [
        'scanned pdf to excel',
        'ocr pdf to excel',
        'scan to excel',
        'image pdf to excel',
        'scanned table to xlsx',
      ],
      scans: {
        pages: 'For scans',
        text: 'The cells are read from the images. Check every number.',
        willRead: 'Images. Their tables will be read.',
        ifStopped: "If you stop, the pages that weren't read won't be in the Excel file.",
        read: 'Read from images. Check every number here against the scan.',
        doubtful: 'Some numbers here were hard to read. Start with these pages.',
        unread: 'Hard to read. Much of the page may be missing.',
        notReached: "Not read because you stopped. They're not in the file.",
        givenUp:
          "Skipped because they would take too long to read. They're not in the file. A cleaner scan may help.",
        withoutWords: 'No words were found on these pages.',
        compared:
          "The cells were compared with what was read from the images, but that doesn't catch a misread number.",
        noWords: "No words were found in the images, so there's nothing to convert.",
        betterLanguage:
          'These pages look like {language}. Add it as the second language, then choose the file again.',
        partLanguage:
          'Part of these pages looks like {language}. Add it as the second language, then choose the file again.',
        otherLanguage:
          'These pages may be in another language. Add it as the second language, then choose the file again.',
      },
    },
  },
};
