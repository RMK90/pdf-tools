import type { LocalContent } from '../types.ts';

export const pdfToExcel: LocalContent = {
  page: {
    title: 'PDF to Excel converter free - no sign up, no upload',
    description:
      'Turn the tables of a PDF into an Excel file with real numbers, one sheet per table. Works with Arabic. Free, no sign-up, and nothing is uploaded.',
    h1: 'Convert the tables of a PDF to Excel',
    intro:
      'Turn the tables of a PDF into an Excel file (.xlsx) you can calculate with. Each table gets its own sheet, named after its page, or you put them on one sheet. Before you start, you see on which pages tables were found.',
    howTo: [
      'Choose a PDF and see where its tables are.',
      'Click Convert to Excel.',
      'Compare the pages that the tool names, then download.',
    ],
    faq: [
      {
        question: 'What does it miss?',
        answer:
          'A table without lines between its cells is often not recognised. You see the pages where something looked like a table, and can take whole pages as rows instead.',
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
          'Not on its own. A scan is a photo of a page, so there is no text to take. You see which pages are scans before you start.',
        next: { text: 'To make the scan searchable first, use {page}.', tool: 'ocr' },
      },
      {
        question: 'Is my file uploaded?',
        answer:
          'No. Your PDF is converted on your device, and that works offline once the file is open.',
      },
    ],
    goodToKnow: [
      'Formulas are not in a PDF. A total comes along as a number, not as a sum.',
      'Colours, fonts, images and charts are left out. Head rows are bold and stay in view.',
      'If your PDF opens with a password, the Excel file opens without one.',
      'A chart with a grid of lines can be taken for a table. Delete its sheet.',
      'The cells are compared with the PDF, but check important numbers yourself.',
    ],
  },
  name: 'PDF to Excel',
  summary: 'Turn the tables of a PDF into an Excel file with real numbers.',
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
        label: 'What to take',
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
      nothing: 'No scans, form fields or unreadable letters were found.',
      unsure: 'This looked like a table, but could not be read as one.',
      scans: 'Text inside images.',
      forms: 'Form fields, and what was typed into them.',
      unreadable: 'Letters the PDF does not name. You get other signs instead.',
      pages: {
        one: 'Page {pages}',
        other: 'Pages {pages}',
      },
      noTables:
        'No table was found. You can take whole pages instead: each line becomes a row, split into cells at its gaps.',
      rowsToo:
        'Need what is on those pages? Take whole pages: each line becomes a row, split into cells at its gaps.',
      asRows: 'Convert whole pages',
      noTablesTitle: 'No table was found',
      noTextTitle: 'There is no text to take',
      onlyScans: 'These pages are images. They have no text to take yet.',
      empty: 'There is no text on these pages.',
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
  variants: {},
};
